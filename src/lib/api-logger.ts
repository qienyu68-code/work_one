import { db } from '@/lib/db'

export interface ApiCallLogParams {
    apiType: 'SYSTEM' | 'EXTERNAL'
    feature: string
    apiName: string
    apiUrl: string
    httpMethod: string
    requestPayload: any
    responsePayload?: any
    status: 'SUCCESS' | 'FAILED'
    errorMessage?: string
    httpStatusCode?: number
    duration?: number
    costMoney?: number
    remainMoney?: number
    metadata?: any
}

/**
 * 记录API调用日志
 */
export async function logApiCall(params: ApiCallLogParams): Promise<void> {
    try {
        await db.apiCallLog.create({
            data: {
                apiType: params.apiType,
                feature: params.feature,
                apiName: params.apiName,
                apiUrl: params.apiUrl,
                httpMethod: params.httpMethod,
                requestPayload: JSON.stringify(params.requestPayload, null, 2),
                responsePayload: params.responsePayload
                    ? JSON.stringify(params.responsePayload, null, 2)
                    : null,
                status: params.status,
                errorMessage: params.errorMessage || null,
                httpStatusCode: params.httpStatusCode || null,
                duration: params.duration || null,
                costMoney: params.costMoney || null,
                remainMoney: params.remainMoney || null,
                metadata: params.metadata ? JSON.stringify(params.metadata) : null,
            },
        })
    } catch (error) {
        // 日志记录失败不应中断主流程
        console.error('Failed to log API call:', error)
    }
}
