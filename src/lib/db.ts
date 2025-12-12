// Prisma Client instance for database operations
// Uses singleton pattern to prevent multiple instances in development

import { PrismaClient } from '@prisma/client'

// Extend global type to include prisma
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Create Prisma Client instance with proper singleton pattern
export const db = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

// Store instance in global during development to prevent hot reload issues
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
