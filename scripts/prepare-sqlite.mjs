// Run before "prisma migrate deploy". Some older BST installs used db push,
// leaving the phone/Telegram tables in SQLite without migration history.
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { closeSync, copyFileSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { sqliteUrl } from './sqlite-url.mjs'

const root = resolve(import.meta.dirname, '..')
const api = join(root, 'apps', 'api')
const require = createRequire(join(api, 'package.json'))
require('dotenv').config({path:join(api, '.env'), quiet:true})
const Database = require('better-sqlite3')
const file = sqliteUrl().slice(5)
const migrations = [
  '20261106122329_init',
  '20261120170000_phone_telegram_admissions',
  '20261121090000_auth_sessions',
  '20261204000000_test_feedback',
]
const sql = name => readFileSync(join(api, 'prisma', 'migrations', name, 'migration.sql'), 'utf8')
const tables = db => new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").pluck().all())
const columns = db => db.pragma('table_info("User")')
const quote = name => '"' + name.replaceAll('"', '""') + '"'
function verify(db) {
  if (db.pragma('quick_check', {simple:true}) !== 'ok' || db.pragma('foreign_key_check').length)
    throw Error('SQLite integrity or foreign key check failed')
}
function prisma(path, args) {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], {
    cwd:api, env:{...process.env, DATABASE_URL:'file:'+path.replaceAll('\\','/')},
    encoding:'utf8', windowsHide:true,
  })
  if (result.error || result.status !== 0)
    throw Error(args[1] === 'diff' ? 'Schema does not match the current BST project.' : 'Prisma could not reconcile migration history for '+args.at(-1))
}

function history(db, names) {
  const rows = names.has('_prisma_migrations')
    ? db.prepare('SELECT migration_name AS name, finished_at AS done FROM _prisma_migrations WHERE rolled_back_at IS NULL').all()
    : []
  const applied = new Set(rows.filter(row=>row.done!=null).map(row=>row.name))
  const failed = rows.filter(row=>row.done==null)
  const needsRepair = !applied.has(migrations[0]) || failed.length ||
    (!applied.has(migrations[1]) && (columns(db).some(c=>['phone','phoneVerifiedAt','telegramId'].includes(c.name)) ||
      ['TelegramOtpChallenge','TelegramLoginTicket','AdmissionApplication','TelegramApplicationNotice','AdminDirection'].some(name=>names.has(name)))) ||
    (!applied.has(migrations[2]) && names.has('AuthSession')) ||
    (!applied.has(migrations[3]) && names.has('TestFeedback'))
  if (needsRepair && rows.some(row=>!migrations.includes(row.name)))
    throw Error('Unexpected migration history. Check the project version and DATABASE_URL.')
  return {applied, needsRepair}
}

// Only use definitions from this project's migration files. Do not execute
// SQL copied from a user database or replace existing application tables.
function planRepair(db, names) {
  const model = new Database(':memory:')
  try {
    model.exec(sql(migrations[0]))
    for (const name of tables(model)) {
      if (!names.has(name)) throw Error('Missing original BST table: '+name)
    }
    for (const migration of migrations.slice(1)) model.exec(sql(migration))
    const plan = []
    const user = columns(db)
    const target = columns(model)
    const missing = target.filter(c=>!user.some(u=>u.name===c.name))
    if (missing.some(c=>!['phone','phoneVerifiedAt','telegramId'].includes(c.name)))
      throw Error('Unknown User schema.')
    if (user.some(c=>['email','passwordHash'].includes(c.name) && c.notnull)) {
      // A partial update may still have the original required email/password.
      // Only rebuild this known legacy shape, copying every existing field.
      const unexpected = db.prepare(`SELECT 1 FROM sqlite_master WHERE tbl_name='User'
        AND (type='trigger' OR (type='index' AND sql IS NOT NULL AND name NOT IN
        ('User_email_key','User_phone_key','User_telegramId_key')))`).get()
      if (unexpected || names.has('new_User') || db.pragma('table_xinfo("User")').length!==user.length ||
          user.some(c=>!target.some(t=>t.name===c.name && t.type===c.type)))
        throw Error('Custom User schema. Automatic repair stopped.')
      const fields = user.map(c=>quote(c.name)).join(',')
      const definition = model.prepare("SELECT sql FROM sqlite_master WHERE name='User'").pluck().get()
      plan.push(definition.replace('CREATE TABLE "User"', 'CREATE TABLE "new_User"'),
        'INSERT INTO "new_User" ('+fields+') SELECT '+fields+' FROM "User"',
        'DROP TABLE "User"', 'ALTER TABLE "new_User" RENAME TO "User"')
    } else {
      for (const c of missing) plan.push('ALTER TABLE "User" ADD COLUMN '+quote(c.name)+' '+c.type)
    }
    const definitions = model.prepare(`SELECT type,name,sql FROM sqlite_master
      WHERE type IN ('table','index') AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%'
      ORDER BY type DESC, rowid`).all()
    for (const item of definitions) {
      if (item.type==='table' && !names.has(item.name)) plan.push(item.sql)
      if (item.type==='index') plan.push(item.sql.replace(/^CREATE (UNIQUE )?INDEX /,'CREATE $1INDEX IF NOT EXISTS '))
    }
    return plan
  } finally { model.close() }
}

