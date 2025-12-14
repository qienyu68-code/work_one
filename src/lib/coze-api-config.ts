// Coze API配置
export const COZE_API_CONFIG = {
    apiKey: process.env.COZE_API_KEY || '',
    baseUrl: 'https://api.coze.cn',
    workflowId: '7579565157753896960',
    // 内容分发专用workflow
    dispatchWorkflowId: '7583306816189136959',
}

// Coze API请求参数 - AI生成内容
export interface CozeWorkflowRequest {
    workflow_id: string
    parameters: {
        lianjie: string  // 链接
        shuji: string    // 书籍名称
    }
}

// Coze API请求参数 - 内容分发
export interface CozeDispatchRequest {
    workflow_id: string
    parameters: {
        html: string   // HTML内容
        title: string  // 标题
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

// Coze分发响应
export interface CozeDispatchResponse {
    success: boolean
    output?: string
    error?: string
}
