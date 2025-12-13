-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_channels" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "appSecret" TEXT NOT NULL,
    "fanCommentEnabled" INTEGER NOT NULL DEFAULT 0,
    "commentEnabled" INTEGER NOT NULL DEFAULT 1,
    "declareOriginal" TEXT NOT NULL DEFAULT '0',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_channels" ("appId", "appSecret", "createdAt", "id", "name", "updatedAt") SELECT "appId", "appSecret", "createdAt", "id", "name", "updatedAt" FROM "channels";
DROP TABLE "channels";
ALTER TABLE "new_channels" RENAME TO "channels";
CREATE UNIQUE INDEX "channels_appId_key" ON "channels"("appId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
