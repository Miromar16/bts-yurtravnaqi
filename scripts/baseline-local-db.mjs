// Only record migration history when the existing local schema already matches.
// No reset, seed, ALTER or user-data writes are performed.
import { DatabaseSync, backup } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { sqliteUrl } from './sqlite-url.mjs'

const root = resolve(import.meta.dirname, '..')
const require = createRequire(new URL('../apps/api/package.json', import.meta.url))
require('dotenv').config({ path: resolve(root, 'apps/api/.env'), quiet: true })
const url = sqliteUrl()
const path = url.slice(5)
const migrationRoot = resolve(root, 'apps/api/prisma/migrations')
const folders = readdirSync(migrationRoot).filter(name => /^\d/.test(name)).sort()
const hash = text => createHash('sha256').update(text).digest('hex')
function snapshot() {
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name != '_prisma_migrations' ORDER BY name").all()
    return tables.map(({ name }) => {
      const rows = db.prepare('SELECT * FROM "' + name.replaceAll('"', '""') + '" ORDER BY rowid').all()
      return { table: name, count: rows.length, digest: hash(JSON.stringify(rows, (_key, value) => typeof value === 'bigint' ? value.toString() : value)) }
    })
  } finally { db.close() }
}
function prisma(args) {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], {
    cwd: resolve(root, 'apps/api'), env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8',
  })
  if (result.error || result.status !== 0) throw new Error('Prisma verification failed; no further baseline changes made. Command: ' + args.slice(0, 2).join(' '))
}
try {
  const before = snapshot()
  prisma(['migrate', 'diff', '--from-config-datasource', '--to-schema', resolve(root, 'apps/api/prisma/schema.prisma'), '--exit-code'])
  const db = new DatabaseSync(path, { readOnly: true })
  let applied
  try {
    applied = db.prepare("SELECT name FROM sqlite_master WHERE name='_prisma_migrations'").get()
      ? db.prepare('SELECT migration_name, checksum, finished_at, rolled_back_at FROM _prisma_migrations').all() : []
    for (const row of applied) {
      if (!folders.includes(row.migration_name) || !row.finished_at || row.rolled_back_at || row.checksum !== hash(readFileSync(resolve(migrationRoot, row.migration_name, 'migration.sql')))) {
        throw new Error('Unexpected migration history; manual review required')
      }
    }
    if (process.argv.includes('--apply')) {
      const destination = path + '.before-baseline-' + new Date().toISOString().replaceAll(/[:.]/g, '-') + '.bak'
      await backup(db, destination)
      console.log('SQLite backup created before baseline.')
    }
  } finally { db.close() }
  const missing = folders.filter(name => !applied.some(row => row.migration_name === name))
  if (!process.argv.includes('--apply')) {
    console.log('Schema matches; migrations to baseline: ' + missing.join(', '))
  } else {
    for (const name of missing) prisma(['migrate', 'resolve', '--applied', name])
    if (JSON.stringify(snapshot()) !== JSON.stringify(before)) throw new Error('User-data verification failed; restore must be reviewed from the backup')
    prisma(['migrate', 'status'])
    console.log('PASS: migration baseline recorded; all user-table contents unchanged.')
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
