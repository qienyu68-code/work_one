import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        // 获取今天的开始和结束时间
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)

        // 并行查询所有统计数据
        const [
            todayTopics,
            todayArticles,
            todayDrafts,
            todaySuccessDispatches,
            totalTopics,
            totalArticles,
            totalDrafts,
            totalSuccessDispatches,
            recentDrafts,
            recentJobs,
        ] = await Promise.all([
            // 今日导入标题数
            db.topic.count({
                where: {
                    createdAt: {
                        gte: today,
                        lt: tomorrow,
                    },
                },
            }),
            // 今日新增素材数
            db.sourceArticle.count({
                where: {
                    createdAt: {
                        gte: today,
                        lt: tomorrow,
                    },
                },
            }),
            // 今日AI创作数
            db.draftArticle.count({
                where: {
                    createdAt: {
                        gte: today,
                        lt: tomorrow,
                    },
                },
            }),
            // 今日成功分发数
            db.dispatchJob.count({
                where: {
                    status: 'SUCCESS',
                    createdAt: {
                        gte: today,
                        lt: tomorrow,
                    },
                },
            }),
            // 总标题数
            db.topic.count(),
            // 总素材数
            db.sourceArticle.count(),
            // 总草稿数
            db.draftArticle.count(),
            // 总成功分发数
            db.dispatchJob.count({
                where: {
                    status: 'SUCCESS',
                },
            }),
            // 最近5条草稿
            db.draftArticle.findMany({
                take: 5,
                orderBy: {
                    updatedAt: 'desc',
                },
            }),
            // 最近5条分发任务
            db.dispatchJob.findMany({
                take: 5,
                orderBy: {
                    createdAt: 'desc',
                },
                include: {
                    draft: {
                        select: {
                            title: true,
                        },
                    },
                    channel: {
                        select: {
                            name: true,
                        },
                    },
                },
            }),
        ])

        return NextResponse.json({
            success: true,
            data: {
                today: {
                    importedTopics: todayTopics,
                    newArticles: todayArticles,
                    aiDrafts: todayDrafts,
                    successfulDispatches: todaySuccessDispatches,
                },
                pipeline: {
                    importedTopics: totalTopics,
                    fetchedArticles: totalArticles,
                    aiDrafts: totalDrafts,
                    successDispatches: totalSuccessDispatches,
                },
                recentDrafts,
                recentJobs,
            },
        })
    } catch (error) {
        console.error('Dashboard stats error:', error)
        return NextResponse.json(
            {
                success: false,
                error: '获取统计数据失败',
            },
            { status: 500 }
        )
    }
}
