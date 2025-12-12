'use client'

import { useState, useEffect } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Search, X, Sparkles, Loader2, Trash2 } from 'lucide-react'
import { format } from 'date-fns'

interface SourceArticle {
  id: number
  topicId: number
  mpName: string          // 公众号名称
  title: string           // 文章标题
  url: string             // 原文链接
  content: string         // 文章摘要
  latestReadCount: number // 阅读量
  publishedAt: string     // 发布时间
  status: 'UNUSED' | 'USED'
  createdAt: string
  topic: {
    originalMpName: string
    title: string
  }
}

interface ApiResponse {
  data: SourceArticle[]
  meta: {
    total: number
    page: number
    pageSize: number
    totalPages: number
  }
}

export default function SourceArticlesPage() {
  const [articles, setArticles] = useState<SourceArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedReadCountRange, setSelectedReadCountRange] = useState<string>('all') // 新增：阅读量范围
  const [selectedArticle, setSelectedArticle] = useState<number | null>(null)

  // 删除状态
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<'single' | 'batch' | 'all'>('single')
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)

  // AI创作状态
  const [generatingIds, setGeneratingIds] = useState<number[]>([])

  // 分页状态
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  // Fetch articles on mount and when page or filters change
  useEffect(() => {
    fetchArticles()
  }, [currentPage, searchQuery, selectedStatus, selectedReadCountRange]) // 添加readCountRange依赖

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1)
    }
  }, [searchQuery, selectedStatus, selectedReadCountRange]) // 添加readCountRange依赖

  const fetchArticles = async () => {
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

      if (selectedReadCountRange && selectedReadCountRange !== 'all') {
        params.append('readCountRange', selectedReadCountRange) // 新增：阅读量范围参数
      }

      const res = await fetch(`/api/source-articles?${params.toString()}`)
      const data: ApiResponse = await res.json()

      setArticles(data.data || [])
      setTotal(data.meta?.total || 0)
      setTotalPages(data.meta?.totalPages || 0)
    } catch (error) {
      console.error('Failed to fetch articles:', error)
      setArticles([])
      setTotal(0)
      setTotalPages(0)
    } finally {
      setLoading(false)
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
        const res = await fetch(`/api/source-articles?id=${deleteId}`, {
          method: 'DELETE',
        })

        if (!res.ok) {
          throw new Error('删除失败')
        }
      } else if (deleteTarget === 'batch' && selectedIds.length > 0) {
        const res = await fetch('/api/source-articles/batch-delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: selectedIds }),
        })

        if (!res.ok) {
          throw new Error('批量删除失败')
        }
      } else if (deleteTarget === 'all') {
        const res = await fetch('/api/source-articles/delete-all', {
          method: 'POST',
        })

        if (!res.ok) {
          throw new Error('全部删除失败')
        }
      }

      // 刷新数据
      await fetchArticles()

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

  const handleGenerateAI = async (articleId: number) => {
    try {
      setGeneratingIds(prev => [...prev, articleId])

      const res = await fetch(`/api/source-articles/${articleId}/generate`, {
        method: 'POST',
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'AI创作失败')
      }

      alert(`AI创作成功！草稿ID: ${data.data.draftArticleId}`)

      // 刷新数据
      await fetchArticles()
    } catch (error) {
      console.error('AI generation error:', error)
      alert(error instanceof Error ? error.message : 'AI创作失败，请重试')
    } finally {
      setGeneratingIds(prev => prev.filter(id => id !== articleId))
    }
  }

  const toggleSelectAll = () => {
    if (selectedIds.length === articles.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(articles.map(a => a.id))
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }


  const currentArticle = articles.find(a => a.id === selectedArticle)

  return (
    <MainLayout title="Source Articles" description="素材库管理">
      {/* 筛选栏 */}
      <div className="flex gap-4 items-center mb-6">
        {/* 搜索框 */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="搜索标题或公众号..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* 状态筛选 */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="all">全部状态</option>
          <option value="UNUSED">未创作</option>
          <option value="USED">已创作</option>
        </select>

        {/* 阅读量范围筛选 */}
        <select
          value={selectedReadCountRange}
          onChange={(e) => setSelectedReadCountRange(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="all">全部阅读量</option>
          <option value="0-1000">0-1000</option>
          <option value="1000-5000">1000-5000</option>
          <option value="5000-20000">5000-20000</option>
          <option value="20000+">20000+</option>
        </select>

        {selectedIds.length > 0 && (
          <Button
            variant="destructive"
            onClick={handleBatchDeleteClick}
          >
            <Trash2 className="w-4 h-4" />
            批量删除 ({selectedIds.length})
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

      {/* Articles Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">加载中...</span>
            </div>
          ) : articles.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              暂无数据
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/50">
                  <tr>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">公众号</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">标题</th>
                    <th className="text-left p-4 text-sm font-medium text-muted-foreground">原文链接</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">阅读量</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">发布时间</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">状态</th>
                    <th className="text-center p-4 text-sm font-medium text-muted-foreground">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {articles.map((article) => (
                    <tr key={article.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <div className="font-medium text-sm">{article.mpName}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-sm max-w-md line-clamp-2">{article.title}</div>
                      </td>
                      <td className="p-4">
                        {article.url ? (
                          <a
                            href={article.url}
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
                      <td className="p-4 text-center text-sm">
                        <span className="font-medium text-blue-600 dark:text-blue-400">
                          {article.latestReadCount.toLocaleString()}
                        </span>
                      </td>
                      <td className="p-4 text-center text-sm text-muted-foreground">
                        {format(new Date(article.publishedAt), 'yyyy-MM-dd')}
                      </td>
                      <td className="p-4 text-center">
                        <Badge variant={article.status === 'USED' ? 'default' : 'outline'}>
                          {article.status === 'USED' ? '已创作' : '未创作'}
                        </Badge>
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {article.status === 'UNUSED' && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleGenerateAI(article.id)}
                              disabled={generatingIds.includes(article.id)}
                              className="bg-purple-600 hover:bg-purple-700 text-white"
                            >
                              {generatingIds.includes(article.id) ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin mr-1" />
                                  AI创作中...
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-4 h-4 mr-1" />
                                  AI创作
                                </>
                              )}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(article.id)}
                          >
                            <X className="w-4 h-4" />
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
          {!loading && articles.length > 0 && (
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

      {/* Article Detail Drawer */}
      {selectedArticle && currentArticle && (
        <div className="fixed inset-y-0 right-0 w-full sm:w-[600px] bg-card border-l border-border shadow-2xl z-50 flex flex-col">
          <div className="p-6 border-b border-border flex items-center justify-between">
            <h3 className="text-lg font-semibold">素材详情</h3>
            <Button variant="ghost" size="icon" onClick={() => setSelectedArticle(null)}>
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="flex-1 overflow-auto p-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">标题</label>
                <h4 className="text-lg font-semibold mt-1">{currentArticle.title}</h4>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">公众号</label>
                  <p className="mt-1">{currentArticle.topic.originalMpName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">创建时间</label>
                  <p className="mt-1">{format(new Date(currentArticle.createdAt), 'yyyy-MM-dd HH:mm')}</p>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">状态</label>
                <div className="mt-1">
                  <Badge variant={currentArticle.status === 'USED' ? 'default' : 'outline'}>
                    {currentArticle.status === 'USED' ? '已创作' : '未创作'}
                  </Badge>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">文章内容</label>
                <div className="mt-2 p-4 bg-muted rounded-lg text-sm whitespace-pre-wrap max-h-[500px] overflow-auto">
                  {currentArticle.content}
                </div>
              </div>
            </div>
          </div>
          <div className="p-6 border-t border-border">
            <Button className="w-full" onClick={() => {
              alert('开始 AI 创作...')
              setSelectedArticle(null)
            }}>
              <Sparkles className="w-4 h-4" />
              发起 AI 创作
            </Button>
          </div>
        </div>
      )}

      {/* Drawer Overlay */}
      {selectedArticle && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => setSelectedArticle(null)}
        />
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
                  : `⚠️ 警告：确定要删除所有素材记录吗？\n\n当前共有 ${total} 条记录，删除后将无法恢复！此操作不可撤销。`}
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
