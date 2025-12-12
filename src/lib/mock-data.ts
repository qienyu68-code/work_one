import type {
  Topic,
  SourceArticle,
  DraftArticle,
  DispatchJob,
  Channel,
  DashboardStats,
} from '@/types'

// Mock Channels
export const mockChannels: Channel[] = [
  {
    id: 'ch1',
    name: '科技前沿',
    appId: 'wx1234567890abcdef',
    isAuthorized: true,
    avatar: '/avatars/tech.png',
  },
  {
    id: 'ch2',
    name: '创业笔记',
    appId: 'wx234567890abcdef1',
    isAuthorized: true,
    avatar: '/avatars/startup.png',
  },
  {
    id: 'ch3',
    name: '产品思维',
    appId: 'wx34567890abcdef12',
    isAuthorized: false,
    avatar: '/avatars/product.png',
  },
]

// Mock Topics
export const mockTopics: Topic[] = [
  {
    id: 't1',
    mpName: '36氪',
    title: 'AI大模型如何改变内容创作行业',
    readCount: 58000,
    likeCount: 1200,
    status: 'FETCHED',
    createdAt: new Date('2025-12-08T10:00:00'),
  },
  {
    id: 't2',
    mpName: '虎嗅APP',
    title: '2025年短视频营销的10大趋势',
    readCount: 42000,
    likeCount: 890,
    status: 'FETCHED',
    createdAt: new Date('2025-12-08T09:30:00'),
  },
  {
    id: 't3',
    mpName: '钛媒体',
    title: '微信生态下的内容分发新玩法',
    readCount: 35000,
    likeCount: 720,
    status: 'PENDING_FETCH',
    createdAt: new Date('2025-12-08T08:45:00'),
  },
  {
    id: 't4',
    mpName: '人人都是产品经理',
    title: 'B端产品设计的核心方法论',
    readCount: 28000,
    likeCount: 650,
    status: 'FETCHED',
    createdAt: new Date('2025-12-07T16:20:00'),
  },
  {
    id: 't5',
    mpName: 'InfoQ',
    title: '前端框架技术选型指南2025',
    readCount: 52000,
    likeCount: 1100,
    status: 'FETCHED',
    createdAt: new Date('2025-12-07T14:10:00'),
  },
]

// Mock Source Articles
export const mockSourceArticles: SourceArticle[] = [
  {
    id: 'sa1',
    topicId: 't1',
    mpName: '36氪',
    title: 'AI大模型如何改变内容创作行业 - 深度解析',
    content: `# AI大模型对内容创作的深远影响

## 引言
随着GPT-4、Claude等大语言模型的普及，内容创作行业正经历着前所未有的变革。本文将深入探讨这一趋势...

## 1. 内容生产效率的提升
大模型能够在几秒钟内生成高质量的文章、营销文案、产品说明等...

## 2. 创意激发与头脑风暴
AI不仅是执行工具，更是创意伙伴...

## 3. 个性化内容的规模化生产
通过微调和提示工程，AI可以适应不同品牌的风格...`,
    publishDate: new Date('2025-12-08T10:00:00'),
    status: 'USED',
  },
  {
    id: 'sa2',
    topicId: 't1',
    mpName: '机器之心',
    title: 'OpenAI最新模型在内容生成领域的突破',
    content: `# OpenAI的技术创新解析

最新发布的模型在多模态内容生成方面取得了显著进展...

## 核心技术亮点
- 上下文理解能力提升200%
- 多语言支持更加完善
- 创意写作质量接近人类水平

## 应用案例
1. 自动化新闻写作
2. 智能客服对话
3. 营销内容生成...`,
    publishDate: new Date('2025-12-08T11:30:00'),
    status: 'UNUSED',
  },
  {
    id: 'sa3',
    topicId: 't2',
    mpName: '虎嗅APP',
    title: '短视频平台算法推荐机制深度剖析',
    content: `# 短视频推荐算法的秘密

## 抖音推荐算法
基于用户行为数据的多维度分析...

## 快手的流量分发策略
更注重社区生态和内容多样性...

## 视频号的独特定位
依托微信社交关系链...`,
    publishDate: new Date('2025-12-08T09:30:00'),
    status: 'USED',
  },
  {
    id: 'sa4',
    topicId: 't4',
    mpName: '人人都是产品经理',
    title: 'B端SaaS产品的用户体验设计要点',
    content: `# B端产品设计的核心原则

## 理解企业用户的真实需求
B端产品的用户是企业，但使用者是员工...

## 功能复杂度与易用性的平衡
- 避免过度简化
- 提供高级自定义能力
- 分层设计理念...`,
    publishDate: new Date('2025-12-07T16:20:00'),
    status: 'USED',
  },
]

