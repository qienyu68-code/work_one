'use client'

import { useState, useEffect, useCallback } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
  Plus,
  Radio,
  Edit,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
  MessageSquare,
  FileText,
  X,
} from 'lucide-react'

interface Channel {
  id: number
  name: string
  appId: string
  appSecret: string
  fanCommentEnabled: number
  commentEnabled: number
  declareOriginal: string
  createdAt: string
  updatedAt: string
  _count?: {
    dispatchJobs: number
  }
}

interface ChannelForm {
  name: string
  appId: string
  appSecret: string
  fanCommentEnabled: number
  commentEnabled: number
  declareOriginal: string
}

const defaultForm: ChannelForm = {
  name: '',
  appId: '',
  appSecret: '',
  fanCommentEnabled: 0,
  commentEnabled: 1,
  declareOriginal: '0',
}

export default function ChannelsPage() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showDialog, setShowDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null)
  const [deletingChannel, setDeletingChannel] = useState<Channel | null>(null)
  const [form, setForm] = useState<ChannelForm>(defaultForm)
  const [showSecret, setShowSecret] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch('/api/channels')
      if (res.ok) {
        const data = await res.json()
        setChannels(data)
      }
    } catch (error) {
      console.error('Failed to fetch channels:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchChannels()
  }, [fetchChannels])

  // Auto-dismiss message
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [message])

  const handleAdd = () => {
    setEditingChannel(null)
    setForm(defaultForm)
    setShowSecret(false)
    setShowDialog(true)
  }

  const handleEdit = (channel: Channel) => {
    setEditingChannel(channel)
    setForm({
      name: channel.name,
      appId: channel.appId,
      appSecret: channel.appSecret,
      fanCommentEnabled: channel.fanCommentEnabled,
      commentEnabled: channel.commentEnabled,
      declareOriginal: channel.declareOriginal,
    })
    setShowSecret(false)
    setShowDialog(true)
  }

  const handleDelete = (channel: Channel) => {
    setDeletingChannel(channel)
    setShowDeleteDialog(true)
  }

  const handleSubmit = async () => {
    if (!form.name || !form.appId || !form.appSecret) {
      setMessage({ type: 'error', text: '请填写所有必填字段' })
      return
    }

    setSaving(true)
    try {
      const url = editingChannel
        ? `/api/channels/${editingChannel.id}`
        : '/api/channels'
      const method = editingChannel ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (res.ok) {
        setMessage({
          type: 'success',
          text: editingChannel ? '渠道配置已更新' : '渠道已创建',
        })
        setShowDialog(false)
        fetchChannels()
      } else {
        setMessage({ type: 'error', text: data.error || '操作失败' })
      }
    } catch (error) {
      console.error('Submit failed:', error)
      setMessage({ type: 'error', text: '操作失败，请重试' })
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingChannel) return

    setSaving(true)
    try {
      const res = await fetch(`/api/channels/${deletingChannel.id}`, {
        method: 'DELETE',
      })

      const data = await res.json()

      if (res.ok) {
        setMessage({ type: 'success', text: '渠道已删除' })
        setShowDeleteDialog(false)
        setDeletingChannel(null)
        fetchChannels()
      } else {
        setMessage({ type: 'error', text: data.error || '删除失败' })
      }
    } catch (error) {
      console.error('Delete failed:', error)
      setMessage({ type: 'error', text: '删除失败，请重试' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <MainLayout title="账号管理" description="公众号配置管理">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">加载中...</span>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="账号管理" description="公众号配置管理">
      {/* Message Toast */}
      {message && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg ${message.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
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

      {/* Action Bar */}
      <div className="flex items-center justify-between mb-6">
        <div className="text-sm text-muted-foreground">
          共 {channels.length} 个公众号
        </div>
        <Button onClick={handleAdd}>
          <Plus className="w-4 h-4 mr-1" />
          新增公众号
        </Button>
      </div>

      {/* Channels Grid */}
      {channels.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Radio className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-2">暂无公众号</h3>
            <p className="text-sm text-muted-foreground mb-4">点击上方按钮添加第一个公众号</p>
            <Button onClick={handleAdd}>
              <Plus className="w-4 h-4 mr-1" />
              新增公众号
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {channels.map((channel) => (
            <Card key={channel.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Radio className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{channel.name}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                        {channel.appId.slice(0, 8)}...{channel.appId.slice(-4)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(channel)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(channel)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      评论功能
                    </span>
                    <Badge variant={channel.commentEnabled === 1 ? 'default' : 'secondary'}>
                      {channel.commentEnabled === 1 ? '开启' : '关闭'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      粉丝评论
                    </span>
                    <Badge variant="outline">
                      {channel.fanCommentEnabled === 1 ? '仅粉丝' : '所有人'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      原创声明
                    </span>
                    <Badge variant={channel.declareOriginal === '1' ? 'default' : 'secondary'}>
                      {channel.declareOriginal === '1' ? '声明' : '不声明'}
                    </Badge>
                  </div>
                  {channel._count && channel._count.dispatchJobs > 0 && (
                    <div className="pt-2 border-t mt-2">
                      <span className="text-xs text-muted-foreground">
                        已分发 {channel._count.dispatchJobs} 篇文章
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {editingChannel ? '编辑公众号配置' : '新增公众号'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              配置公众号的基本信息和发布选项
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-2">
            {/* 基本信息区域 */}
            <div className="space-y-3 p-3 bg-muted/40 rounded-lg border">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">基本信息</h4>
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <Label htmlFor="name" className="text-sm">公众号名称 <span className="text-destructive">*</span></Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="输入公众号名称"
                    className="h-8"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="appId" className="text-sm">开发者ID <span className="text-destructive">*</span></Label>
                    <Input
                      id="appId"
                      value={form.appId}
                      onChange={(e) => setForm({ ...form, appId: e.target.value })}
                      placeholder="wx123..."
                      className="h-8 font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="appSecret" className="text-sm">开发者密码 <span className="text-destructive">*</span></Label>
                    <div className="relative">
                      <Input
                        id="appSecret"
                        type={showSecret ? 'text' : 'password'}
                        value={form.appSecret}
                        onChange={(e) => setForm({ ...form, appSecret: e.target.value })}
                        placeholder="••••••"
                        className="h-8 font-mono text-xs pr-8"
                      />
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowSecret(!showSecret)}
                      >
                        {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 发布配置区域 */}
            <div className="space-y-3 p-3 bg-muted/40 rounded-lg border">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">发布配置</h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-sm">评论功能</Label>
                  <div className="flex h-8 rounded-md overflow-hidden border">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, commentEnabled: 1 })}
                      className={`flex-1 text-xs font-medium transition-colors ${form.commentEnabled === 1 ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                        }`}
                    >开启</button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, commentEnabled: 0 })}
                      className={`flex-1 text-xs font-medium transition-colors border-l ${form.commentEnabled === 0 ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                        }`}
                    >关闭</button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">原创声明</Label>
                  <div className="flex h-8 rounded-md overflow-hidden border">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, declareOriginal: '1' })}
                      className={`flex-1 text-xs font-medium transition-colors ${form.declareOriginal === '1' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                        }`}
                    >是</button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, declareOriginal: '0' })}
                      className={`flex-1 text-xs font-medium transition-colors border-l ${form.declareOriginal === '0' ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                        }`}
                    >否</button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm">粉丝评论</Label>
                  <div className="flex h-8 rounded-md overflow-hidden border">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, fanCommentEnabled: 0 })}
                      className={`flex-1 text-xs font-medium transition-colors ${form.fanCommentEnabled === 0 ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                        }`}
                    >全部</button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, fanCommentEnabled: 1 })}
                      className={`flex-1 text-xs font-medium transition-colors border-l ${form.fanCommentEnabled === 1 ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'
                        }`}
                    >仅粉丝</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmit} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              {editingChannel ? '保存' : '创建'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除公众号「{deletingChannel?.name}」吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={saving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  )
}
