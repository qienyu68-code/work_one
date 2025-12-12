import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST() {
    try {
        // SQLite doesn't support CASCADE DELETE by default
        // We need to manually delete in the correct order:
        // 1. Delete draft articles (they reference source articles)
        // 2. Delete source articles (they reference topics)
        // 3. Delete topics

        // Step 1: Delete all draft articles
        const draftsDeleted = await db.draftArticle.deleteMany({})
        console.log(`Deleted ${draftsDeleted.count} draft articles`)

        // Step 2: Delete all source articles
        const articlesDeleted = await db.sourceArticle.deleteMany({})
        console.log(`Deleted ${articlesDeleted.count} source articles`)

        // Step 3: Delete all topics
        const topicsDeleted = await db.topic.deleteMany({})
        console.log(`Deleted ${topicsDeleted.count} topics`)

        return NextResponse.json({
            success: true,
            count: topicsDeleted.count,
            message: `已删除 ${topicsDeleted.count} 条爆款选题记录`,
            details: {
                topics: topicsDeleted.count,
                sourceArticles: articlesDeleted.count,
                drafts: draftsDeleted.count,
            }
        })
    } catch (error) {
        console.error('Error deleting all topics:', error)
        return NextResponse.json(
            { error: `全部删除失败: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        )
    }
}
