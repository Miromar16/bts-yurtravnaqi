import { existsSync, readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs'
import { resolve, relative, dirname, join, extname } from 'node:path'

const root = process.cwd()
const apply = process.argv.includes('--apply')
const name = 'BST YURT RAVNAQI'
const skip = new Set(['node_modules','.git','.wrangler','dist','build','generated','coverage','__pycache__','.venv','venv','assets','backups','.cache'])
const allowed = new Set(['.vue','.ts','.tsx','.js','.mjs','.cjs','.html','.json','.svg','.py','.css','.md','.txt'])
const paths = new Set()
if (!existsSync(join(root,'apps/web/src')) || !existsSync(join(root,'cloudflare/telegram-menu.ts'))) {
  throw new Error('Run from the bst-navigator project root.')
}
function collect(p) {
  if (!existsSync(p)) return
  const st = lstatSync(p)
  if (st.isSymbolicLink()) return
  if (st.isDirectory()) {
    if (skip.has(p.split(/[\\/]/).at(-1))) return
    for (const e of readdirSync(p)) if (!e.startsWith('.') && !skip.has(e)) collect(join(p,e))
  } else if (st.isFile() && allowed.has(extname(p).toLowerCase()) && !['package-lock.json','package.json'].includes(p.split(/[\\/]/).at(-1))) paths.add(p)
}
for (const p of ['apps/web/src','apps/web/public','apps/web/index.html','apps/api/src','cloudflare/api.ts','cloudflare/telegram-menu.ts','cloudflare/worker.ts','telegram-python-bot/bot.py','telegram-python-bot/bot_helpers.py','telegram-python-bot/tests','scripts','tests','design-preview.html','BST-Navigator-3D-PREVIEW.html','README.md']) collect(join(root,p))
const admin = resolve(root,'../bst-navigator-admin')
const hasAdmin = existsSync(join(admin,'src')) && existsSync(join(admin,'package.json'))
if (hasAdmin) for (const p of ['src','index.html','worker.ts','scripts','README.md']) collect(join(admin,p))
function rebrand(s) {
  return s
    // Preserve colored wordmark markup and the separate boxed BST label.
    .replace(/(\bBST[ \t]*(?:<\/(?:span|strong|b|em)>[ \t\r\n]*)?<(?:(?:span|em|b|strong))\b[^>]*>[ \t]*)NAVIGATOR\b/gi, '$1YURT RAVNAQI')
    .replace(/\bBST[ \t]*\/[ \t]*EDUCATION[ \t]+NAVIGATOR\b/gi,name)
    // Never alter the hyphenated service, package, DB or repository identifiers.
    .replace(/\bBST[ \t]+(?:Navigator|Навигатор)\b/gi,name)
    .replace(/\bБСТ[ \t]+Навигатор\b/giu,name)
}
const changes=[]
for(const path of [...paths].sort()) {
  const before=readFileSync(path,'utf8')
  const after=rebrand(before)
  if(after!==before) changes.push({path,after})
}
console.log(`${apply?'APPLY':'DRY RUN'} — ${name}`)
for(const c of changes) console.log('  '+relative(root,c.path))
if(apply) for(const c of changes) writeFileSync(c.path,c.after,'utf8')
console.log(`${changes.length} file(s) ${apply?'updated':'would be updated'}.`)
console.log(hasAdmin?'Admin source included.':'Admin project not found next to main project; skipped.')
console.log('No DB, migrations, secrets, package names, Worker names or bot usernames changed.')
if(!apply) console.log('To write the changes: node .\\rename-bst-brand.mjs --apply')
