'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  Sparkles,
  Send,
  Radio,
  Settings
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', label: '系统看板', icon: LayoutDashboard },
  { href: '/topics', label: '爆款选题', icon: FileText },
  { href: '/source-articles', label: '素材管理', icon: BookOpen },
  { href: '/ai-drafts', label: 'AI 创作', icon: Sparkles },
  { href: '/api-logs', label: 'API日志', icon: FileText }, // Added API logs menu item
  { href: '/distribution', label: '内容分发', icon: Send },
  { href: '/channels', label: '账号管理', icon: Radio },
  { href: '/settings', label: '基础配置', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">Content Pipeline</h1>
        <p className="text-sm text-muted-foreground mt-1">内容管理系统</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground">
          © 2025 Content Pipeline
        </div>
      </div>
    </aside>
  )
}
