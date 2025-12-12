import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const page = parseInt(searchParams.get('page') || '1', 10)
        const pageSize = parseInt(searchParams.get('pageSize') || '50', 10)
        const status = searchParams.get('status')

        const skip = (page - 1) * pageSize

        // 构建查询条件
        const where: any = {}
        if (status && status !== 'all') {
            where.status = status
        }

        // 查询草稿
        const [drafts, total] = await Promise.all([
            db.draftArticle.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
                include: {
                    source: {
                        select: {
                            mpName: true,
                            url: true,
                            latestReadCount: true,
                        },
                    },
                },
            }),
            db.draftArticle.count({ where }),
        ])

        return NextResponse.json({
            success: true,
            data: drafts,
            meta: {
                total,
                page,
                pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
        })
    } catch (error) {
        console.error('Error fetching draft articles:', error)
        return NextResponse.json(
            { error: '获取草稿失败' },
            { status: 500 }
        )
    }
}
