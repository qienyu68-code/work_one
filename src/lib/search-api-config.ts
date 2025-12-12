// 搜一搜API配置
export const SEARCH_API_CONFIG = {
    apiKey: process.env.SEARCH_API_KEY || 'JZLe5f045860978313f',
    baseUrl: 'https://www.dajiala.com',
    endpoint: '/fbmain/monitor/v3/web_search',
}

// 搜一搜API请求参数
export interface SearchAPIRequest {
    mode: number
    keyword: string
    search_type: number
    publish_time_type: number
    sort_type: number
    currentPage: number
    offset: number
    cookies_buffer: string
    key: string
    verifycode: string
}

// 搜一搜API响应数据
export interface SearchAPIResponse {
    code: number
    cost_money: number
    remain_money: number
    data: SearchDataItem[]
}

export interface SearchDataItem {
    boxID: string
    items: SearchArticle[]
}

export interface SearchArticle {
    title: string
    desc: string
    doc_url: string
    source: {
        title: string
        tag?: Array<{
            title: string
            type: number
        }>
    }
    timestamp: number
}
