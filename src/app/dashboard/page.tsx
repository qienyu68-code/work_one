'use client'

import { useState, useEffect } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileText, BookOpen, Sparkles, Send, ArrowUpRight, ArrowDownRight, Loader2 } from 'lucide-react'
import { format } from 'date-fns'

interface DashboardData {
  today: {
    importedTopics: number
    newArticles: number
    aiDrafts: number
    successfulDispatches: number
  }
  pipeline: {
    importedTopics: number
    fetchedArticles: number
    aiDrafts: number
    successDispatches: number
  }
  recentDrafts: Array<{
    id: number
    title: string
    status: string
    updatedAt: string
  }>
  recentJobs: Array<{
    id: number
    status: string
    createdAt: string
    channel: {
      name: string
    }
  }>
}

function StatCard({
  title,
  value,
  icon: Icon,
  trend
}: {
  title: string
  value: number
  icon: React.ElementType
  trend?: { value: number; isPositive: boolean }
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <h3 className="text-3xl font-bold mt-2">{value}</h3>
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                {trend.isPositive ? (
                  <ArrowUpRight className="w-4 h-4 text-green-500" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 text-red-500" />
                )}
                <span className={`text-sm ${trend.isPositive ? 'text-green-500' : 'text-red-500'}`}>
                  {Math.abs(trend.value)}%
                </span>
              </div>
            )}
          </div>
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Icon className="w-6 h-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function PipelineFunnel({ data }: { data: DashboardData['pipeline'] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>内容处理流程</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between py-8">
          <div className="flex-1 text-center">
            <div className="w-24 h-24 mx-auto rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center mb-3">
              <FileText className="w-10 h-10 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="text-2xl font-bold">{data.importedTopics}</div>
            <div className="text-sm text-muted-foreground">标题导入</div>
          </div>
          <div className="w-12 flex items-center justify-center">
            <div className="w-full h-0.5 bg-border"></div>
          </div>
          <div className="flex-1 text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center mb-3">
              <BookOpen className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <div className="text-2xl font-bold">{data.fetchedArticles}</div>
            <div className="text-sm text-muted-foreground">素材拉取</div>
          </div>
          <div className="w-12 flex items-center justify-center">
            <div className="w-full h-0.5 bg-border"></div>
          </div>
          <div className="flex-1 text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center mb-3">
              <Sparkles className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="text-2xl font-bold">{data.aiDrafts}</div>
            <div className="text-sm text-muted-foreground">AI创作</div>
          </div>
          <div className="w-12 flex items-center justify-center">
            <div className="w-full h-0.5 bg-border"></div>
          </div>
          <div className="flex-1 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center mb-3">
              <Send className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div className="text-2xl font-bold">{data.successDispatches}</div>
            <div className="text-sm text-muted-foreground">成功分发</div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/dashboard/stats')
      const result = await res.json()

      if (result.success) {
        setData(result.data)
      } else {
        setError(result.error || '获取数据失败')
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
      setError('获取数据失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <MainLayout title="Dashboard" description="内容管理概览">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">加载中...</span>
        </div>
      </MainLayout>
    )
  }

  if (error || !data) {
    return (
      <MainLayout title="Dashboard" description="内容管理概览">
        <div className="text-center py-12">
          <p className="text-destructive">{error || '数据加载失败'}</p>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout title="Dashboard" description="内容管理概览">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard
          title="今日导入标题"
          value={data.today.importedTopics}
          icon={FileText}
        />
        <StatCard
          title="今日新增素材"
          value={data.today.newArticles}
          icon={BookOpen}
        />
        <StatCard
          title="今日AI创作"
          value={data.today.aiDrafts}
          icon={Sparkles}
        />
        <StatCard
          title="今日成功分发"
          value={data.today.successfulDispatches}
          icon={Send}
        />
      </div>

      {/* Pipeline Funnel */}
      <div className="mb-6">
        <PipelineFunnel data={data.pipeline} />
      </div>

      {/* Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Drafts */}
        <Card>
          <CardHeader>
            <CardTitle>最近AI草稿</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentDrafts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                暂无草稿
              </div>
            ) : (
              <div className="space-y-4">
                {data.recentDrafts.map((draft) => (
                  <div key={draft.id} className="flex items-start justify-between pb-4 border-b border-border last:border-0 last:pb-0">
                    <div className="flex-1">
                      <h4 className="font-medium text-sm line-clamp-1">{draft.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(draft.updatedAt), 'yyyy-MM-dd HH:mm')}
                      </p>
                    </div>
                    <Badge
                      variant={
                        draft.status === 'APPROVED' ? 'default' :
                          draft.status === 'REJECTED' ? 'destructive' :
                            'secondary'
                      }
                    >
                      {draft.status === 'APPROVED' ? '已通过' :
                        draft.status === 'REJECTED' ? '已拒绝' :
                          '待审核'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Dispatch Jobs */}
        <Card>
          <CardHeader>
            <CardTitle>最近分发任务</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentJobs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                暂无分发任务
              </div>
            ) : (
              <div className="space-y-4">
                {data.recentJobs.map((job) => (
                  <div key={job.id} className="flex items-start justify-between pb-4 border-b border-border last:border-0 last:pb-0">
                    <div className="flex-1">
                      <h4 className="font-medium text-sm">{job.channel.name}</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(job.createdAt), 'yyyy-MM-dd HH:mm')}
                      </p>
                    </div>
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
                            '待处理'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
