import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/channels/[id] - 获取单个渠道详情
export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const id = parseInt(params.id, 10)

        const channel = await db.channel.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { dispatchJobs: true }
                }
            }
        })

        if (!channel) {
            return NextResponse.json(
                { error: '渠道不存在' },
                { status: 404 }
            )
        }

        return NextResponse.json(channel)
    } catch (error) {
        console.error('Failed to fetch channel:', error)
        return NextResponse.json(
            { error: '获取渠道详情失败' },
            { status: 500 }
        )
    }
}

// PUT /api/channels/[id] - 更新渠道
export async function PUT(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const id = parseInt(params.id, 10)
        const body = await request.json()
        const { name, appId, appSecret, fanCommentEnabled, commentEnabled, declareOriginal } = body

        // 检查渠道是否存在
        const existing = await db.channel.findUnique({
            where: { id }
        })
        if (!existing) {
            return NextResponse.json(
                { error: '渠道不存在' },
                { status: 404 }
            )
        }

        // 如果修改了appId，检查新appId是否已被使用
        if (appId && appId !== existing.appId) {
            const duplicate = await db.channel.findUnique({
                where: { appId }
            })
            if (duplicate) {
                return NextResponse.json(
                    { error: '该开发者ID已被其他渠道使用' },
                    { status: 400 }
                )
            }
        }

        const channel = await db.channel.update({
            where: { id },
            data: {
                ...(name !== undefined && { name }),
                ...(appId !== undefined && { appId }),
                ...(appSecret !== undefined && { appSecret }),
                ...(fanCommentEnabled !== undefined && { fanCommentEnabled }),
                ...(commentEnabled !== undefined && { commentEnabled }),
                ...(declareOriginal !== undefined && { declareOriginal }),
            }
        })

        return NextResponse.json(channel)
    } catch (error) {
        console.error('Failed to update channel:', error)
        return NextResponse.json(
            { error: '更新渠道失败' },
            { status: 500 }
        )
    }
}

// DELETE /api/channels/[id] - 删除渠道
export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const id = parseInt(params.id, 10)

        // 检查渠道是否存在
        const existing = await db.channel.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { dispatchJobs: true }
                }
            }
        })
        if (!existing) {
            return NextResponse.json(
                { error: '渠道不存在' },
                { status: 404 }
            )
        }

        // 如果有关联的分发任务，不允许删除
        if (existing._count.dispatchJobs > 0) {
            return NextResponse.json(
                { error: `该渠道有 ${existing._count.dispatchJobs} 个关联的分发任务，无法删除` },
                { status: 400 }
            )
        }

        await db.channel.delete({
            where: { id }
        })

        return NextResponse.json({ success: true, message: '渠道已删除' })
    } catch (error) {
        console.error('Failed to delete channel:', error)
        return NextResponse.json(
            { error: '删除渠道失败' },
            { status: 500 }
        )
    }
}
