// BST Navigator: reconcile the partially migrated Prisma 7 branch.
// Preview by default. No database reads/writes, no migrations, no npm commands.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const version='7.10.1';
const root=process.cwd();
const file=p=>resolve(root,p);
const read=p=>readFileSync(file(p),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const updates=new Map();
function patch(p,fn){ const before=read(p); assert(!/^<<<<<<< |^>>>>>>> /m.test(before),'Unresolved merge: '+p); const after=fn(before); if(before!==after)updates.set(p,after); }
function json(p,fn){patch(p,s=>{const value=JSON.parse(s);const old=JSON.stringify(value);fn(value);return old===JSON.stringify(value)?s:JSON.stringify(value,null,2)+'\n';});}
const rootPkg=JSON.parse(read('package.json'));
const apiPkg=JSON.parse(read('apps/api/package.json'));
assert.equal(rootPkg.name,'bst-navigator');assert.equal(apiPkg.name,'@bst/api');
assert(existsSync(file('cloudflare/prisma.config.ts')),'Missing existing Cloudflare Prisma config; review manually.');
const localConfig=['apps/api/prisma.config.ts','apps/api/prisma.config.mts','apps/api/prisma.config.js','apps/api/prisma.config.mjs'].find(p=>existsSync(file(p)));
const db=read('apps/api/src/database.ts');
assert(/\bcreatePrismaClient\b/.test(db)&&/@prisma\/adapter-better-sqlite3/.test(db)&&/\bnew\s+PrismaClient\s*\(/.test(db),'Existing SQLite factory not recognized; inspect apps/api/src/database.ts.');
const seed=read('apps/api/prisma/seed.ts');
assert(/\bcreatePrismaClient\s*\(\s*\)/.test(seed)&&/from\s*['"]\.\.\/src\/database(?:\.ts|\.js)?['"]/.test(seed),'Existing seed not recognized; stop.');
const verify=read('scripts/verify-prisma-client.mjs');
assert(/PrismaBetterSqlite3/.test(verify)&&/generated\/client\/index\.js/.test(verify),'Existing verification client path not recognized.');
// Preserve the generated index.js contract used by the local factory and verifier.
function schema(p,worker){patch(p,s=>{
  const g=/generator\s+client\s*\{[^}]*\}/g,d=/datasource\s+db\s*\{[^}]*\}/g;
  assert.equal([...s.matchAll(g)].length,1,'Unexpected generator: '+p);assert.equal([...s.matchAll(d)].length,1,'Unexpected datasource: '+p);
  const generator=s.match(g)[0],datasource=s.match(d)[0];
  assert(/provider\s*=\s*"sqlite"/.test(datasource),'Not SQLite: '+p);
  assert(/output\s*=\s*"\.\.\/generated\/client"/.test(generator),'Unexpected generated client output: '+p);
  if(worker){
    assert(/provider\s*=\s*"prisma-client"/.test(generator),'Unexpected Worker generator.');
    assert(/runtime\s*=\s*"(?:workerd|cloudflare)"/.test(generator),'Unexpected Worker runtime.');
  }else{
    assert(/provider\s*=\s*"prisma-client-js"/.test(generator),'Local index.js contract needs review: generator is not prisma-client-js.');
  }
  const url=/^[ \t]*(?:url|directUrl|shadowDatabaseUrl)[ \t]*=.*(?:\n|$)/gm;
  if([...datasource.matchAll(url)].length&&!worker){
    assert(localConfig&&/\bdatasource\s*:\s*\{/.test(read(localConfig)),'Local URL must first be migrated into the existing Prisma config.');
  }
  // Do not change existing generator options, model fields, indexes or relations.
  const next=datasource.replace(url,'');
  assert(!/\b(?:url|directUrl|shadowDatabaseUrl)\s*=/.test(next),'Unsupported datasource URL syntax: '+p);
  return s.replace(d,next);
});}
schema('cloudflare/prisma/schema.prisma',true);
schema('apps/api/prisma/schema.prisma',false);
const cf=read('cloudflare/api.ts');
assert(/@prisma\/adapter-d1/.test(cf)&&/new\s+PrismaD1\s*\(/.test(cf),'Cloudflare D1 adapter not recognized.');
patch('apps/api/src/index.ts',s=>{
  if(/\bcreatePrismaClient\s*\(\s*\)/.test(s)&&/from\s*['"]\.\/database(?:\.ts|\.js)?['"]/.test(s))return s;
  const imp=/^import\s*\{\s*PrismaClient\s*(,\s*Prisma\s*)?\}\s*from\s*['"]@prisma\/client['"];?[ \t]*$/m;
  assert(imp.test(s)&&/new\s+PrismaClient\s*\(\s*\)/.test(s),'Local index.ts constructor not recognized; stop and review.');
  let out=s.replace(imp,(_,ns)=>(ns?"import { Prisma } from '../generated/client/index.js'\n":'')+"import { createPrismaClient } from './database'").replace(/new\s+PrismaClient\s*\(\s*\)/g,'createPrismaClient()');
  assert(!/\bPrismaClient\b/.test(out),'Remaining direct PrismaClient reference in local API; stop and review.');
  return out;
});
function pin(a,name,defaultSection){const sections=['dependencies','devDependencies','optionalDependencies'];const existing=sections.filter(k=>a[k]&&Object.hasOwn(a[k],name));const section=existing[0]||defaultSection;for(const k of existing)if(k!==section)delete a[k][name];(a[section]??={})[name]=version;}
json('package.json',a=>{pin(a,'prisma','devDependencies');pin(a,'@prisma/client','dependencies');pin(a,'@prisma/adapter-d1','dependencies');if(a.overrides)for(const name of ['prisma','@prisma/client','@prisma/adapter-d1','@prisma/adapter-better-sqlite3'])if(typeof a.overrides[name]==='string')a.overrides[name]=version;});
json('apps/api/package.json',a=>{pin(a,'prisma','devDependencies');pin(a,'@prisma/client','dependencies');pin(a,'@prisma/adapter-better-sqlite3','dependencies');});
assert(/prisma generate --config cloudflare\/prisma\.config\.ts/.test(rootPkg.scripts?.['cf:prisma']||''),'Unexpected cf:prisma script; preserve and inspect manually.');
const apply=process.argv.includes('--apply');
console.log(`${apply?'Apply':'Preview'} Prisma ${version} (existing local factory + D1):`);
for(const p of updates.keys())console.log('  '+p);
if(!updates.size)console.log('  No changes necessary.');
if(apply){for(const [p,s] of updates)writeFileSync(file(p),s,'utf8');console.log('OK. Existing seed, SQLite factory, verification script, models and database files preserved.');}
else console.log('No files written. Run with --apply to apply.');
