// Coze API配置
export const COZE_API_CONFIG = {
    apiKey: process.env.COZE_API_KEY || '',
    baseUrl: 'https://api.coze.cn',
    workflowId: '7579565157753896960',
}

// Coze API请求参数
export interface CozeWorkflowRequest {
    workflow_id: string
    parameters: {
        lianjie: string  // 链接
        shuji: string    // 书籍名称
    }
}

// Coze SSE响应数据
export interface CozeSSEData {
    node_execute_uuid?: string
    usage?: {
        token_count: number
        output_count: number
        input_count: number
    }
    node_seq_id?: number
    node_title?: string
    content?: string
    content_type?: string
    node_is_finish?: boolean
    node_type?: string
    node_id?: string
}
