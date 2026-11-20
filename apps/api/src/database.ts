import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '../generated/client/index.js'
import { sqliteUrl } from '../../../scripts/sqlite-url.mjs'

export function createPrismaClient(url?: string) {
  const adapter = new PrismaBetterSqlite3({ url: sqliteUrl(url) }, { timestampFormat: 'unixepoch-ms' })
  return new PrismaClient({ adapter })
}
