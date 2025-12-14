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
        const sourceArticleId = parseInt(params.id, 10)

        // 1. 查询SourceArticle
        const sourceArticle = await db.sourceArticle.findUnique({
            where: { id: sourceArticleId },
            include: { topic: true },
        })

        if (!sourceArticle) {
            return NextResponse.json({ error: '素材不存在' }, { status: 404 })
        }

        if (sourceArticle.status === 'USED') {
            return NextResponse.json({ error: '该素材已被使用' }, { status: 400 })
        }

        // 2. 调用Coze API（SSE流式）
        const cozeApiUrl = `${COZE_API_CONFIG.baseUrl}/v1/workflow/stream_run`

        // 临时写死的参数
        const requestBody = {
            workflow_id: COZE_API_CONFIG.workflowId,
            parameters: {
                lianjie: 'https://mp.weixin.qq.com/s/JGWxv-cZLg2KnrMBAz-ppA',
                shuji: '天道',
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
                feature: 'AI内容创作',
                apiName: 'Coze AI创作Workflow',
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
        let htmlContent = ''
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
                                    htmlContent = contentData.output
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

        if (!htmlContent) {
            // 记录失败日志
            await logApiCall({
                apiType: 'EXTERNAL',
                feature: 'AI内容创作',
                apiName: 'Coze AI创作Workflow',
                apiUrl: cozeApiUrl,
                httpMethod: 'POST',
                requestPayload: requestBody,
                status: 'FAILED',
                errorMessage: 'AI创作失败：未获取到内容',
                httpStatusCode: 200,
                duration,
            })
            return NextResponse.json(
                { error: 'AI创作失败：未获取到内容' },
                { status: 500 }
            )
        }

        // 4. 保存到DraftArticle
        const draftArticle = await db.draftArticle.create({
            data: {
                sourceId: sourceArticle.id,
                title: sourceArticle.title,
                htmlContent: htmlContent,
                status: 'PENDING_REVIEW',
            },
        })

        // 5. 更新SourceArticle状态为USED
        await db.sourceArticle.update({
            where: { id: sourceArticleId },
            data: { status: 'USED' },
        })

        // 6. 更新Topic状态为IN_REVIEW
        await db.topic.update({
            where: { id: sourceArticle.topicId },
            data: { pipelineStatus: 'IN_REVIEW' },
        })

        // 记录成功日志
        await logApiCall({
            apiType: 'EXTERNAL',
            feature: 'AI内容创作',
            apiName: 'Coze AI创作Workflow',
            apiUrl: cozeApiUrl,
            httpMethod: 'POST',
            requestPayload: requestBody,
            responsePayload: {
                htmlContentLength: htmlContent.length,
                draftId: draftArticle.id,
            },
            status: 'SUCCESS',
            httpStatusCode: 200,
            duration,
            metadata: {
                sourceArticleId: sourceArticleId,
                draftArticleId: draftArticle.id,
                topicId: sourceArticle.topicId,
            },
        })

        return NextResponse.json({
            success: true,
            message: 'AI创作完成',
            data: {
                draftArticleId: draftArticle.id,
            },
        })
    } catch (error) {
        console.error('AI generation error:', error)

        // 记录异常时的API日志
        try {
            await logApiCall({
                apiType: 'EXTERNAL',
                feature: 'AI内容创作',
                apiName: 'Coze AI创作Workflow',
                apiUrl: `${COZE_API_CONFIG.baseUrl}/v1/workflow/stream_run`,
                httpMethod: 'POST',
                requestPayload: {
                    workflow_id: COZE_API_CONFIG.workflowId,
                    error: '请求构建失败或网络异常',
                },
                status: 'FAILED',
                errorMessage: error instanceof Error ? error.message : String(error),
                httpStatusCode: 0,
            })
        } catch (logError) {
            console.error('Failed to log API call:', logError)
        }

        return NextResponse.json(
            { error: `AI创作失败: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        )
    }
}
