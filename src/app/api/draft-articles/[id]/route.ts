import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PATCH(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const draftId = parseInt(params.id, 10)
        const body = await request.json()

        const { htmlContent, status } = body

        // 更新草稿
        const updatedDraft = await db.draftArticle.update({
            where: { id: draftId },
            data: {
                ...(htmlContent !== undefined && { htmlContent }),
                ...(status !== undefined && { status }),
            },
        })

        return NextResponse.json({
            success: true,
            data: updatedDraft,
        })
    } catch (error) {
        console.error('Error updating draft article:', error)
        return NextResponse.json(
            { error: '更新草稿失败' },
            { status: 500 }
        )
    }
}

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const draftId = parseInt(params.id, 10)

        const draft = await db.draftArticle.findUnique({
            where: { id: draftId },
            include: {
                source: {
                    select: {
                        mpName: true,
                        url: true,
                        latestReadCount: true,
                    },
                },
            },
        })

        if (!draft) {
            return NextResponse.json(
                { error: '草稿不存在' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            success: true,
            data: draft,
        })
    } catch (error) {
        console.error('Error fetching draft article:', error)
        return NextResponse.json(
            { error: '获取草稿失败' },
            { status: 500 }
        )
    }
}
