import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
    try {
        const { ids } = await request.json()

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return NextResponse.json(
                { error: 'IDs array is required' },
                { status: 400 }
            )
        }

        await db.sourceArticle.deleteMany({
            where: {
                id: { in: ids },
            },
        })

        return NextResponse.json({
            success: true,
            count: ids.length
        })
    } catch (error) {
        console.error('Error batch deleting source articles:', error)
        return NextResponse.json(
            { error: '批量删除失败' },
            { status: 500 }
        )
    }
}
