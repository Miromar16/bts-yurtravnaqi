/** Online SQLite snapshot; verifies a restored copy without changing the source. */
import {createRequire} from 'node:module'
import {mkdir,mkdtemp,copyFile,rm,writeFile} from 'node:fs/promises'
import {resolve,dirname,join} from 'node:path'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {sqliteUrl} from './sqlite-url.mjs'
const root=resolve(import.meta.dirname,'..')
const require=createRequire(new URL('../apps/api/package.json',import.meta.url))
require('dotenv').config({path:resolve(root,'apps/api/.env'),quiet:true})
const Database=require('better-sqlite3')
const source=sqliteUrl().slice(5)
const folder=resolve(root,'.backups/sqlite')
await mkdir(folder,{recursive:true})
const destination=join(folder,`bst-${new Date().toISOString().replace(/[:.]/g,'-')}.db`)
let db
let verificationDir
try{
 db=new Database(source,{readonly:true,fileMustExist:true})
 await db.backup(destination)
 db.close();db=undefined
 verificationDir=await mkdtemp(join(folder,'.restore-check-'))
 const restored=join(verificationDir,'restored.db')
 await copyFile(destination,restored)
 db=new Database(restored,{readonly:true,fileMustExist:true})
 const integrity=db.pragma('integrity_check')
 if(integrity.some(row=>row.integrity_check!=='ok'))throw new Error('Backup integrity check failed')
 if(db.pragma('foreign_key_check').length)throw new Error('Backup has foreign-key violations; inspect before migration')
 const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()
 const counts=Object.fromEntries(tables.map(({name})=>[name,db.prepare(`SELECT count(*) AS n FROM "${name.replaceAll('"','""')}"`).get().n]))
 db.close();db=undefined
 const manifest={createdAt:new Date().toISOString(),file:destination.split(/[\\/]/).at(-1),sha256:createHash('sha256').update(readFileSync(destination)).digest('hex'),integrity:'ok',foreignKeys:'ok',restoredCopyVerified:true,counts}
 await writeFile(destination+'.json',JSON.stringify(manifest,null,2)+'\n',{flag:'wx'})
 console.log(`Backup verified: ${destination}`)
 console.log('Restored copy: integrity OK; foreign keys OK. No source records changed.')
}catch{
 console.error('Backup verification failed. Source was not modified; inspect private backup files locally.')
 process.exitCode=1
}finally{
 db?.close()
 if(verificationDir&&dirname(verificationDir)===folder)await rm(verificationDir,{recursive:true,force:true})
}
