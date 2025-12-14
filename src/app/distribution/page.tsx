'use client'

import { useState, useEffect } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { X, RefreshCw, AlertCircle, Loader2, Search, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { format } from 'date-fns'

interface DispatchJob {
  id: number
  draftId: number
  channelId: number
  status: string
  resultMsg: string | null
  htmlContent: string | null
  createdAt: string
  draft: {
    id: number
    title: string
    htmlContent: string
    status: string
  }
  channel: {
    id: number
    name: string
    appId: string
  }
}

export default function DistributionPage() {
  const [jobs, setJobs] = useState<DispatchJob[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null)

  // 搜索和筛选
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // 选择和删除
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [deleting, setDeleting] = useState(false)

  // 分发状态
  const [dispatching, setDispatching] = useState(false)
  const [dispatchingIds, setDispatchingIds] = useState<number[]>([])

  useEffect(() => {
    fetchJobs()
  }, [searchQuery, statusFilter]) // 当搜索或筛选变化时重新获取

  const fetchJobs = async () => {
    try {
      setLoading(true)

      // 构建查询参数
      const params = new URLSearchParams()
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim())
      }
      if (statusFilter !== 'all') {
        params.append('status', statusFilter)
      }

      const url = `/api/dispatch-jobs?${params.toString()}`
      const res = await fetch(url)
      const data = await res.json()
      setJobs(data.data || [])
    } catch (error) {
      console.error('Failed to fetch dispatch jobs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (ids: number[]) => {
    if (!confirm(`确定要删除 ${ids.length} 条记录吗？`)) {
      return
    }

    try {
      setDeleting(true)
      const res = await fetch('/api/dispatch-jobs', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })

      const data = await res.json()

      if (res.ok) {
        alert(data.message || '删除成功')
        setSelectedIds([])
        await fetchJobs()
      } else {
        throw new Error(data.error || '删除失败')
      }
    } catch (error) {
      console.error('Delete error:', error)
      alert(error instanceof Error ? error.message : '删除失败')
    } finally {
      setDeleting(false)
    }
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === jobs.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(jobs.map(j => j.id))
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  // 单个任务分发
  const handleDispatch = async (jobId: number) => {
    try {
      setDispatchingIds(prev => [...prev, jobId])
      setDispatching(true)

      const res = await fetch(`/api/dispatch-jobs/${jobId}/dispatch`, {
        method: 'POST',
      })

      const data = await res.json()

      if (data.success) {
        alert('分发成功！')
      } else {
        alert(`分发失败: ${data.error || data.message}`)
      }

      // 刷新列表
      await fetchJobs()
    } catch (error) {
      console.error('Dispatch error:', error)
      alert(error instanceof Error ? error.message : '分发失败')
    } finally {
      setDispatchingIds(prev => prev.filter(id => id !== jobId))
      setDispatching(false)
    }
  }

  // 批量分发
  const handleBatchDispatch = async () => {
    if (selectedIds.length === 0) {
      alert('请先选择要分发的任务')
      return
    }

    if (!confirm(`确定要分发 ${selectedIds.length} 个任务吗？`)) {
      return
    }

    try {
      setDispatching(true)

      const res = await fetch('/api/dispatch-jobs/batch-dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      })

      const data = await res.json()

      if (res.ok) {
        alert(data.message || '批量分发完成')
        setSelectedIds([])
        await fetchJobs()
      } else {
        throw new Error(data.error || '批量分发失败')
      }
    } catch (error) {
      console.error('Batch dispatch error:', error)
      alert(error instanceof Error ? error.message : '批量分发失败')
    } finally {
      setDispatching(false)
    }
  }

  const selectedJob = jobs.find(j => j.id === selectedJobId)

  return (
    <MainLayout title="内容分发" description="内容分发任务监控">
      {/* Search and Filter Bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="搜索标题或渠道..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-3 py-1.5 text-sm min-w-[120px]"
        >
          <option value="all">全部状态</option>
          <option value="PENDING">待分发</option>
          <option value="SUCCESS">成功</option>
          <option value="FAILURE">失败</option>
        </select>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-sm text-muted-foreground">
            共 {jobs.length} 条
          </span>
          {selectedIds.length > 0 && (
            <>
              <Button
                variant="default"
                size="sm"
                onClick={handleBatchDispatch}
                disabled={dispatching}
              >
                {dispatching ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : null}
                批量分发 ({selectedIds.length})
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDelete(selectedIds)}
                disabled={deleting}
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                ) : (
                  <Trash2 className="w-4 h-4 mr-1" />
                )}
                删除 ({selectedIds.length})
              </Button>
            </>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">加载中...</span>
            </div>
          ) : jobs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              暂无分发任务
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="w-12 p-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === jobs.length && jobs.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded border-gray-300"
                      />
                    </th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">任务ID</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">文章标题</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">目标渠道</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">状态</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">创建时间</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => (
                    <tr key={job.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(job.id)}
                          onChange={() => toggleSelect(job.id)}
                          className="rounded border-gray-300"
                        />
                      </td>
                      <td className="p-4">
                        <div className="font-mono text-sm">#{job.id}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-sm max-w-md line-clamp-2">
                          {job.draft.title}
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <Badge variant="outline">{job.channel.name}</Badge>
                      </td>
                      <td className="p-4 text-center">
                        <Badge
                          variant={
                            job.status === 'SUCCESS' ? 'default' :
                              job.status === 'FAILURE' ? 'destructive' :
                                job.status === 'PARTIAL_SUCCESS' ? 'secondary' :
                                  'outline'
                          }
                        >
                          {job.status === 'SUCCESS' ? '成功' :
                            job.status === 'FAILURE' ? '失败' :
                              job.status === 'PARTIAL_SUCCESS' ? '部分成功' :
                                job.status === 'PENDING' ? '待分发' :
                                  '未知'}
                        </Badge>
                      </td>
                      <td className="p-4 text-center text-sm text-muted-foreground">
                        {format(new Date(job.createdAt), 'yyyy-MM-dd HH:mm')}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedJobId(job.id)}
                          >
                            详情
                          </Button>
                          {(job.status === 'PENDING' || job.status === 'FAILURE') && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDispatch(job.id)}
                              disabled={dispatchingIds.includes(job.id)}
                            >
                              {dispatchingIds.includes(job.id) ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <RefreshCw className="w-4 h-4" />
                              )}
                              {job.status === 'PENDING' ? '分发' : '重试'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Job Detail Drawer */}
      {
        selectedJobId && selectedJob && (
          <div className="fixed inset-y-0 right-0 w-full sm:w-[600px] bg-card border-l border-border shadow-2xl z-50 flex flex-col">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <h3 className="text-lg font-semibold">分发任务详情</h3>
              <Button variant="ghost" size="icon" onClick={() => setSelectedJobId(null)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">任务ID</label>
                  <p className="mt-1 font-mono">#{selectedJob.id}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-muted-foreground">文章标题</label>
                  <p className="mt-1 font-medium">{selectedJob.draft.title}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">目标渠道</label>
                    <p className="mt-1">{selectedJob.channel.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">渠道AppID</label>
                    <p className="mt-1 font-mono text-sm">{selectedJob.channel.appId}</p>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-muted-foreground">任务状态</label>
                  <div className="mt-1">
                    <Badge
                      variant={
                        selectedJob.status === 'SUCCESS' ? 'default' :
                          selectedJob.status === 'FAILURE' ? 'destructive' :
                            selectedJob.status === 'PARTIAL_SUCCESS' ? 'secondary' :
                              'outline'
                      }
                    >
                      {selectedJob.status === 'SUCCESS' ? '成功' :
                        selectedJob.status === 'FAILURE' ? '失败' :
                          selectedJob.status === 'PARTIAL_SUCCESS' ? '部分成功' :
                            selectedJob.status === 'PENDING' ? '待分发' :
                              '未知'}
                    </Badge>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-muted-foreground">创建时间</label>
                  <p className="mt-1">{format(new Date(selectedJob.createdAt), 'yyyy-MM-dd HH:mm:ss')}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-muted-foreground">执行日志</label>
                  <div className={`mt-2 p-4 rounded-lg text-sm ${selectedJob.status === 'FAILURE' ? 'bg-destructive/10 text-destructive' : 'bg-muted'
                    }`}>
                    {selectedJob.status === 'FAILURE' && (
                      <div className="flex items-start gap-2 mb-2">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <span className="font-medium">错误信息</span>
                      </div>
                    )}
                    <pre className="whitespace-pre-wrap font-mono text-xs">
                      {selectedJob.resultMsg || '暂无日志'}
                    </pre>
                  </div>
                </div>

                {/* Article Content Preview */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground">文章内容预览</label>
                  {selectedJob.htmlContent ? (
                    <div className="mt-2 border rounded-lg overflow-hidden">
                      <div className="bg-muted px-4 py-2 text-sm font-medium border-b">
                        移动端预览
                      </div>
                      <div className="p-4 bg-gray-50 dark:bg-gray-900 flex justify-center">
                        <div className="relative w-full max-w-[375px] bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden" style={{ height: '400px' }}>
                          <iframe
                            srcDoc={selectedJob.htmlContent}
                            className="w-full h-full border-0"
                            title="文章预览"
                            sandbox="allow-same-origin"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 p-4 bg-muted rounded-lg text-sm text-muted-foreground text-center">
                      无文章内容
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-border">
              {(selectedJob.status === 'PENDING' || selectedJob.status === 'FAILURE') && (
                <Button
                  className="w-full"
                  onClick={async () => {
                    await handleDispatch(selectedJob.id)
                    setSelectedJobId(null)
                  }}
                  disabled={dispatchingIds.includes(selectedJob.id)}
                >
                  {dispatchingIds.includes(selectedJob.id) ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  {selectedJob.status === 'PENDING' ? '立即分发' : '重新分发'}
                </Button>
              )}
            </div>
          </div>
        )
      }

      {/* Drawer Overlay */}
      {
        selectedJobId && (
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setSelectedJobId(null)}
          />
        )
      }
    </MainLayout >
  )
}
