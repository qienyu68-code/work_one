'use client'

import { useState, useEffect } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Search, Upload, TrendingUp, Heart, Loader2, CheckCircle2, AlertCircle, Trash2, Download } from 'lucide-react'
import { format } from 'date-fns'

interface Topic {
  id: number
  originalMpName: string
  title: string
  url: string | null
  bookName?: string
  readCount: number
  likeCount: number
  pipelineStatus: 'NEW' | 'FETCHED' | 'IN_REVIEW' | 'DISTRIBUTED'
  createdAt: string
}

interface ApiResponse {
  data: Topic[]
  meta: {
    total: number
    page: number
    pageSize: number
    totalPages: number
  }
}

export default function TopicsPage() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedReadRanges, setSelectedReadRanges] = useState<string[]>([])
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState<{
    success: boolean
    message: string
  } | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  // 删除状态
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<'single' | 'batch' | 'all'>('single')
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  // 拉取素材状态
  const [fetchingIds, setFetchingIds] = useState<number[]>([])
  const [batchFetchProgress, setBatchFetchProgress] = useState<{
    total: number
    completed: number
  } | null>(null)

  // 分页状态
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  // Fetch topics on mount and when page or filters change
  useEffect(() => {
    fetchTopics()
  }, [currentPage, searchQuery, selectedStatus, selectedReadRanges])

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1)
    }
  }, [searchQuery, selectedStatus, selectedReadRanges])

  const fetchTopics = async () => {
    try {
      setLoading(true)

      // 构建查询参数
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
      })

      if (searchQuery) {
        params.append('search', searchQuery)
      }

      if (selectedStatus && selectedStatus !== 'all') {
        params.append('status', selectedStatus)
      }

      if (selectedReadRanges.length > 0) {
        params.append('readRanges', selectedReadRanges.join(','))
      }

      const res = await fetch(`/api/topics?${params.toString()}`)
      const data: ApiResponse = await res.json()

      // 防御性编程:处理可能不完整的响应
      setTopics(data.data || [])
      setTotal(data.meta?.total || 0)
      setTotalPages(data.meta?.totalPages || 0)
    } catch (error) {
      console.error('Failed to fetch topics:', error)
      // 设置默认值以防止崩溃
      setTopics([])
      setTotal(0)
      setTotalPages(0)
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async () => {
    if (!selectedFile) {
      setUploadResult({
        success: false,
        message: '请先选择文件',
      })
      return
    }

    try {
      setUploading(true)
      setUploadResult(null)

      const formData = new FormData()
      formData.append('file', selectedFile)

      const res = await fetch('/api/topics/import', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (data.success || res.ok) {
        setUploadResult({
          success: true,
          message: data.message || '导入成功',
        })
        // Refresh topics list and reset to first page
        setCurrentPage(1)
        await fetchTopics()
        // Close dialog after 2 seconds
        setTimeout(() => {
          setShowUploadDialog(false)
          setUploadResult(null)
          setSelectedFile(null)
        }, 2000)
      } else {
        setUploadResult({
          success: false,
          message: data.error || '导入失败',
        })
      }
    } catch (error) {
      console.error('Upload error:', error)
      setUploadResult({
        success: false,
        message: '上传失败，请重试',
      })
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setUploadResult(null)
    }
  }

  const handleDeleteClick = (id: number) => {
    setDeleteId(id)
    setDeleteTarget('single')
    setShowDeleteDialog(true)
  }

  const handleBatchDeleteClick = () => {
    setDeleteTarget('batch')
    setShowDeleteDialog(true)
  }

  const handleDeleteAllClick = () => {
    setDeleteTarget('all')
    setShowDeleteDialog(true)
  }

  const handleDelete = async () => {
    try {
      setDeleting(true)

      if (deleteTarget === 'single' && deleteId) {
        const res = await fetch(`/api/topics?id=${deleteId}`, {
          method: 'DELETE',
        })

        if (!res.ok) {
          throw new Error('删除失败')
        }
      } else if (deleteTarget === 'batch' && selectedIds.length > 0) {
        const res = await fetch('/api/topics/batch-delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: selectedIds }),
        })

        if (!res.ok) {
          throw new Error('批量删除失败')
        }
      } else if (deleteTarget === 'all') {
        const res = await fetch('/api/topics/delete-all', {
          method: 'POST',
        })

        if (!res.ok) {
          throw new Error('全部删除失败')
        }
      }

      // 刷新数据
      await fetchTopics()

      // 重置选中状态
      setSelectedIds([])
      setShowDeleteDialog(false)
      setDeleteId(null)
    } catch (error) {
      console.error('Delete error:', error)
      alert(error instanceof Error ? error.message : '删除失败')
    } finally {
      setDeleting(false)
    }
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === topics.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(topics.map(t => t.id))
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  const handleFetchMaterials = async (topicId: number) => {
    try {
      setFetchingIds(prev => [...prev, topicId])

      const res = await fetch(`/api/topics/${topicId}/fetch-materials`, {
        method: 'POST',
      })

      const data = await res.json()

      if (!res.ok) {
        alert(data.error || '拉取失败')
        return
      }

      alert(`成功拉取 ${data.data.savedCount} 条素材\n消费：¥${data.data.costMoney}\n余额：¥${data.data.remainMoney}`)

      // 刷新数据
      await fetchTopics()
    } catch (error) {
      console.error('Fetch materials error:', error)
      alert('拉取失败，请重试')
    } finally {
      setFetchingIds(prev => prev.filter(id => id !== topicId))
    }
  }

  const handleBatchFetchMaterials = async () => {
    // 筛选出状态为NEW的topic IDs
    const newTopicIds = selectedIds.filter(id => {
      const topic = topics.find(t => t.id === id)
      return topic?.pipelineStatus === 'NEW'
    })

    if (newTopicIds.length === 0) {
      alert('请选择状态为"新导入"的选题')
      return
    }

    if (!confirm(`将拉取 ${newTopicIds.length} 条选题的素材，是否继续？`)) {
      return
    }

    try {
      setBatchFetchProgress({ total: newTopicIds.length, completed: 0 })

      const res = await fetch('/api/topics/batch-fetch-materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicIds: newTopicIds }),
      })

      const data = await res.json()

      if (!res.ok) {
        alert(data.error || '批量拉取失败')
        return
      }

      alert(data.message)

      // 刷新数据
      await fetchTopics()
      setSelectedIds([])
    } catch (error) {
      console.error('Batch fetch materials error:', error)
      alert('批量拉取失败，请重试')
    } finally {
      setBatchFetchProgress(null)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW':
        return <Badge variant="outline">新导入</Badge>
      case 'FETCHED':
        return <Badge variant="secondary">已抓取</Badge>
      case 'IN_REVIEW':
        return <Badge variant="default">待审核</Badge>
      case 'DISTRIBUTED':
        return <Badge variant="success">已分发</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <MainLayout title="爆款选题" description="标题导入与智能处理">
      {/* Action Bar */}
      <div className="space-y-4 mb-6">
        {/* First Row: Search, Status, Upload */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="搜索标题或公众号..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">全部状态</option>
            <option value="NEW">新导入</option>
            <option value="FETCHED">已抓取</option>
            <option value="IN_REVIEW">待审核</option>
            <option value="DISTRIBUTED">已分发</option>
          </select>
          <Button onClick={() => setShowUploadDialog(true)}>
            <Upload className="w-4 h-4" />
            上传 Excel
          </Button>
          {selectedIds.length > 0 && (
            <Button
              variant="destructive"
              onClick={handleBatchDeleteClick}
            >
              <Trash2 className="w-4 h-4" />
              批量删除 ({selectedIds.length})
            </Button>
          )}
          {selectedIds.filter(id => topics.find(t => t.id === id)?.pipelineStatus === 'NEW').length > 0 && (
            <Button
              variant="default"
              onClick={handleBatchFetchMaterials}
              disabled={batchFetchProgress !== null}
            >
              <Download className="w-4 h-4" />
              {batchFetchProgress
                ? `拉取中... ${batchFetchProgress.completed}/${batchFetchProgress.total}`
                : `批量拉取 (${selectedIds.filter(id => topics.find(t => t.id === id)?.pipelineStatus === 'NEW').length})`}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={handleDeleteAllClick}
            className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
          >
            <Trash2 className="w-4 h-4" />
            全部删除
          </Button>
        </div>

        {/* Second Row: Read Count Range Filter */}
        <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/30">
          <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">阅读数范围：</span>
          <div className="flex flex-wrap gap-4">
            {[
              { value: '0-1000', label: '0-1000' },
              { value: '1000-5000', label: '1000-5000' },
              { value: '5000-20000', label: '5000-20000' },
              { value: '20000+', label: '20000+' },
            ].map((range) => (
              <label key={range.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedReadRanges.includes(range.value)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedReadRanges([...selectedReadRanges, range.value])
                    } else {
                      setSelectedReadRanges(selectedReadRanges.filter(r => r !== range.value))
                    }
                  }}
                  className="w-4 h-4 rounded border-input"
                />
                <span className="text-sm">{range.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Topics Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">加载中...</span>
            </div>
          ) : topics.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              暂无数据，请上传 Excel 文件导入标题
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="w-12 p-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === topics.length && topics.length > 0}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-input"
                      />
                    </th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">ID</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">公众号</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">书籍</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">标题</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">原文链接</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">Excel阅读数</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">点赞数</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">流水线状态</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">创建时间</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {topics.map((topic) => (
                    <tr key={topic.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(topic.id)}
                          onChange={() => toggleSelect(topic.id)}
                          className="w-4 h-4 rounded border-input"
                        />
                      </td>
                      <td className="p-4">
                        <div className="font-mono text-sm text-muted-foreground">{topic.id}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-sm">{topic.originalMpName}</div>
                      </td>
                      <td className="p-4">
                        <div className="text-sm text-muted-foreground">{topic.bookName || '-'}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-sm max-w-md line-clamp-2">{topic.title}</div>
                      </td>
                      <td className="p-4">
                        {topic.url ? (
                          <a
                            href={topic.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline max-w-xs truncate block"
                          >
                            查看原文 ↗
                          </a>
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <TrendingUp className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{topic.readCount.toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Heart className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{topic.likeCount.toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        {getStatusBadge(topic.pipelineStatus)}
                      </td>
                      <td className="p-4 text-center text-sm text-muted-foreground">
                        {format(new Date(topic.createdAt), 'yyyy-MM-dd HH:mm')}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {topic.pipelineStatus === 'NEW' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleFetchMaterials(topic.id)}
                              disabled={fetchingIds.includes(topic.id)}
                              className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-950"
                            >
                              {fetchingIds.includes(topic.id) ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Download className="w-4 h-4" />
                              )}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(topic.id)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-950"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {!loading && topics.length > 0 && (
            <div className="border-t border-border p-4 flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                共 {total} 条记录，第 {currentPage} / {totalPages} 页
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  上一页
                </Button>

                {/* Page Selector */}
                <select
                  value={currentPage}
                  onChange={(e) => setCurrentPage(Number(e.target.value))}
                  className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <option key={page} value={page}>
                      第 {page} 页
                    </option>
                  ))}
                </select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  下一页
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      {showUploadDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => !uploading && setShowUploadDialog(false)}>
          <div className="bg-card rounded-lg p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">上传 Excel 文件</h3>

            {!uploadResult ? (
              <>
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center mb-4">
                  <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer inline-block px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                  >
                    选择 Excel 文件
                  </label>
                  {selectedFile && (
                    <p className="text-sm text-muted-foreground mt-3">
                      已选择: <span className="font-medium">{selectedFile.name}</span>
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">
                    支持 .xlsx, .xls, .csv 格式
                  </p>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                  <h4 className="text-sm font-medium mb-2 text-blue-900 dark:text-blue-100">Excel 表头要求</h4>
                  <div className="text-xs space-y-1 text-blue-800 dark:text-blue-200">
                    <div>必填列：<strong>公众号</strong>、<strong>标题</strong>、<strong>阅读数</strong></div>
                    <div>可选列：<strong>点赞数</strong>、<strong>文章链接</strong></div>
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                  <h4 className="text-sm font-medium mb-2 text-blue-900 dark:text-blue-100">双重漏斗逻辑</h4>
                  <div className="text-xs space-y-1 text-blue-800 dark:text-blue-200">
                    <div>• Excel阅读数 &le;1000: 仅导入</div>
                    <div>• Excel阅读数 &gt;1000: 抓取素材</div>
                    <div>• 最新阅读数 &le;20000: 进素材库</div>
                    <div>• 最新阅读数 &gt;20000: 自动AI创作</div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowUploadDialog(false)}
                    className="flex-1"
                    disabled={uploading}
                  >
                    取消
                  </Button>
                  <Button
                    onClick={handleFileUpload}
                    className="flex-1"
                    disabled={uploading || !selectedFile}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        处理中...
                      </>
                    ) : (
                      '确认导入'
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                {uploadResult.success ? (
                  <>
                    <CheckCircle2 className="w-16 h-16 mx-auto mb-4 text-green-500" />
                    <p className="text-lg font-semibold mb-2">导入成功！</p>
                    <p className="text-sm text-muted-foreground">{uploadResult.message}</p>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
                    <p className="text-lg font-semibold mb-2">导入失败</p>
                    <p className="text-sm text-muted-foreground">{uploadResult.message}</p>
                    <Button
                      onClick={() => setUploadResult(null)}
                      className="mt-4"
                    >
                      重试
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => !deleting && setShowDeleteDialog(false)}>
          <div className="bg-card rounded-lg p-6 max-w-md w-full mx-4 border border-border" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">确认删除</h3>
            <p className="text-sm text-muted-foreground mb-6">
              {deleteTarget === 'single'
                ? '确定要删除这条记录吗？此操作不可撤销。'
                : deleteTarget === 'batch'
                  ? `确定要删除选中的 ${selectedIds.length} 条记录吗？此操作不可撤销。`
                  : `⚠️ 警告：确定要删除所有爆款选题记录吗？\n\n当前共有 ${total} 条记录，删除后将无法恢复！此操作不可撤销。`}
            </p>
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowDeleteDialog(false)}
                disabled={deleting}
              >
                取消
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    删除中...
                  </>
                ) : (
                  '确认删除'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  )
}