function applyPlan(path, plan, version) {
  const db = new Database(path, {fileMustExist:true})
  try {
    // SQLite only allows the FK setting to change outside a transaction.
    // Verify all relationships inside the transaction before committing.
    db.pragma('foreign_keys=OFF')
    db.transaction(()=>{
      if (db.pragma('schema_version',{simple:true})!==version) throw Error('Database schema changed during repair.')
      const count = db.prepare('SELECT COUNT(*) FROM User').pluck().get()
      for (const statement of plan) db.exec(statement)
      if (db.prepare('SELECT COUNT(*) FROM User').pluck().get()!==count) throw Error('User count changed.')
      verify(db)
    }).immediate()
  } finally { db.close() }
}

async function prepare() {
  mkdirSync(dirname(file), {recursive:true})
  try { closeSync(openSync(file,'wx',0o600)); return }
  catch (error) { if (error.code!=='EEXIST') throw error }

  const db = new Database(file,{readonly:true,fileMustExist:true})
  let folder, plan, applied, version
  try {
    const names = tables(db)
    if (!names.size || (names.size===1 && names.has('_prisma_migrations'))) return
    if (!names.has('User')) throw Error('Not a recognized BST database.')
    const state = history(db,names)
    if (!state.needsRepair && migrations.every(name=>state.applied.has(name))) return
    const backups = join(root,'.backups','sqlite')
    mkdirSync(backups,{recursive:true,mode:0o700})
    folder = mkdtempSync(join(backups,'before-upgrade-'))
    const backup = join(folder,'dev.db')
    await db.backup(backup)
    console.log('[BST] SQLite backup:',backup)
    const copy = new Database(backup,{readonly:true,fileMustExist:true})
    try { verify(copy) } finally { copy.close() }
    if (!state.needsRepair) return
    applied = state.applied
    version = db.pragma('schema_version',{simple:true})
    plan = planRepair(db,names)
  } finally { db.close() }

  // Rehearse the entire repair on a private copy before touching the source.
  const trial = mkdtempSync(join(folder,'trial-'))
  const schema = join(api,'prisma','schema.prisma')
  const check = path => prisma(path,['migrate','diff','--from-config-datasource','--to-schema',schema,'--exit-code'])
  try {
    const path = join(trial,'test.db')
    copyFileSync(join(folder,'dev.db'),path)
    const copy = new Database(path,{readonly:true})
    const copyVersion = copy.pragma('schema_version',{simple:true})
    copy.close()
    applyPlan(path,plan,copyVersion)
    check(path)
  } finally { rmSync(trial,{recursive:true,force:true}) }
  applyPlan(file,plan,version)
  check(file)
  // Prisma itself closes any failed attempt and records the verified migration.
  for (const name of migrations) {
    if (!applied.has(name)) prisma(file,['migrate','resolve','--applied',name])
  }
  console.log('[BST] Existing SQLite data preserved. Schema and migration history reconciled.')
}
try { await prepare() }
catch (error) {
  console.error('[BST] SQLite preparation stopped:',error.message)
  console.error('Keep dev.db and the backup. Do not run migrate reset.')
  process.exitCode=1
}
