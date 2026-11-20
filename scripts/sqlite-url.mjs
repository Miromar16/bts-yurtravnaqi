import { isAbsolute, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Preserve Prisma 6's schema-relative DATABASE_URL without rewriting .env.
export function sqliteUrl(value = process.env.DATABASE_URL) {
  if (!value?.startsWith('file:')) throw new Error('DATABASE_URL must point to a local SQLite file')
  const path = value.startsWith('file://') ? fileURLToPath(value) : value.slice(5)
  if (path.includes('?') || path.includes('#')) throw new Error('SQLite URL parameters are not supported')
  const absolute = isAbsolute(path) ? path : resolve(fileURLToPath(new URL('../apps/api/prisma/', import.meta.url)), path)
  return 'file:' + absolute.replaceAll('\\', '/')
}
