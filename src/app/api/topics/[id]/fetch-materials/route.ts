import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { SEARCH_API_CONFIG, SearchAPIRequest, SearchAPIResponse } from '@/lib/search-api-config'
import { stripHtmlTags, extractReadCount } from '@/lib/search-utils'
import { logApiCall } from '@/lib/api-logger'

export async function POST(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const startTime = Date.now()
    let searchRequest: SearchAPIRequest | null = null
    let searchResult: SearchAPIResponse | null = null

    try {
        const params = await context.params
        const topicId = parseInt(params.id, 10)

        // 1. 验证 Topic 存在且状态为 NEW
        const topic = await db.topic.findUnique({
            where: { id: topicId },
        })

        if (!topic) {
            return NextResponse.json(
                { error: 'Topic not found' },
                { status: 404 }
            )
        }

        if (topic.pipelineStatus !== 'NEW') {
            return NextResponse.json(
                { error: `该选题已拉取过素材，状态为：${topic.pipelineStatus}` },
                { status: 400 }
            )
        }

        // 2. 调用搜一搜 API
        searchRequest = {
            mode: 1,
            keyword: topic.title,
            search_type: 1,
            publish_time_type: 3, // 最近半年
            sort_type: 2, // 最热
            currentPage: 1,
            offset: 0,
            cookies_buffer: '',
            key: SEARCH_API_CONFIG.apiKey,
            verifycode: '',
        }

        const apiUrl = `${SEARCH_API_CONFIG.baseUrl}${SEARCH_API_CONFIG.endpoint}`
        const apiStartTime = Date.now()

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'application/json, text/plain, */*',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
            },
            body: JSON.stringify(searchRequest),
        })

        if (!response.ok) {
            const duration = Date.now() - apiStartTime
            await logApiCall({
                apiType: 'EXTERNAL',
                feature: '拉取素材',
                apiName: '搜一搜文章搜索API',
                apiUrl,
                httpMethod: 'POST',
                requestPayload: searchRequest,
                status: 'FAILED',
                errorMessage: `HTTP ${response.status}: ${response.statusText}`,
                httpStatusCode: response.status,
                duration,
            })
            throw new Error(`Search API failed: ${response.status}`)
        }

        searchResult = await response.json()
        const apiDuration = Date.now() - apiStartTime

        // 检查API返回状态
        if (searchResult.code !== 0) {
            await logApiCall({
                apiType: 'EXTERNAL',
                feature: '拉取素材',
                apiName: '搜一搜文章搜索API',
                apiUrl,
                httpMethod: 'POST',
                requestPayload: searchRequest,
                responsePayload: searchResult,
                status: 'FAILED',
                errorMessage: `API返回错误码：${searchResult.code}`,
                httpStatusCode: response.status,
                duration: apiDuration,
                costMoney: searchResult.cost_money,
                remainMoney: searchResult.remain_money,
            })

            return NextResponse.json(
                { error: `搜索失败，错误码：${searchResult.code}` },
                { status: 500 }
            )
        }

        // 3. 解析并保存数据
        let savedCount = 0
        const errors: string[] = []

        console.log(`Processing ${searchResult.data.length} data items`)

        for (const dataItem of searchResult.data) {
            console.log(`DataItem has ${dataItem.items?.length || 0} items`)
            if (!dataItem.items || dataItem.items.length === 0) continue

            for (const article of dataItem.items) {
                try {
                    // 清理HTML标签
                    const cleanTitle = stripHtmlTags(article.title)
                    const cleanDesc = stripHtmlTags(article.desc)

                    // 提取阅读量
                    const readCount = extractReadCount(article.source.tag)

                    // 转换时间戳为DateTime (秒转毫秒)
                    const publishedAt = new Date(article.timestamp * 1000)

                    console.log(`Saving article: ${cleanTitle.substring(0, 50)}...`)

                    // 创建 SourceArticle
                    await db.sourceArticle.create({
                        data: {
                            topicId: topic.id,
                            mpName: article.source.title,      // 公众号名称
                            title: cleanTitle,                  // 文章标题
                            url: article.doc_url,               // 原文链接
                            content: cleanDesc,                 // 文章摘要
                            latestReadCount: readCount,         // 阅读量
                            publishedAt: publishedAt,           // 发布时间
                            status: 'UNUSED',
                        },
                    })

                    savedCount++
                    console.log(`Saved successfully, count: ${savedCount}`)
                } catch (err) {
                    console.error('Failed to save article:', err)
                    errors.push(`Failed to save: ${article.title}`)
                }
            }
        }

        console.log(`Total saved: ${savedCount}`)

        // 4. 更新 Topic 状态为 FETCHED
        await db.topic.update({
            where: { id: topicId },
            data: {
                pipelineStatus: 'FETCHED',
                url: searchResult.data[0]?.items[0]?.doc_url || topic.url,
            },
        })

        const totalDuration = Date.now() - startTime

        // 记录成功的API调用日志
        await logApiCall({
            apiType: 'EXTERNAL',
            feature: '拉取素材',
            apiName: '搜一搜文章搜索API',
            apiUrl,
            httpMethod: 'POST',
            requestPayload: searchRequest,
            responsePayload: searchResult,
            status: 'SUCCESS',
            httpStatusCode: response.status,
            duration: apiDuration,
            costMoney: searchResult.cost_money,
            remainMoney: searchResult.remain_money,
            metadata: {
                topicId: topic.id,
                savedCount,
                totalDuration,
            },
        })

        return NextResponse.json({
            success: true,
            message: `成功拉取 ${savedCount} 条素材`,
            data: {
                savedCount,
                remainMoney: searchResult.remain_money,
                costMoney: searchResult.cost_money,
                errors: errors.length > 0 ? errors : undefined,
            },
        })
    } catch (error) {
        console.error('Fetch materials error:', error)

        // 记录失败的API调用（如果已经构建了请求）
        if (searchRequest) {
            await logApiCall({
                apiType: 'EXTERNAL',
                feature: '拉取素材',
                apiName: '搜一搜文章搜索API',
                apiUrl: `${SEARCH_API_CONFIG.baseUrl}${SEARCH_API_CONFIG.endpoint}`,
                httpMethod: 'POST',
                requestPayload: searchRequest,
                responsePayload: searchResult,
                status: 'FAILED',
                errorMessage: error instanceof Error ? error.message : String(error),
                duration: Date.now() - startTime,
            })
        }

        return NextResponse.json(
            { error: `拉取失败: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        )
    }
}
