'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  Sparkles,
  Send,
  Radio,
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', label: '系统看板', icon: LayoutDashboard },
  { href: '/topics', label: '爆款选题', icon: FileText },
  { href: '/source-articles', label: '素材管理', icon: BookOpen },
  { href: '/ai-drafts', label: 'AI 创作', icon: Sparkles },
  { href: '/api-logs', label: 'API日志', icon: FileText },
  { href: '/distribution', label: '内容分发', icon: Send },
  { href: '/channels', label: '账号管理', icon: Radio },
  { href: '/settings', label: '基础配置', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  // Load collapsed state from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('sidebar-collapsed')
    if (saved !== null) {
      setCollapsed(saved === 'true')
    }
  }, [])

  // Save collapsed state to localStorage
  const toggleCollapsed = () => {
    const newState = !collapsed
    setCollapsed(newState)
    localStorage.setItem('sidebar-collapsed', String(newState))
  }

  return (
    <aside
      className={cn(
        'bg-card border-r border-border flex flex-col transition-all duration-300',
        collapsed ? 'w-16' : 'w-56'
      )}
    >
      {/* Header */}
      <div className={cn(
        'border-b border-border flex items-center justify-between',
        collapsed ? 'p-3' : 'p-4'
      )}>
        {!collapsed && (
          <div>
            <h1 className="text-lg font-bold text-foreground">Content Pipeline</h1>
            <p className="text-xs text-muted-foreground mt-0.5">内容管理系统</p>
          </div>
        )}
        <button
          onClick={toggleCollapsed}
          className={cn(
            'p-1.5 rounded-md hover:bg-accent transition-colors',
            collapsed && 'mx-auto'
          )}
          title={collapsed ? '展开侧边栏' : '收起侧边栏'}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className={cn('flex-1 space-y-1', collapsed ? 'p-2' : 'p-3')}>
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center rounded-lg text-sm font-medium transition-colors',
                collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="p-3 border-t border-border">
          <div className="text-xs text-muted-foreground">
            © 2025 Content Pipeline
          </div>
        </div>
      )}
    </aside>
  )
}
