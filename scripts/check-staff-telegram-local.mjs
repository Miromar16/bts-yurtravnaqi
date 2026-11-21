// Behavioral checks against the real TypeScript functions, independent of formatting.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import ts from 'typescript'
import {compactCode} from './source-contract.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const local=read('apps/api/src/routes/telegram.ts'),cloud=read('cloudflare/api.ts')
function extract(source){
 const ast=ts.createSourceFile('input.ts',source,ts.ScriptTarget.ES2022,true)
 let found
 function visit(node){if(ts.isFunctionDeclaration(node)&&node.name?.text==='studentOnly')found=node;ts.forEachChild(node,visit)}
 visit(ast);assert.ok(found,'studentOnly function missing')
 return ts.transpileModule(found.getText(ast),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText
}
const env={NODE_ENV:'development'}
const context=vm.createContext({env,bad:(status,message)=>Object.assign(new Error(message),{status})})
const check=vm.runInContext(extract(local)+';studentOnly',context)
for(const [role,ip] of [['student','192.168.0.7'],['admin','127.0.0.1'],['consultant','::1']])check({role},{ip})
assert.throws(()=>check({role:'admin'},{ip:'192.168.0.7'}),e=>e.status===403)
env.NODE_ENV='production'
assert.throws(()=>check({role:'admin'},{ip:'127.0.0.1'}),e=>e.status===403)
const worker=vm.runInContext(extract(cloud)+';studentOnly',context)
worker({role:'student'})
for(const role of ['admin','consultant'])assert.throws(()=>worker({role}),e=>e.status===403)
assert.ok(compactCode(local).includes(compactCode("role:'student',authVersion:3")))
assert.ok(compactCode(read('apps/api/src/routes/auth.ts')).includes('role:req.identity.role'))
console.log('PASS: local staff test exception is loopback/dev only; Worker denies staff; student cookies remain scoped.')
