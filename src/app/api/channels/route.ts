import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/channels - 获取所有渠道
export async function GET() {
    try {
        const channels = await db.channel.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { dispatchJobs: true }
                }
            }
        })
        return NextResponse.json(channels)
    } catch (error) {
        console.error('Failed to fetch channels:', error)
        return NextResponse.json(
            { error: '获取渠道列表失败' },
            { status: 500 }
        )
    }
}

// POST /api/channels - 创建新渠道
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { name, appId, appSecret, fanCommentEnabled, commentEnabled, declareOriginal } = body

        // 验证必填字段
        if (!name || !appId || !appSecret) {
            return NextResponse.json(
                { error: '公众号名称、开发者ID和开发者密码为必填项' },
                { status: 400 }
            )
        }

        // 检查appId是否已存在
        const existing = await db.channel.findUnique({
            where: { appId }
        })
        if (existing) {
            return NextResponse.json(
                { error: '该开发者ID已存在' },
                { status: 400 }
            )
        }

        const channel = await db.channel.create({
            data: {
                name,
                appId,
                appSecret,
                fanCommentEnabled: fanCommentEnabled ?? 0,
                commentEnabled: commentEnabled ?? 1,
                declareOriginal: declareOriginal ?? '0',
            }
        })

        return NextResponse.json(channel, { status: 201 })
    } catch (error) {
        console.error('Failed to create channel:', error)
        return NextResponse.json(
            { error: '创建渠道失败' },
            { status: 500 }
        )
    }
}
