// Verify the actual generated Prisma Client and SQLite tables that the Telegram
// application confirmation feature needs. Safe: no reset, writes or secrets.
import { sqliteUrl } from './sqlite-url.mjs'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const apiEnv = resolve(root, 'apps/api/.env')
if (!process.env.DATABASE_URL && existsSync(apiEnv)) {
  for (const line of readFileSync(apiEnv, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*?)\s*$/)
    if (!match) continue
    let value = match[1]
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1)
    if (value) process.env.DATABASE_URL = value
  }
}

const require = createRequire(import.meta.url)
const neededDelegates = ['testFeedback', 'authSession', 'user', 'telegramLoginTicket', 'admissionApplication', 'telegramApplicationNotice', 'adminDirection']
const neededTables = ['TestFeedback', 'AuthSession', 'TelegramLoginTicket', 'AdmissionApplication', 'TelegramApplicationNotice', 'AdminDirection']
let prisma
try {
  const { PrismaClient } = require(resolve(root, 'apps/api/generated/client/index.js'))
  prisma = new PrismaClient({adapter:new PrismaBetterSqlite3({url:sqliteUrl()},{timestampFormat:'unixepoch-ms'})})
  const missing = neededDelegates.filter(name => typeof prisma[name]?.findFirst !== 'function')
  if (missing.length) {
    throw new Error('Generated Prisma Client is missing: ' + missing.join(', '))
  }
  const tables = await prisma.$queryRawUnsafe("SELECT name FROM sqlite_master WHERE type='table'")
  const found = new Set(tables.map(table => table.name))
  const missingTables = neededTables.filter(name => !found.has(name))
  if (missingTables.length) {
    throw new Error('SQLite database is missing tables: ' + missingTables.join(', '))
  }
  console.log('[ OK ] Prisma Client and SQLite contain Telegram login, admission, notification and admin direction models.')
} catch (err) {
  console.error('[FIX ] Prisma Telegram/applications mismatch.')
  console.error(err instanceof Error ? err.message : String(err))
  console.error('Stop all BST services; then from the project root run: npm run db:sync -w @bst/api')
  console.error('Do NOT delete apps/api/prisma/dev.db and do NOT use prisma migrate reset.')
  process.exitCode = 1
} finally {
  if (prisma) await prisma.$disconnect()
}
