import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
    try {
        const { topicIds } = await request.json()

        if (!topicIds || !Array.isArray(topicIds) || topicIds.length === 0) {
            return NextResponse.json(
                { error: 'topicIds array is required' },
                { status: 400 }
            )
        }

        const results = {
            total: topicIds.length,
            success: 0,
            failed: 0,
            skipped: 0,
            details: [] as Array<{ topicId: number; status: string; message: string }>,
        }

        // 逐个拉取（避免并发过多导致API限流）
        for (const topicId of topicIds) {
            try {
                // 检查状态
                const topic = await db.topic.findUnique({
                    where: { id: topicId },
                    select: { id: true, title: true, pipelineStatus: true },
                })

                if (!topic) {
                    results.failed++
                    results.details.push({
                        topicId,
                        status: 'failed',
                        message: 'Topic not found',
                    })
                    continue
                }

                if (topic.pipelineStatus !== 'NEW') {
                    results.skipped++
                    results.details.push({
                        topicId,
                        status: 'skipped',
                        message: `状态为 ${topic.pipelineStatus}，已跳过`,
                    })
                    continue
                }

                // 调用单条拉取 API
                const fetchUrl = `${request.nextUrl.origin}/api/topics/${topicId}/fetch-materials`
                const response = await fetch(fetchUrl, {
                    method: 'POST',
                })

                if (response.ok) {
                    results.success++
                    results.details.push({
                        topicId,
                        status: 'success',
                        message: '拉取成功',
                    })
                } else {
                    const errorData = await response.json()
                    results.failed++
                    results.details.push({
                        topicId,
                        status: 'failed',
                        message: errorData.error || '拉取失败',
                    })
                }
            } catch (error) {
                results.failed++
                results.details.push({
                    topicId,
                    status: 'failed',
                    message: error instanceof Error ? error.message : '未知错误',
                })
            }
        }

        return NextResponse.json({
            success: true,
            message: `批量拉取完成：成功 ${results.success} 条，失败 ${results.failed} 条，跳过 ${results.skipped} 条`,
            data: results,
        })
    } catch (error) {
        console.error('Batch fetch materials error:', error)
        return NextResponse.json(
            { error: `批量拉取失败: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        )
    }
}
