import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const params = await context.params
        const draftId = parseInt(params.id, 10)

        // 1. 获取草稿信息
        const draft = await db.draftArticle.findUnique({
            where: { id: draftId },
            include: {
                source: true,
            },
        })

        if (!draft) {
            return NextResponse.json({ error: '草稿不存在' }, { status: 404 })
        }

        if (draft.status === 'APPROVED') {
            return NextResponse.json({ error: '草稿已通过，无需重复操作' }, { status: 400 })
        }

        // 2. 更新DraftArticle状态为APPROVED
        await db.draftArticle.update({
            where: { id: draftId },
            data: { status: 'APPROVED' },
        })

        // 3. 更新SourceArticle状态为USED（如果关联存在）
        if (draft.sourceId) {
            await db.sourceArticle.update({
                where: { id: draft.sourceId },
                data: { status: 'USED' },
            })
        }

        // 4. 创建DispatchJob记录（准备分发）
        // 注意：这里假设有一个默认的渠道，实际使用时可能需要用户选择渠道
        // 先检查是否有可用渠道
        const defaultChannel = await db.channel.findFirst()

        let dispatchJob = null
        if (defaultChannel) {
            dispatchJob = await db.dispatchJob.create({
                data: {
                    draftId: draft.id,
                    channelId: defaultChannel.id,
                    status: 'PENDING', // 等待分发
                    resultMsg: '等待分发',
                    htmlContent: draft.htmlContent, // 保存文章内容
                },
            })
        }

        return NextResponse.json({
            success: true,
            message: '草稿已通过审核',
            data: {
                draftId: draft.id,
                dispatchJobId: dispatchJob?.id,
            },
        })
    } catch (error) {
        console.error('Error approving draft:', error)
        return NextResponse.json(
            { error: `通过失败: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        )
    }
}
