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
    const readRangesParam = searchParams.get('readRanges') || ''
    const readRanges = readRangesParam ? readRangesParam.split(',') : []

    // 计算跳过的记录数
    const skip = (page - 1) * pageSize

    // 构建动态查询条件
    const where: any = {}

    // 搜索关键词（标题或公众号）
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { originalMpName: { contains: search } },
      ]
    }

    // 状态筛选
    if (status && status !== 'all') {
      where.pipelineStatus = status
    }

    // 阅读数范围筛选（多选）
    if (readRanges.length > 0) {
      const rangeConditions = readRanges.map((range) => {
        switch (range) {
          case '0-1000':
            return { readCount: { lte: 1000 } }
          case '1000-5000':
            return { readCount: { gt: 1000, lte: 5000 } }
          case '5000-20000':
            return { readCount: { gt: 5000, lte: 20000 } }
          case '20000+':
            return { readCount: { gt: 20000 } }
          default:
            return null
        }
      }).filter(Boolean)

      if (rangeConditions.length > 0) {
        // 如果已经有 OR 条件（搜索），需要组合
        if (where.OR) {
          where.AND = [
            { OR: where.OR },
            { OR: rangeConditions },
          ]
          delete where.OR
        } else {
          where.OR = rangeConditions
        }
      }
    }

    // 并行查询数据和总数
    const [topics, total] = await Promise.all([
      db.topic.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      db.topic.count({ where }),
    ])

    return NextResponse.json({
      data: topics,
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  } catch (error) {
    console.error('Error fetching topics:', error)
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

    await db.topic.delete({
      where: { id: parseInt(id, 10) },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting topic:', error)
    return NextResponse.json(
      { error: '删除失败' },
      { status: 500 }
    )
  }
}
