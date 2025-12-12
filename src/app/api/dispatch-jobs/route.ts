import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams
        const page = parseInt(searchParams.get('page') || '1', 10)
        const pageSize = parseInt(searchParams.get('pageSize') || '50', 10)
        const status = searchParams.get('status')
        const search = searchParams.get('search')

        const skip = (page - 1) * pageSize

        // 构建查询条件
        const where: any = {}

        // 状态筛选
        if (status && status !== 'all') {
            where.status = status
        }

        // 搜索筛选（标题或渠道名）
        if (search && search.trim()) {
            where.OR = [
                {
                    draft: {
                        title: {
                            contains: search.trim(),
                        },
                    },
                },
                {
                    channel: {
                        name: {
                            contains: search.trim(),
                        },
                    },
                },
            ]
        }

        // 查询分发任务
        const [jobs, total] = await Promise.all([
            db.dispatchJob.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
                include: {
                    draft: {
                        select: {
                            id: true,
                            title: true,
                            htmlContent: true,
                            status: true,
                        },
                    },
                    channel: {
                        select: {
                            id: true,
                            name: true,
                            appId: true,
                        },
                    },
                },
            }),
            db.dispatchJob.count({ where }),
        ])

        return NextResponse.json({
            success: true,
            data: jobs,
            meta: {
                total,
                page,
                pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
        })
    } catch (error) {
        console.error('Error fetching dispatch jobs:', error)
        return NextResponse.json(
            { error: '获取分发任务失败' },
            { status: 500 }
        )
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json()
        const { ids } = body

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return NextResponse.json(
                { error: 'ids参数必须是非空数组' },
                { status: 400 }
            )
        }

        // 批量删除
        const result = await db.dispatchJob.deleteMany({
            where: {
                id: {
                    in: ids,
                },
            },
        })

        return NextResponse.json({
            success: true,
            message: `成功删除 ${result.count} 条记录`,
            data: { count: result.count },
        })
    } catch (error) {
        console.error('Error deleting dispatch jobs:', error)
        return NextResponse.json(
            { error: '删除失败' },
            { status: 500 }
        )
    }
}
