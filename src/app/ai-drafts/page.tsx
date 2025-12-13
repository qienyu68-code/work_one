'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Check, X, Save, Code, Eye, Maximize2,
  ChevronLeft, ChevronRight, Loader2,
  RotateCcw, Download, Bold, Italic,
  Heading1, Heading2, Link as LinkIcon,
  Undo, Redo, Search, ChevronDown, ChevronUp
} from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

interface DraftArticle {
  id: number
  sourceId: number
  title: string
  htmlContent: string
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'
  createdAt: string
  updatedAt: string
  source?: {
    mpName: string
    url: string
    latestReadCount: number
  }
}

export default function AIDraftsPage() {
  const [drafts, setDrafts] = useState<DraftArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDraftId, setSelectedDraftId] = useState<number | null>(null)
  const [htmlContent, setHtmlContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')
  const [hasChanges, setHasChanges] = useState(false)
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [editMode, setEditMode] = useState<'visual' | 'code'>('visual')
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [filteredDrafts, setFilteredDrafts] = useState<DraftArticle[]>([])
  const [cardsCollapsed, setCardsCollapsed] = useState(false)
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [showApproveDialog, setShowApproveDialog] = useState(false)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  const editorRef = useRef<HTMLDivElement>(null)
  const isInitializing = useRef(false)

  const fetchDrafts = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/draft-articles')
      const data = await res.json()
      setDrafts(data.data || [])
    } catch (error) {
      console.error('Failed to fetch drafts:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDrafts()
  }, [fetchDrafts])

  useEffect(() => {
    if (selectedDraftId) {
      const draft = drafts.find(d => d.id === selectedDraftId)
      if (draft) {
        setHtmlContent(draft.htmlContent)
        setOriginalContent(draft.htmlContent)
        setHasChanges(false)
        setHistory([draft.htmlContent])
        setHistoryIndex(0)

        // Initialize editor content
        if (editorRef.current && editMode === 'visual') {
          isInitializing.current = true
          editorRef.current.innerHTML = draft.htmlContent
          setTimeout(() => {
            isInitializing.current = false
          }, 100)
        }
      }
    }
  }, [selectedDraftId, drafts, editMode])

  useEffect(() => {
    let filtered = drafts

    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter(d => d.status === statusFilter)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(d =>
        d.title.toLowerCase().includes(query) ||
        (d.source?.mpName && d.source.mpName.toLowerCase().includes(query))
      )
    }

    setFilteredDrafts(filtered)
  }, [drafts, searchQuery, statusFilter])

  // Auto-dismiss message after 3 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [message])

  const handleContentChange = (newContent: string) => {
    if (isInitializing.current) return

    setHtmlContent(newContent)
    setHasChanges(newContent !== originalContent)

    if (newContent !== history[historyIndex]) {
      const newHistory = history.slice(0, historyIndex + 1)
      newHistory.push(newContent)
      if (newHistory.length > 50) newHistory.shift()
      setHistory(newHistory)
      setHistoryIndex(newHistory.length - 1)
    }
  }

  const handleUndo = () => {
    if (historyIndex > 0) {
      const previousIndex = historyIndex - 1
      setHistoryIndex(previousIndex)
      setHtmlContent(history[previousIndex])
      setHasChanges(history[previousIndex] !== originalContent)
    }
  }

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1
      setHistoryIndex(nextIndex)
      setHtmlContent(history[nextIndex])
      setHasChanges(history[nextIndex] !== originalContent)
    }
  }

  const handleSave = async () => {
    if (!selectedDraftId || !hasChanges) return

    try {
      setSaving(true)
      const res = await fetch(`/api/draft-articles/${selectedDraftId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ htmlContent }),
      })

      if (res.ok) {
        setOriginalContent(htmlContent)
        setHasChanges(false)
        setLastSaved(new Date())
        await fetchDrafts()
      }
    } catch (error) {
      console.error('Failed to save:', error)
      alert('保存失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  const handleResetClick = useCallback((e?: React.MouseEvent) => {
    e?.preventDefault()
    e?.stopPropagation()

    if (isInitializing.current) {
      return
    }

    setShowResetDialog(true)
  }, [])

  const handleResetConfirm = useCallback(() => {
    setShowResetDialog(false)

    // Mark as initializing
    isInitializing.current = true

    // Batch all state updates together
    setTimeout(() => {
      setHtmlContent(originalContent)
      setHasChanges(false)
      setHistory([originalContent])
      setHistoryIndex(0)

      // Update DOM for visual mode
      if (editMode === 'visual' && editorRef.current) {
        editorRef.current.innerHTML = originalContent
      }

      // Reset flag after all updates
      setTimeout(() => {
        isInitializing.current = false
      }, 100)
    }, 0)
  }, [originalContent, editMode])

  const handleApproveClick = () => {
    if (!selectedDraftId) return
    setShowApproveDialog(true)
  }

  const handleApproveConfirm = async () => {
    setShowApproveDialog(false)
    if (!selectedDraftId) return

    try {
      setSaving(true)
      const res = await fetch(`/api/draft-articles/${selectedDraftId}/approve`, {
        method: 'POST',
      })

      const data = await res.json()

      if (res.ok) {
        setMessage({ type: 'success', text: '草稿已通过，分发任务已创建' })
        await fetchDrafts()
        setSelectedDraftId(null)
      } else {
        setMessage({ type: 'error', text: `通过失败: ${data.error || '未知错误'}` })
      }
    } catch (error) {
      console.error('Approve failed:', error)
      setMessage({ type: 'error', text: '通过失败，请重试' })
    } finally {
      setSaving(false)
    }
  }

  const handleRejectClick = () => {
    if (!selectedDraftId) return
    setShowRejectDialog(true)
  }

  const handleRejectConfirm = async () => {
    setShowRejectDialog(false)
    if (!selectedDraftId) return

    try {
      setSaving(true)
      const res = await fetch(`/api/draft-articles/${selectedDraftId}/reject`, {
        method: 'POST',
      })

      if (res.ok) {
        setMessage({ type: 'success', text: '草稿已拒绝' })
        await fetchDrafts()
      } else {
        const data = await res.json()
        setMessage({ type: 'error', text: `拒绝失败: ${data.error || '未知错误'}` })
      }
    } catch (error) {
      console.error('Reject failed:', error)
      setMessage({ type: 'error', text: '拒绝失败，请重试' })
    } finally {
      setSaving(false)
    }
  }

  const selectedDraft = drafts.find(d => d.id === selectedDraftId)

  if (loading) {
    return (
      <MainLayout title="AI 创作" description="AI草稿编辑与预览">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">加载中...</span>
        </div>
      </MainLayout>
    )
  }

  if (drafts.length === 0) {
    return (
      <MainLayout title="AI 创作" description="AI草稿编辑与预览">
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-96">
            <Eye className="w-16 h-16 text-muted-foreground opacity-20 mb-4" />
            <p className="text-muted-foreground mb-2">暂无 AI 草稿</p>
            <p className="text-sm text-muted-foreground">
              请先在「素材管理」页面使用 AI 创作功能
            </p>
          </CardContent>
        </Card>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="AI 创作" description="AI草稿编辑与预览">
      {/* Message Toast */}
      {message && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg transition-all ${message.type === 'success'
            ? 'bg-green-500 text-white'
            : 'bg-red-500 text-white'
            }`}
          onClick={() => setMessage(null)}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? '✅' : '❌'}
            <span>{message.text}</span>
            <button className="ml-2 hover:opacity-80" onClick={() => setMessage(null)}>×</button>
          </div>
        </div>
      )}

      <div className="flex flex-col h-[calc(100vh-8rem)] gap-4">
        {/* Collapsible Top Section */}
        {!cardsCollapsed ? (
          <>
            {/* Search & Filter Bar */}
            <div className="flex items-center gap-3 pb-3 border-b">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="搜索标题或来源..."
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
                <option value="PENDING_REVIEW">待审核</option>
                <option value="APPROVED">已通过</option>
                <option value="REJECTED">已拒绝</option>
              </select>

              <div className="flex items-center gap-2 text-sm text-muted-foreground ml-auto">
                <span>共 {filteredDrafts.length} 个草稿</span>
              </div>

              {selectedDraftId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCardsCollapsed(true)}
                  className="h-8"
                >
                  <ChevronUp className="w-4 h-4 mr-1" />
                  收起
                </Button>
              )}
            </div>

            {/* Draft Cards Grid */}
            <div className="grid grid-cols-3 gap-4 pb-4 border-b overflow-auto max-h-[180px]">
              {filteredDrafts.length === 0 ? (
                <div className="col-span-3 text-center py-8 text-muted-foreground">
                  {searchQuery || statusFilter !== 'all' ? '未找到匹配的草稿' : '暂无草稿'}
                </div>
              ) : (
                filteredDrafts.map((draft) => (
                  <Card
                    key={draft.id}
                    onClick={() => setSelectedDraftId(draft.id)}
                    className={cn(
                      "cursor-pointer hover:shadow-md transition-all",
                      selectedDraftId === draft.id && "ring-2 ring-primary shadow-lg"
                    )}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm line-clamp-2 flex-1 pr-2">
                          {draft.title}
                        </h4>
                        <Badge
                          variant={
                            draft.status === 'APPROVED' ? 'default' :
                              draft.status === 'REJECTED' ? 'destructive' :
                                'secondary'
                          }
                          className="shrink-0 text-xs"
                        >
                          {draft.status === 'APPROVED' ? '✓' :
                            draft.status === 'REJECTED' ? '✗' :
                              '⏳'}
                        </Badge>
                      </div>
                      {draft.source && (
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs text-muted-foreground">来源:</span>
                          <span className="text-xs font-medium">{draft.source.mpName}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{format(new Date(draft.updatedAt), 'MM-dd HH:mm')}</span>
                        {draft.source && (
                          <span className="text-blue-600 dark:text-blue-400">
                            阅读 {draft.source.latestReadCount.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </>
        ) : null}

        {/* Editor Section */}
        {selectedDraft && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-2 pb-2 border-b">
              <div className="flex items-center gap-1.5">
                {/* Show expand button when cards are collapsed */}
                {cardsCollapsed && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setCardsCollapsed(false)}
                      className="h-7 w-7"
                      title="展开草稿列表"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                    <div className="h-5 w-px bg-border mx-1" />
                  </>
                )}
                <Button
                  variant={editMode === 'visual' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setEditMode('visual')}
                >
                  <Eye className="w-4 h-4 mr-1" />
                  可视化
                </Button>
                <Button
                  variant={editMode === 'code' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setEditMode('code')}
                >
                  <Code className="w-4 h-4 mr-1" />
                  源码
                </Button>
                <div className="h-6 w-px bg-border mx-2" />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                  title="撤销"
                >
                  <Undo className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleRedo}
                  disabled={historyIndex >= history.length - 1}
                  title="重做"
                >
                  <Redo className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {hasChanges ? '未保存' : lastSaved ? `已保存 ${format(lastSaved, 'HH:mm:ss')}` : ''}
                </span>
                {hasChanges && (
                  <Button variant="ghost" size="sm" onClick={handleResetClick}>
                    <RotateCcw className="w-4 h-4 mr-1" />
                    重置
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSave}
                  disabled={!hasChanges || saving}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-1" />
                  )}
                  保存
                </Button>
                {selectedDraft.status === 'PENDING_REVIEW' && (
                  <>
                    <Button variant="destructive" size="sm" onClick={handleRejectClick}>
                      <X className="w-4 h-4 mr-1" />
                      拒绝
                    </Button>
                    <Button variant="default" size="sm" onClick={handleApproveClick}>
                      <Check className="w-4 h-4 mr-1" />
                      通过
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Split Panel */}
            <div className="flex-1 flex gap-4 min-h-0 overflow-hidden">
              {/* Left: Editor - 60% width */}
              <Card className="flex-[3] overflow-hidden">
                <CardContent className="p-4 h-full flex flex-col">
                  <h3 className="font-semibold mb-3 text-sm text-muted-foreground">
                    {editMode === 'visual' ? '📝 编辑器' : '💻 HTML源码'}
                  </h3>
                  {editMode === 'code' ? (
                    <textarea
                      value={htmlContent}
                      onChange={(e) => handleContentChange(e.target.value)}
                      className="flex-1 p-4 border rounded-md font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  ) : (
                    <div
                      ref={editorRef}
                      contentEditable
                      suppressContentEditableWarning
                      onInput={(e) => handleContentChange(e.currentTarget.innerHTML)}
                      className="flex-1 p-4 border rounded-md overflow-auto focus:outline-none focus:ring-2 focus:ring-primary prose prose-sm max-w-none"
                    />
                  )}
                </CardContent>
              </Card>

              {/* Right: Live Preview - 40% width */}
              <Card className="flex-[2] overflow-hidden">
                <CardContent className="p-4 h-full flex flex-col bg-gray-50 dark:bg-gray-900">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-sm text-muted-foreground">
                      📱 实时预览
                    </h3>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Maximize2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Mobile Preview Frame */}
                  <div className="flex-1 flex justify-center overflow-auto">
                    <div className="max-w-[375px] w-full h-fit bg-white dark:bg-gray-800 rounded-lg shadow-2xl overflow-hidden my-auto">
                      {/* Status Bar */}
                      <div className="h-6 bg-gray-100 dark:bg-gray-700 flex items-center justify-between px-4 text-xs text-gray-500">
                        <span>9:41</span>
                        <div className="flex gap-1">
                          <div className="w-4 h-4 rounded-full bg-gray-300" />
                        </div>
                      </div>

                      {/* Content - Adaptive height based on cards collapsed state */}
                      <div
                        className="overflow-auto"
                        style={{
                          maxHeight: cardsCollapsed
                            ? 'calc(100vh - 16rem)'  // More space when collapsed
                            : 'calc(100vh - 32rem)'  // Less space when expanded
                        }}
                      >
                        <iframe
                          srcDoc={htmlContent}
                          className="w-full min-h-[600px] border-0"
                          title="Article Preview"
                          sandbox="allow-same-origin"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Reset Confirmation Dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认重置</AlertDialogTitle>
            <AlertDialogDescription>
              确定要重置所有修改吗？此操作将恢复到原始内容，所有未保存的更改将丢失。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetConfirm}>
              确定
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Approve Confirmation Dialog */}
      <AlertDialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认通过</AlertDialogTitle>
            <AlertDialogDescription>
              确定通过此草稿吗？通过后将创建分发任务。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleApproveConfirm}>
              确定
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Confirmation Dialog */}
      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认拒绝</AlertDialogTitle>
            <AlertDialogDescription>
              确定拒绝此草稿吗？拒绝后草稿状态将变更为已拒绝。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleRejectConfirm}>
              确定
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  )
}
