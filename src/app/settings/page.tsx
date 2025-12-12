'use client'

import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Settings as SettingsIcon, Bell, Shield, Database } from 'lucide-react'

export default function SettingsPage() {
  return (
    <MainLayout title="Settings" description="系统设置">
      <div className="space-y-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <SettingsIcon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle>基础设置</CardTitle>
                <CardDescription>配置系统的基本信息</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">系统名称</label>
              <Input defaultValue="Content Pipeline" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">管理员邮箱</label>
              <Input type="email" defaultValue="admin@example.com" />
            </div>
            <Button>保存设置</Button>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Bell className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <CardTitle>通知设置</CardTitle>
                <CardDescription>管理系统通知偏好</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">任务完成通知</div>
                <div className="text-sm text-muted-foreground">当分发任务完成时接收通知</div>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">错误警报</div>
                <div className="text-sm text-muted-foreground">当系统发生错误时接收警报</div>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5" />
            </div>
            <Button>保存设置</Button>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <CardTitle>安全设置</CardTitle>
                <CardDescription>管理账户安全选项</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline">修改密码</Button>
            <Button variant="outline">双因素认证</Button>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center">
                <Database className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <CardTitle>数据管理</CardTitle>
                <CardDescription>管理系统数据</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button variant="outline">导出数据</Button>
              <Button variant="outline">清理缓存</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
