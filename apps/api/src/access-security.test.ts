import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {generateKeyPairSync,createPublicKey,createVerify} from 'node:crypto'
import vm from 'node:vm'
import ts from 'typescript'
import jwt from 'jsonwebtoken'

// Execute the actual Access verifier with synthetic RSA keys and an offline JWKS.
// This does not contact Cloudflare or require an account.
const source=readFileSync(resolve('../../cloudflare/api.ts'),'utf8')
const ast=ts.createSourceFile('api.ts',source,ts.ScriptTarget.ES2023,true)
function functionSource(name:string){
 let found:ts.FunctionDeclaration|undefined
 function visit(node:ts.Node){if(ts.isFunctionDeclaration(node)&&node.name?.text===name)found=node;ts.forEachChild(node,visit)}
 visit(ast)
 if(!found)throw Error('Verifier function missing: '+name)
 return ts.transpileModule(found.getText(ast),{compilerOptions:{target:ts.ScriptTarget.ES2023,module:ts.ModuleKind.ESNext}}).outputText
}
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const jwk={...publicKey.export({format:'jwk'}),kid:'audit-key',kty:'RSA'}
function verifier(){
 const context=vm.createContext({Buffer,createPublicKey,createVerify,verify:jwt.verify,AbortSignal,accessKeys:null,
  workerEnv:{CF_ACCESS_TEAM_DOMAIN:'audit.cloudflareaccess.com',CF_ACCESS_AUD:'audit-app',CF_ADMIN_EMAILS:'admin@example.test'},
  bad:(status:number,message:string)=>Object.assign(new Error(message),{status}),
  fetch:async(url:string)=>{expect(url).toBe('https://audit.cloudflareaccess.com/cdn-cgi/access/certs');return {ok:true,json:async()=>({keys:[jwk]})}},
 })
 return vm.runInContext(functionSource('b64')+'\n'+functionSource('adminServiceIdentity')+'\n'+functionSource('cfIdentity')+'\ncfIdentity',context) as (req:unknown)=>Promise<string>
}
const token=(claims:Record<string,unknown>={})=>jwt.sign({email:'admin@example.test',...claims},privateKey,{algorithm:'RS256',keyid:'audit-key',issuer:'https://audit.cloudflareaccess.com',audience:'audit-app',expiresIn:600})
const request=(value:string)=>({header:(name:string)=>name==='Cf-Access-Jwt-Assertion'?value:undefined,cookies:{}})
describe('Cloudflare Access signature verification',()=>{
 it('accepts an allowlisted user with an authentic RS256 signature',async()=>{expect(await verifier()(request(token()))).toBe('admin@example.test')})
 it('rejects another audience, issuer and an expired token',async()=>{
  for(const options of [{audience:'other',issuer:'https://audit.cloudflareaccess.com',expiresIn:600},{audience:'audit-app',issuer:'https://other.cloudflareaccess.com',expiresIn:600},{audience:'audit-app',issuer:'https://audit.cloudflareaccess.com',expiresIn:-1}]){
   const signed=jwt.sign({email:'admin@example.test'},privateKey,{algorithm:'RS256',keyid:'audit-key',...options})
   await expect(verifier()(request(signed))).rejects.toMatchObject({status:403})
  }
 })
 it('rejects users outside the email allowlist and future nbf',async()=>{
  await expect(verifier()(request(token({email:'student@example.test'})))).rejects.toMatchObject({status:403})
  await expect(verifier()(request(token({nbf:Math.floor(Date.now()/1000)+600})))).rejects.toMatchObject({status:403})
 })
 it('rejects tampered payloads even when all claims look valid',async()=>{
  const parts=token().split('.')
  const payload=JSON.parse(Buffer.from(parts[1],'base64url').toString())
  payload.email='ADMIN@example.test'
  parts[1]=Buffer.from(JSON.stringify(payload)).toString('base64url')
  await expect(verifier()(request(parts.join('.')))).rejects.toMatchObject({status:401})
 })
 it('rejects algorithm confusion and absent assertions',async()=>{
  const signed=jwt.sign({email:'admin@example.test'},'synthetic-key',{algorithm:'HS256',issuer:'https://audit.cloudflareaccess.com',audience:'audit-app',expiresIn:600})
  await expect(verifier()(request(signed))).rejects.toMatchObject({status:403})
  await expect(verifier()(request(''))).rejects.toMatchObject({status:401})
 })
})
