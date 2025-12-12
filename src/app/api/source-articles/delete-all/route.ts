import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST() {
    try {
        // SQLite doesn't support CASCADE DELETE by default
        // We need to manually delete in the correct order:
        // 1. Delete draft articles (they reference source articles)
        // 2. Delete source articles

        // Step 1: Delete all draft articles
        const draftsDeleted = await db.draftArticle.deleteMany({})
        console.log(`Deleted ${draftsDeleted.count} draft articles`)

        // Step 2: Delete all source articles
        const articlesDeleted = await db.sourceArticle.deleteMany({})
        console.log(`Deleted ${articlesDeleted.count} source articles`)

        return NextResponse.json({
            success: true,
            count: articlesDeleted.count,
            message: `已删除 ${articlesDeleted.count} 条素材记录`,
            details: {
                sourceArticles: articlesDeleted.count,
                drafts: draftsDeleted.count,
            }
        })
    } catch (error) {
        console.error('Error deleting all source articles:', error)
        return NextResponse.json(
            { error: `全部删除失败: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        )
    }
}
