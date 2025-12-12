import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import * as XLSX from 'xlsx'
import { logApiCall } from '@/lib/api-logger'

// Excel row interface - matches expected column names
interface ExcelRow {
  公众号: string
  标题: string
  阅读数: number
  点赞数?: number
  文章链接?: string
}

// Mock Coze HTML generation
function generateMockHTML(title: string, sourceContent: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 100%;
      margin: 0;
      padding: 0;
      background: #f5f5f5;
    }
    .article-container {
      background: white;
      padding: 20px;
      margin: 0 auto;
      max-width: 375px;
    }
    .article-title {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 20px;
      color: #1a1a1a;
      line-height: 1.4;
    }
    .article-meta {
      font-size: 14px;
      color: #999;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 1px solid #eee;
    }
    .article-content {
      font-size: 16px;
      line-height: 1.8;
      color: #333;
    }
    .article-content h2 {
      font-size: 20px;
      font-weight: bold;
      margin: 25px 0 15px;
      color: #1a1a1a;
    }
    .article-content p {
      margin-bottom: 15px;
    }
    .article-content strong {
      color: #d14;
      font-weight: 600;
    }
    .highlight-box {
      background: #fff7e6;
      border-left: 4px solid #ffa940;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .quote {
      font-style: italic;
      color: #666;
      border-left: 3px solid #ddd;
      padding-left: 15px;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="article-container">
    <h1 class="article-title">${title}</h1>
    <div class="article-meta">
      AI 创作 · ${new Date().toLocaleDateString('zh-CN')}
    </div>
    <div class="article-content">
      <p>在当今快速变化的数字化时代，<strong>内容创作</strong>正经历着前所未有的变革。</p>

      <h2>🚀 核心观点</h2>
      <p>${sourceContent.substring(0, 200)}...</p>

      <div class="highlight-box">
        <strong>关键要点：</strong> AI技术正在重塑内容创作的每一个环节，从灵感获取到内容分发。
      </div>

      <h2>💡 深度解析</h2>
      <p>通过对行业趋势的深入研究，我们发现了三个关键变化：</p>
      <p><strong>1. 效率提升：</strong>AI工具能够将内容生产效率提升10倍以上。</p>
      <p><strong>2. 个性化：</strong>根据用户画像自动调整内容风格和深度。</p>
      <p><strong>3. 规模化：</strong>一个人的团队也能实现过去大团队的产出。</p>

      <div class="quote">
        "未来的内容创作者，不是被AI替代，而是学会与AI协作的人。"
      </div>

      <h2>🎯 实践建议</h2>
      <p>对于内容创作者来说，现在是拥抱变化的最佳时机。建议从以下几个方面入手：</p>
      <p>• 深入了解AI工具的特点和局限性</p>
      <p>• 培养人机协作的工作流程</p>
      <p>• 保持对内容质量的高标准要求</p>

      <p style="margin-top: 30px; color: #999; font-size: 14px;">
        本文由 AI 自动生成，内容仅供参考。
      </p>
    </div>
  </div>
</body>
</html>
  `.trim()
}

// Mock crawler function
async function mockCrawlArticle(url: string, excelReadCount: number): Promise<{
  content: string
  latestReadCount: number
}> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 100))

  // Generate random latest read count (Excel count + 0~50000)
  const randomBoost = Math.floor(Math.random() * 50000)
  const latestReadCount = excelReadCount + randomBoost

  const content = `
这是一篇从 ${url || '微信公众号'} 爬取的文章内容。

## 主要内容
本文深入探讨了当前行业的核心趋势和发展方向。通过大量数据分析和案例研究，
我们发现了一些令人振奋的洞察。

## 数据洞察
根据最新统计，该领域正在经历快速增长。用户需求呈现多元化趋势，
这为内容创作者提供了巨大的机会。

## 未来展望
结合技术发展和用户行为变化，我们预测未来将出现更多创新模式。
内容创作者需要保持敏锐的市场洞察力。

当前阅读数：${latestReadCount.toLocaleString()}
  `.trim()

  return {
    content,
    latestReadCount,
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  let fileName = ''
  let totalRows = 0
  let importedCount = 0

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      await logApiCall({
        apiType: 'SYSTEM',
        feature: 'Excel导入',
        apiName: 'Excel文件导入API',
        apiUrl: '/api/topics/import',
        httpMethod: 'POST',
        requestPayload: { error: 'No file provided' },
        status: 'FAILED',
        errorMessage: '请上传 Excel 文件',
        httpStatusCode: 400,
        duration: Date.now() - startTime,
      })

      return NextResponse.json(
        { error: '请上传 Excel 文件' },
        { status: 400 }
      )
    }

    fileName = file.name

    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Parse Excel file
    const workbook = XLSX.read(buffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]

    // Convert to JSON with header row
    const rawData: ExcelRow[] = XLSX.utils.sheet_to_json(worksheet)

    if (!rawData || rawData.length === 0) {
      await logApiCall({
        apiType: 'SYSTEM',
        feature: 'Excel导入',
        apiName: 'Excel文件导入API',
        apiUrl: '/api/topics/import',
        httpMethod: 'POST',
        requestPayload: {
          fileName,
          fileSize: file.size,
          sheetName,
        },
        status: 'FAILED',
        errorMessage: 'Excel 文件为空或格式不正确',
        httpStatusCode: 400,
        duration: Date.now() - startTime,
      })

      return NextResponse.json(
        { error: 'Excel 文件为空或格式不正确' },
        { status: 400 }
      )
    }

    totalRows = rawData.length
    console.log(`📊 开始处理 Excel 文件，共 ${rawData.length} 条记录`)

    // autoProcessedCount variable removed as automation is disabled

    for (const row of rawData) {
      // Validate required fields
      if (!row.公众号 || !row.标题 || row.阅读数 === undefined) {
        console.warn('⚠️ 跳过无效行:', row)
        continue
      }

      // Filter: Only process rows with readCount > 1000
      const readCount = Number(row.阅读数) || 0
      if (readCount <= 1000) {
        console.log(`[Filter] 阅读数 ${readCount} <= 1000, 跳过此行`)
        continue
      }

      console.log(`[Filter] 阅读数 ${readCount} > 1000, 创建爆款选题记录...`)

      // Create Topic entry with NEW status
      const topic = await db.topic.create({
        data: {
          originalMpName: row.公众号,
          title: row.标题,
          readCount: readCount,
          pipelineStatus: 'NEW',
          url: row.文章链接 || '',
        },
      })

      importedCount++
      console.log(
        `[Imported] Topic ${topic.id}: ${topic.title} (阅读数: ${readCount})`
      )

      /* AI Automation disabled - original code commented out
      // 1. Create SourceArticle from Excel data
      const mockData = mockCrawlArticle(row.文章链接 || '', readCount)
      
      const sourceArticle = await db.sourceArticle.create({
        data: {
          topicId: topic.id,
          title: row.标题,
          content: mockData.content,
          latestReadCount: mockData.latestReadCount,
          status: 'USED',
        },
      })

      console.log(
        `[Source Created] SourceArticle ${sourceArticle.id} for Topic ${topic.id}`
      )

      // 2. Generate HTML draft using Coze (mocked)
      const htmlContent = generateMockHTML(row.标题, mockData.content)

      const draftArticle = await db.draftArticle.create({
        data: {
          sourceId: sourceArticle.id,
          title: row.标题,
          htmlContent,
          status: 'PENDING_REVIEW',
        },
      })

      // Update topic and source article status
      await db.topic.update({
        where: { id: topic.id },
        data: {
          pipelineStatus: 'IN_REVIEW',
          isAutoProcessed: true,
        },
      })
      await db.sourceArticle.update({
        where: { id: sourceArticle.id },
        data: { status: 'USED' },
      })

      console.log(
        `[AI Created] 已创建草稿 ${draftArticle.id}, Topic状态更新为 IN_REVIEW`
      )

      autoProcessedCount++
      */
    }

    const duration = Date.now() - startTime

    // Log successful import
    await logApiCall({
      apiType: 'SYSTEM',
      feature: 'Excel导入',
      apiName: 'Excel文件导入API',
      apiUrl: '/api/topics/import',
      httpMethod: 'POST',
      requestPayload: {
        fileName,
        fileSize: file.size,
        totalRows,
      },
      responsePayload: {
        importedCount,
        totalRows,
      },
      status: 'SUCCESS',
      httpStatusCode: 200,
      duration,
      metadata: {
        filteredCount: totalRows - importedCount,
        filterRule: 'readCount > 1000',
      },
    })

    return NextResponse.json({
      success: true,
      message: `成功导入 ${importedCount} 条爆款选题（阅读数 > 1000）`,
      data: {
        importedCount,
      },
    })
  } catch (error) {
    console.error('Import error:', error)

    // Log failed import
    await logApiCall({
      apiType: 'SYSTEM',
      feature: 'Excel导入',
      apiName: 'Excel文件导入API',
      apiUrl: '/api/topics/import',
      httpMethod: 'POST',
      requestPayload: {
        fileName,
        totalRows,
      },
      status: 'FAILED',
      errorMessage: error instanceof Error ? error.message : String(error),
      httpStatusCode: 500,
      duration: Date.now() - startTime,
      metadata: {
        importedBeforeError: importedCount,
      },
    })

    return NextResponse.json(
      { error: `导入失败: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 }
    )
  }
}
