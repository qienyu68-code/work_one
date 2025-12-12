import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)

        const page = parseInt(searchParams.get('page') || '1', 10)
        const pageSize = parseInt(searchParams.get('pageSize') || '20', 10)
        const apiType = searchParams.get('apiType') // SYSTEM | EXTERNAL
        const feature = searchParams.get('feature')
        const status = searchParams.get('status') // SUCCESS | FAILED

        // 构建查询条件
        const where: any = {}
        if (apiType) where.apiType = apiType
        if (feature) where.feature = feature
        if (status) where.status = status

        // 查询总数
        const total = await db.apiCallLog.count({ where })

        // 查询日志列表
        const logs = await db.apiCallLog.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: (page - 1) * pageSize,
            take: pageSize,
        })

        return NextResponse.json({
            data: logs,
            meta: {
                total,
                page,
                pageSize,
                totalPages: Math.ceil(total / pageSize),
            },
        })
    } catch (error) {
        console.error('Get API logs error:', error)
        return NextResponse.json(
            { error: 'Failed to fetch logs' },
            { status: 500 }
        )
    }
}
