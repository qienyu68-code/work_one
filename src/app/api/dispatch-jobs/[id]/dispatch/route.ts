import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { COZE_API_CONFIG } from '@/lib/coze-api-config'
import { logApiCall } from '@/lib/api-logger'

export async function POST(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const jobId = parseInt(params.id, 10)

        // 1. 查询DispatchJob
        const job = await db.dispatchJob.findUnique({
            where: { id: jobId },
            include: {
                draft: true,
                channel: true,
            },
        })

        if (!job) {
            return NextResponse.json({ error: '分发任务不存在' }, { status: 404 })
        }

        // 2. 调用Coze API（SSE流式）
        const cozeApiUrl = `${COZE_API_CONFIG.baseUrl}/v1/workflow/stream_run`

        const requestBody = {
            workflow_id: COZE_API_CONFIG.dispatchWorkflowId,
            parameters: {
                html: job.draft.htmlContent,
                title: job.draft.title,
            },
        }

        // 记录开始时间
        const startTime = Date.now()

        const response = await fetch(cozeApiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${COZE_API_CONFIG.apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        })

        if (!response.ok) {
            const duration = Date.now() - startTime
            // 记录失败日志
            await logApiCall({
                apiType: 'EXTERNAL',
                feature: '内容分发',
                apiName: 'Coze分发Workflow',
                apiUrl: cozeApiUrl,
                httpMethod: 'POST',
                requestPayload: requestBody,
                status: 'FAILED',
                errorMessage: `HTTP ${response.status}: ${response.statusText}`,
                httpStatusCode: response.status,
                duration,
            })
            throw new Error(`Coze API error: ${response.status}`)
        }

        // 3. 处理SSE流
        const reader = response.body?.getReader()
        const decoder = new TextDecoder()
        let outputResult = ''
        let finished = false

        if (reader) {
            while (!finished) {
                const { done, value } = await reader.read()
                if (done) break

                const chunk = decoder.decode(value, { stream: true })
                const lines = chunk.split('\n')

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6).trim()
                        if (data === '[DONE]') {
                            finished = true
                            break
                        }

                        try {
                            const parsed = JSON.parse(data)

                            // 检查是否是End节点且有content
                            if (parsed.node_type === 'End' && parsed.content) {
                                const contentData = JSON.parse(parsed.content)
                                if (contentData.output) {
                                    outputResult = contentData.output
                                    finished = true
                                    break
                                }
                            }
                        } catch (e) {
                            // 忽略解析错误
                        }
                    }
                }
            }
        }

        // 计算总耗时
        const duration = Date.now() - startTime

        // 4. 更新DispatchJob状态
        const isSuccess = outputResult.toLowerCase() === 'success'
        const updatedJob = await db.dispatchJob.update({
            where: { id: jobId },
            data: {
                status: isSuccess ? 'SUCCESS' : 'FAILURE',
                resultMsg: isSuccess
                    ? '分发成功'
                    : `分发失败: ${outputResult || '未获取到返回结果'}`,
            },
        })

        // 记录API调用日志
        await logApiCall({
            apiType: 'EXTERNAL',
            feature: '内容分发',
            apiName: 'Coze分发Workflow',
            apiUrl: cozeApiUrl,
            httpMethod: 'POST',
            requestPayload: requestBody,
            responsePayload: {
                output: outputResult,
                status: isSuccess ? 'SUCCESS' : 'FAILURE',
            },
            status: isSuccess ? 'SUCCESS' : 'FAILED',
            errorMessage: isSuccess ? undefined : `分发返回: ${outputResult}`,
            httpStatusCode: 200,
            duration,
            metadata: {
                jobId: jobId,
                draftId: job.draftId,
                channelId: job.channelId,
            },
        })

        return NextResponse.json({
            success: isSuccess,
            message: isSuccess ? '分发成功' : '分发失败',
            data: {
                jobId: updatedJob.id,
                status: updatedJob.status,
                resultMsg: updatedJob.resultMsg,
                output: outputResult,
            },
        })
    } catch (error) {
        console.error('Dispatch error:', error)

        // 即使失败也要更新任务状态
        try {
            const params = await context.params
            const jobId = parseInt(params.id, 10)

            // 记录异常时的API日志
            await logApiCall({
                apiType: 'EXTERNAL',
                feature: '内容分发',
                apiName: 'Coze分发Workflow',
                apiUrl: `${COZE_API_CONFIG.baseUrl}/v1/workflow/stream_run`,
                httpMethod: 'POST',
                requestPayload: {
                    workflow_id: COZE_API_CONFIG.dispatchWorkflowId,
                    error: '请求构建失败或网络异常',
                },
                status: 'FAILED',
                errorMessage: error instanceof Error ? error.message : String(error),
                httpStatusCode: 0,
                metadata: {
                    jobId: jobId,
                    errorType: error instanceof Error ? error.constructor.name : 'Unknown',
                },
            })

            await db.dispatchJob.update({
                where: { id: jobId },
                data: {
                    status: 'FAILURE',
                    resultMsg: `分发异常: ${error instanceof Error ? error.message : String(error)}`,
                },
            })
        } catch (updateError) {
            console.error('Failed to update job status:', updateError)
        }

        return NextResponse.json(
            {
                success: false,
                error: `分发失败: ${error instanceof Error ? error.message : String(error)}`,
            },
            { status: 500 }
        )
    }
}
