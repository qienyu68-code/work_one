import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    // 解析分页参数
    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') || '10', 10)

    // 解析筛选参数
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const readCountRange = searchParams.get('readCountRange') || '' // 新增：阅读量范围

    // 计算跳过的记录数
    const skip = (page - 1) * pageSize

    // 构建动态查询条件
    const where: any = {}

    // 搜索关键词（标题或公众号）
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { mpName: { contains: search } }, // 使用SourceArticle自己的mpName字段
      ]
    }

    // 状态筛选
    if (status && status !== 'all') {
      where.status = status
    }

    // 阅读量范围筛选
    if (readCountRange && readCountRange !== 'all') {
      switch (readCountRange) {
        case '0-1000':
          where.latestReadCount = { gte: 0, lte: 1000 }
          break
        case '1000-5000':
          where.latestReadCount = { gt: 1000, lte: 5000 }
          break
        case '5000-20000':
          where.latestReadCount = { gt: 5000, lte: 20000 }
          break
        case '20000+':
          where.latestReadCount = { gt: 20000 }
          break
      }
    }

    // 并行查询数据和总数
    const [articles, total] = await Promise.all([
      db.sourceArticle.findMany({
        where,
        orderBy: { latestReadCount: 'desc' }, // 按阅读量从高到低排序
        skip,
        take: pageSize,
        include: {
          topic: true,
        },
      }),
      db.sourceArticle.count({ where }),
    ])

    return NextResponse.json({
      data: articles,
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    console.error('Error fetching source articles:', error)
    return NextResponse.json(
      { error: '获取数据失败' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'ID is required' },
        { status: 400 }
      )
    }

    await db.sourceArticle.delete({
      where: { id: parseInt(id, 10) },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting source article:', error)
    return NextResponse.json(
      { error: '删除失败' },
      { status: 500 }
    )
  }
}
