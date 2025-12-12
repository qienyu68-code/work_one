'use client'

import { useState, useEffect } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, ChevronDown, ChevronUp } from 'lucide-react'
import { format } from 'date-fns'

interface ApiLog {
    id: number
    apiType: string
    feature: string
    apiName: string
    apiUrl: string
    httpMethod: string
    requestPayload: string
    responsePayload: string | null
    status: string
    errorMessage: string | null
    httpStatusCode: number | null
    duration: number | null
    costMoney: number | null
    remainMoney: number | null
    metadata: string | null
    createdAt: string
}

export default function ApiLogsPage() {
    const [logs, setLogs] = useState<ApiLog[]>([])
    const [loading, setLoading] = useState(true)
    const [expandedId, setExpandedId] = useState<number | null>(null)

    // 筛选状态
    const [filterApiType, setFilterApiType] = useState<string>('all')
    const [filterStatus, setFilterStatus] = useState<string>('all')

    // 分页
    const [currentPage, setCurrentPage] = useState(1)
    const [total, setTotal] = useState(0)
    const [totalPages, setTotalPages] = useState(0)

    useEffect(() => {
        fetchLogs()
    }, [currentPage, filterApiType, filterStatus])

    const fetchLogs = async () => {
        try {
            setLoading(true)
            const params = new URLSearchParams({
                page: currentPage.toString(),
                pageSize: '20',
            })

            if (filterApiType !== 'all') params.append('apiType', filterApiType)
            if (filterStatus !== 'all') params.append('status', filterStatus)

            const res = await fetch(`/api/api-logs?${params}`)
            const data = await res.json()

            setLogs(data.data || [])
            setTotal(data.meta?.total || 0)
            setTotalPages(data.meta?.totalPages || 0)
        } catch (error) {
            console.error('Failed to fetch logs:', error)
        } finally {
            setLoading(false)
        }
    }

    const getStatusBadge = (status: string) => {
        return status === 'SUCCESS'
            ? <Badge variant="default" className="bg-green-600">成功</Badge>
            : <Badge variant="destructive">失败</Badge>
    }

    const toggleExpand = (id: number) => {
        setExpandedId(expandedId === id ? null : id)
    }

    return (
        <MainLayout title="API调用日志" description="查看所有API调用记录">
            {/* 筛选栏 */}
            <div className="flex gap-4 mb-6">
                <select
                    value={filterApiType}
                    onChange={(e) => setFilterApiType(e.target.value)}
                    className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                    <option value="all">全部类型</option>
                    <option value="EXTERNAL">外部API</option>
                    <option value="SYSTEM">系统API</option>
                </select>

                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                    <option value="all">全部状态</option>
                    <option value="SUCCESS">成功</option>
                    <option value="FAILED">失败</option>
                </select>
            </div>

            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="w-6 h-6 animate-spin" />
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            暂无日志记录
                        </div>
                    ) : (
                        <div className="divide-y">
                            {logs.map((log) => (
                                <div key={log.id} className="p-4">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="text-sm text-muted-foreground">
                                                    {format(new Date(log.createdAt), 'yyyy-MM-dd HH:mm:ss')}
                                                </span>
                                                <Badge variant="outline">{log.apiType === 'EXTERNAL' ? '外部' : '系统'}</Badge>
                                                <span className="font-medium">{log.feature}</span>
                                                <span className="text-sm text-muted-foreground">{log.apiName}</span>
                                                {getStatusBadge(log.status)}
                                            </div>

                                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                <span>方法: {log.httpMethod}</span>
                                                {log.duration && <span>耗时: {log.duration}ms</span>}
                                                {log.costMoney !== null && <span>费用: ¥{log.costMoney}</span>}
                                                {log.remainMoney !== null && <span>余额: ¥{log.remainMoney}</span>}
                                            </div>

                                            {log.errorMessage && (
                                                <div className="mt-2 text-sm text-red-600">
                                                    错误: {log.errorMessage}
                                                </div>
                                            )}
                                        </div>

                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => toggleExpand(log.id)}
                                        >
                                            {expandedId === log.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                        </Button>
                                    </div>

                                    {expandedId === log.id && (
                                        <div className="mt-4 space-y-3">
                                            <div>
                                                <h4 className="font-medium mb-2">URL</h4>
                                                <code className="text-xs bg-muted p-2 rounded block">{log.apiUrl}</code>
                                            </div>

                                            <div>
                                                <h4 className="font-medium mb-2">请求参数</h4>
                                                <pre className="text-xs bg-muted p-3 rounded overflow-auto max-h-60">
                                                    {log.requestPayload}
                                                </pre>
                                            </div>

                                            {log.responsePayload && (
                                                <div>
                                                    <h4 className="font-medium mb-2">响应数据</h4>
                                                    <pre className="text-xs bg-muted p-3 rounded overflow-auto max-h-60">
                                                        {log.responsePayload}
                                                    </pre>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* 分页 */}
                    {!loading && logs.length > 0 && (
                        <div className="border-t p-4 flex justify-between items-center">
                            <div className="text-sm text-muted-foreground">
                                共 {total} 条记录
                            </div>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                >
                                    上一页
                                </Button>
                                <span className="py-1 px-3 text-sm">
                                    {currentPage} / {totalPages}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                >
                                    下一页
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </MainLayout>
    )
}