// Mock Draft Articles
export const mockDraftArticles: DraftArticle[] = [
  {
    id: 'd1',
    sourceId: 'sa1',
    title: 'AI赋能内容创作：效率与创意的完美结合',
    content: `# AI赋能内容创作：效率与创意的完美结合

在数字化转型的浪潮中，**AI大模型**正在重新定义内容创作的边界。

## 🚀 内容生产的新范式

传统内容创作往往面临三大痛点：
- ⏰ 时间成本高
- 💰 人力投入大
- 📉 质量难以标准化

而AI的介入，为这些难题提供了全新的解决思路...

## ✨ 从辅助到协作

AI不再是简单的"文字生成器"，而是真正的**创意伙伴**：
1. 提供多角度的内容视角
2. 快速生成初稿框架
3. 优化语言表达和结构...`,
    status: 'APPROVED',
    targetChannelId: 'ch1',
    updatedAt: new Date('2025-12-08T14:20:00'),
  },
  {
    id: 'd2',
    sourceId: 'sa2',
    title: 'OpenAI新模型解析：内容创作者的福音',
    content: `# OpenAI新模型解析：内容创作者的福音

## 技术突破带来的实际价值

OpenAI最新发布的模型在多个维度实现了突破性进展...`,
    status: 'PENDING_REVIEW',
    updatedAt: new Date('2025-12-08T15:00:00'),
  },
  {
    id: 'd3',
    sourceId: 'sa3',
    title: '短视频营销必知：2025年最新趋势分析',
    content: `# 短视频营销必知：2025年最新趋势分析

## 算法逻辑的深度理解

想要在短视频平台获得流量，必须深入理解其推荐机制...

### 抖音的流量池机制
- 初始流量池测试
- 多维度数据指标
- 逐级流量放大...`,
    status: 'APPROVED',
    targetChannelId: 'ch2',
    updatedAt: new Date('2025-12-08T13:45:00'),
  },
  {
    id: 'd4',
    sourceId: 'sa4',
    title: 'B端产品设计实战指南',
    content: `# B端产品设计实战指南

## 企业级产品的特殊性

B端产品设计需要在功能强大和易用性之间找到平衡...`,
    status: 'REJECTED',
    updatedAt: new Date('2025-12-08T12:30:00'),
  },
]

// Mock Dispatch Jobs
export const mockDispatchJobs: DispatchJob[] = [
  {
    id: 'dj1',
    draftId: 'd1',
    channelId: 'ch1',
    status: 'SUCCESS',
    logs: '成功发布到科技前沿公众号 | 发布时间: 2025-12-08 14:30:00',
    createdAt: new Date('2025-12-08T14:30:00'),
  },
  {
    id: 'dj2',
    draftId: 'd3',
    channelId: 'ch2',
    status: 'SUCCESS',
    logs: '成功发布到创业笔记公众号 | 发布时间: 2025-12-08 14:00:00',
    createdAt: new Date('2025-12-08T14:00:00'),
  },
  {
    id: 'dj3',
    draftId: 'd1',
    channelId: 'ch2',
    status: 'FAILURE',
    logs: '错误: 公众号Token已过期，请重新授权 | 时间: 2025-12-08 13:45:00',
    createdAt: new Date('2025-12-08T13:45:00'),
  },
  {
    id: 'dj4',
    draftId: 'd2',
    channelId: 'ch1',
    status: 'PENDING',
    logs: '任务已创建，等待执行...',
    createdAt: new Date('2025-12-08T15:10:00'),
  },
]

// Mock Dashboard Stats
export const mockDashboardStats: DashboardStats = {
  todayImportedTopics: 12,
  todayNewArticles: 8,
  todayAIDrafts: 15,
  todaySuccessfulDispatches: 6,
}

// Helper functions to get related data
export function getTopicById(id: string): Topic | undefined {
  return mockTopics.find(t => t.id === id)
}

export function getSourceArticlesByTopicId(topicId: string): SourceArticle[] {
  return mockSourceArticles.filter(sa => sa.topicId === topicId)
}

export function getDraftsBySourceId(sourceId: string): DraftArticle[] {
  return mockDraftArticles.filter(d => d.sourceId === sourceId)
}

export function getChannelById(id: string): Channel | undefined {
  return mockChannels.find(c => c.id === id)
}

export function getDispatchJobsByDraftId(draftId: string): DispatchJob[] {
  return mockDispatchJobs.filter(dj => dj.draftId === draftId)
}
