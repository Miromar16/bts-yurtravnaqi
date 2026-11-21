/** Private local DB probe: aggregate queue health, no personal data or secrets. */
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {sqliteUrl} from './sqlite-url.mjs'
const root=resolve(import.meta.dirname,'..')
const require=createRequire(new URL('../apps/api/package.json',import.meta.url))
require('dotenv').config({path:resolve(root,'apps/api/.env'),quiet:true})
const Database=require('better-sqlite3')
let db
try{
 db=new Database(sqliteUrl().slice(5),{readonly:true,fileMustExist:true,timeout:5000})
 const integrity=db.pragma('quick_check').every(row=>row.quick_check==='ok')
 const foreignKeys=db.pragma('foreign_key_check').length===0
 const schema=!!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='AuthSession'").get()
 const queue=db.prepare('SELECT status,count(*) AS total FROM TelegramApplicationNotice GROUP BY status').all()
 const failed=queue.filter(row=>row.status==='failed').reduce((n,row)=>n+row.total,0)
 // Prisma SQLite adapter uses epoch milliseconds in this application.
 const overdue=db.prepare("SELECT count(*) AS total FROM TelegramApplicationNotice WHERE (status='pending' AND nextAttemptAt < ?) OR (status='sending' AND claimedAt < ?)").get(Date.now()-600000,Date.now()-600000).total
 const ok=integrity&&foreignKeys&&schema&&failed===0&&overdue===0
 console.log(JSON.stringify({time:new Date().toISOString(),ok,integrity,foreignKeys,schema,queue,overdue}))
 if(!ok)process.exitCode=1
}catch{
 console.error('Local DB probe failed; inspect schema and private logs. No records changed.')
 process.exitCode=1
}finally{db?.close()}
