// Check the local-only staff Telegram test exception without credentials or DB writes.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'

const api=['app.ts','routes/telegram.ts','routes/auth.ts'].map(p=>readFileSync(new URL('../apps/api/src/'+p,import.meta.url),'utf8')).join('\n')
const cloud=readFileSync(new URL('../cloudflare/api.ts',import.meta.url),'utf8')
const match=api.match(/function studentOnly\(u:\{role:string\},req:R\)\{[\s\S]*?\n\}/)
assert.ok(match,'local studentOnly helper missing')
const code=match[0].replace('function studentOnly(u:{role:string},req:R)','function studentOnly(u,req)')
const env={NODE_ENV:'development'}
const context=vm.createContext({env,process:{env},bad:(status,message)=>Object.assign(new Error(message),{status})})
const check=vm.runInContext(`${code}\nstudentOnly`,context)
const allowed=(role,ip)=>check({role},{ip})
const denied=(role,ip)=>assert.throws(()=>allowed(role,ip),e=>e.status===403)
allowed('student','192.168.0.7')
allowed('admin','127.0.0.1')
allowed('admin','::1')
allowed('consultant','::ffff:127.0.0.1')
denied('admin','192.168.0.7')
denied('consultant','203.0.113.1')
denied('guest','127.0.0.1')
env.NODE_ENV='production'
denied('admin','127.0.0.1')
denied('consultant','::1')
allowed('student','192.168.0.7')
for(const call of ['studentOnly(user,req)','studentOnly(ticket.user,req)']) assert.ok(api.includes(call),`${call} missing`)
assert.match(api,/setAuthCookie\(res,\{id:ticket\.user\.id,role:'student',authVersion:2\}\)/)
assert.match(api,/res\.json\(\{user:user\?\{\.\.\.user,role:req\.identity\.role\}:null\}\)/)
assert.match(api,/function requireAdmin\(req:R\)\{const id=requireLogin\(req\);if\(!\['admin','consultant'\]\.includes\(id\.role\)\)/)
assert.match(cloud,/function studentOnly\(u:\{role:string\}\)\{if\(u\.role!=='student'\)/)
console.log('PASS: local staff Telegram test; no admin JWT escalation; Cloudflare remains strict.')
