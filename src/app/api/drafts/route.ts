import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const drafts = await db.draftArticle.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        source: {
          include: {
            topic: true,
          },
        },
      },
    })
    return NextResponse.json({ drafts })
  } catch (error) {
    console.error('Error fetching drafts:', error)
    return NextResponse.json(
      { error: '获取数据失败' },
      { status: 500 }
    )
  }
}
