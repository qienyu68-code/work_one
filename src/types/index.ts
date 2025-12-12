// Database Schema Types (based on Prisma schema)

export type TopicStatus = 'PENDING_FETCH' | 'FETCHED'
export type SourceArticleStatus = 'UNUSED' | 'USED'
export type DraftArticleStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'
export type DispatchJobStatus = 'PENDING' | 'SUCCESS' | 'FAILURE' | 'PARTIAL_SUCCESS'

export interface Topic {
  id: string
  mpName: string  // 公众号名称
  title: string
  readCount: number
  likeCount: number
  status: TopicStatus
  createdAt: Date
  sourceArticles?: SourceArticle[]  // 关联的素材文章
}

export interface SourceArticle {
  id: string
  topicId: string  // 关联 Topic
  mpName: string
  title: string
  content: string  // 长文本
  publishDate: Date
  status: SourceArticleStatus
  topic?: Topic
  drafts?: DraftArticle[]
}

export interface DraftArticle {
  id: string
  sourceId: string  // 关联 SourceArticle
  title: string
  content: string  // Markdown 格式
  status: DraftArticleStatus
  targetChannelId?: string
  updatedAt: Date
  sourceArticle?: SourceArticle
}

export interface DispatchJob {
  id: string
  draftId: string
  channelId: string
  status: DispatchJobStatus
  logs?: string
  createdAt: Date
  draft?: DraftArticle
  channel?: Channel
}

export interface Channel {
  id: string
  name: string
  appId: string
  isAuthorized: boolean
  avatar?: string
}

// Dashboard Stats
export interface DashboardStats {
  todayImportedTopics: number
  todayNewArticles: number
  todayAIDrafts: number
  todaySuccessfulDispatches: number
}
