'use client'

import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { mockChannels } from '@/lib/mock-data'
import { Plus, RefreshCw, Radio, CheckCircle2, XCircle } from 'lucide-react'

export default function ChannelsPage() {
  return (
    <MainLayout title="Channels" description="公众号账号管理">
      {/* Action Bar */}
      <div className="flex items-center justify-between mb-6">
        <div className="text-sm text-muted-foreground">
          共 {mockChannels.length} 个渠道，{mockChannels.filter(c => c.isAuthorized).length} 个已授权
        </div>
        <Button onClick={() => alert('添加新账号')}>
          <Plus className="w-4 h-4" />
          新增账号
        </Button>
      </div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockChannels.map((channel) => (
          <Card key={channel.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Radio className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{channel.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1 font-mono">
                      {channel.appId}
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">授权状态</span>
                  {channel.isAuthorized ? (
                    <Badge variant="success" className="flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      已授权
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <XCircle className="w-3 h-3" />
                      未授权
                    </Badge>
                  )}
                </div>

                <div className="pt-4 border-t border-border flex gap-2">
                  {channel.isAuthorized ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => alert(`重新授权 ${channel.name}`)}
                    >
                      <RefreshCw className="w-4 h-4" />
                      重新授权
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => alert(`授权 ${channel.name}`)}
                    >
                      立即授权
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => alert(`查看 ${channel.name} 详情`)}
                  >
                    详情
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Add Channel Card */}
      <Card className="mt-6 border-dashed hover:border-primary hover:bg-muted/30 transition-colors cursor-pointer">
        <CardContent className="flex flex-col items-center justify-center py-12" onClick={() => alert('添加新账号')}>
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Plus className="w-8 h-8 text-primary" />
          </div>
          <h3 className="font-semibold mb-2">添加新公众号</h3>
          <p className="text-sm text-muted-foreground">点击此处添加新的公众号渠道</p>
        </CardContent>
      </Card>
    </MainLayout>
  )
}
