import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// 批量分发接口
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { ids } = body

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return NextResponse.json(
                { error: 'ids参数必须是非空数组' },
                { status: 400 }
            )
        }

        // 验证所有任务是否存在
        const jobs = await db.dispatchJob.findMany({
            where: {
                id: { in: ids },
            },
        })

        if (jobs.length !== ids.length) {
            return NextResponse.json(
                { error: '部分任务不存在' },
                { status: 404 }
            )
        }

        // 并发调用单个分发接口（限制并发数为5）
        const results = []
        const batchSize = 5
        let successCount = 0
        let failureCount = 0

        for (let i = 0; i < ids.length; i += batchSize) {
            const batch = ids.slice(i, i + batchSize)
            const batchPromises = batch.map(async (id) => {
                try {
                    const response = await fetch(
                        `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/dispatch-jobs/${id}/dispatch`,
                        {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                        }
                    )

                    const data = await response.json()

                    if (data.success) {
                        successCount++
                    } else {
                        failureCount++
                    }

                    return {
                        id,
                        success: data.success,
                        message: data.message || data.error,
                    }
                } catch (error) {
                    failureCount++
                    return {
                        id,
                        success: false,
                        message: `调用失败: ${error instanceof Error ? error.message : String(error)}`,
                    }
                }
            })

            const batchResults = await Promise.all(batchPromises)
            results.push(...batchResults)
        }

        return NextResponse.json({
            success: true,
            message: `批量分发完成: 成功 ${successCount} 个，失败 ${failureCount} 个`,
            data: {
                total: ids.length,
                successCount,
                failureCount,
                results,
            },
        })
    } catch (error) {
        console.error('Batch dispatch error:', error)
        return NextResponse.json(
            {
                success: false,
                error: `批量分发失败: ${error instanceof Error ? error.message : String(error)}`,
            },
            { status: 500 }
        )
    }
}
