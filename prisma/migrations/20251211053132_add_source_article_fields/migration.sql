/*
  Warnings:

  - Added the required column `mpName` to the `source_articles` table without a default value. This is not possible if the table is not empty.
  - Added the required column `publishedAt` to the `source_articles` table without a default value. This is not possible if the table is not empty.
  - Added the required column `url` to the `source_articles` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_source_articles" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "topicId" INTEGER NOT NULL,
    "mpName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "latestReadCount" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNUSED',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "source_articles_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topics" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_source_articles" ("content", "createdAt", "id", "latestReadCount", "status", "title", "topicId", "updatedAt") SELECT "content", "createdAt", "id", "latestReadCount", "status", "title", "topicId", "updatedAt" FROM "source_articles";
DROP TABLE "source_articles";
ALTER TABLE "new_source_articles" RENAME TO "source_articles";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
