// BST Navigator Admin - separate login with two Cloudflare-secret accounts.
// Only the admin Worker knows the password hashes; only the main Worker touches student data.
interface Env {
  ASSETS: Fetcher
  API: Fetcher
  AUTH_DB: D1Database
  ADMIN_ACCOUNTS: string
  ADMIN_SESSION_SECRET: string
  ADMIN_SERVICE_SECRET: string
}

type Role = 'admin' | 'director'
type Principal = { username: Role; role: Role; exp: number; iat: number; ver: string }
const encoder = new TextEncoder()
const cookieName = 'bst_admin_session'
// Persistent session: 90 days of inactivity before sign-in is required.
// Refresh at most once per 24 hours, avoiding Set-Cookie on every request.
const maxAge = 90 * 24 * 60 * 60
const renewAfter = 24 * 60 * 60
const attemptsWindow = 15 * 60
const allowedAccount = (name: string): name is Role => name === 'admin' || name === 'director'
const json = (obj: unknown, status = 200, headers: Record<string,string> = {}) =>
  new Response(JSON.stringify(obj), {status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}})
const base64url = (bytes: Uint8Array) => {
  let result = ''
  for(let n=0;n<bytes.length;n+=32768) result += String.fromCharCode(...bytes.subarray(n,n+32768))
  return btoa(result).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
const decodeBase64url=(value:string)=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0))
const keyFor=async(secret:string)=>crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
const signed=async(payload:object,secret:string)=>{
  const body=base64url(encoder.encode(JSON.stringify(payload)))
  const signature=new Uint8Array(await crypto.subtle.sign('HMAC',await keyFor(secret),encoder.encode(body)))
  return `${body}.${base64url(signature)}`
}
const decoded=async<T>(token:string,secret:string):Promise<T|null>=>{
  if(token.length>2000||!token.includes('.'))return null
  const [body,signature,...extra]=token.split('.')
  if(extra.length||!body||!signature)return null
  try {
    const valid=await crypto.subtle.verify('HMAC',await keyFor(secret),decodeBase64url(signature),encoder.encode(body))
    return valid ? JSON.parse(new TextDecoder().decode(decodeBase64url(body))) as T:null
  }catch{return null}
}
const getCookie=(req:Request)=>((req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))||'').slice(cookieName.length+1)
// Tying sessions to the current password hash automatically revokes old sessions
// when a role's password is deliberately rotated (without exposing that hash).
const accountVersion = async (env:Env, username:Role):Promise<string|null> => {
  try {
    const accounts = JSON.parse(env.ADMIN_ACCOUNTS||'{}') as Record<string,unknown>
    if(typeof accounts[username]!=='string')return null
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(`${username}:${accounts[username]}`)))
    return base64url(digest.subarray(0,16))
  } catch {return null}
}
const getSession=async(req:Request,env:Env):Promise<Principal|null>=>{
  if(!env.ADMIN_SESSION_SECRET||env.ADMIN_SESSION_SECRET.length<32)return null
  const value=await decoded<Principal>(getCookie(req),env.ADMIN_SESSION_SECRET)
  const now=Math.floor(Date.now()/1000)
  if(!value||!allowedAccount(value.username)||value.role!==value.username||!Number.isInteger(value.exp)||!Number.isInteger(value.iat)||value.exp<=now||value.iat>now+60||value.exp-value.iat>maxAge)return null
  if(!value.ver||value.ver!==await accountVersion(env,value.username))return null
  return value
}
const cookie=(value:string,age:number)=>`${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`
// Rolling session: a returning visitor gets another 90 days without re-entering a password.
const renewedCookie=async (principal:Principal,env:Env):Promise<string|null>=>{
  const now=Math.floor(Date.now()/1000)
  if(now-principal.iat<renewAfter)return null
  const value=await signed({...principal,iat:now,exp:now+maxAge},env.ADMIN_SESSION_SECRET)
  return cookie(value,maxAge)
}
const sameOrigin=(req:Request)=>{
  const origin=req.headers.get('Origin')
  return !origin||origin===new URL(req.url).origin
}
async function attemptsKey(env:Env,label:string){
  const digest=new Uint8Array(await crypto.subtle.sign('HMAC',await keyFor(env.ADMIN_SESSION_SECRET),encoder.encode(label)))
  return base64url(digest)
}
async function isLocked(env:Env,key:string,now:number){
  const result=await env.AUTH_DB.prepare('SELECT attempts, reset_at, locked_until FROM admin_login_rate_limit WHERE key=?1').bind(key).first<{attempts:number,reset_at:number,locked_until:number}>()
  return result && result.locked_until>now
}
async function failedAttempt(env:Env,key:string,now:number){
  // An atomic UPSERT handles requests sent from different Cloudflare regions.
  const reset=now+attemptsWindow
  const lock=now+attemptsWindow
  await env.AUTH_DB.prepare(`INSERT INTO admin_login_rate_limit (key,attempts,reset_at,locked_until)
    VALUES (?1,1,?2,0)
    ON CONFLICT(key) DO UPDATE SET
      locked_until=CASE WHEN reset_at>?3 AND attempts>=4 THEN ?4 WHEN reset_at<=?3 THEN 0 ELSE locked_until END,
      attempts=CASE WHEN reset_at<=?3 THEN 1 ELSE attempts+1 END,
      reset_at=CASE WHEN reset_at<=?3 THEN ?2 ELSE reset_at END`)
    .bind(key,reset,now,lock).run()
}
async function verifyPassword(username:string,password:string,stored:string,sessionSecret:string):Promise<boolean>{
  const parts=stored.split('$')
  if(parts.length!==3)return false
  try {
    const salt=decodeBase64url(parts[1]),expected=decodeBase64url(parts[2])
    if(salt.length!==16||expected.length!==32)return false
    const data=encoder.encode(`${username}:${parts[1]}:${password}`)
    if(parts[0]==='sha256-v2') {
      // Only machine-generated 32-character high-entropy passwords use this format.
      // Unlike legacy passwords, these hashes do NOT depend on the session cookie key.
      const actual=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
      let difference=0
      for(let i=0;i<32;i++)difference|=actual[i]^expected[i]
      return difference===0
    }
    if(parts[0]==='hmac-sha256') {
      // Backwards-compatible verification of existing credentials until explicitly migrated.
      return await crypto.subtle.verify('HMAC',await keyFor(sessionSecret),expected,data)
    }
    return false
  }catch{return false}
}

async function handleLogin(req:Request,env:Env){
  if(!sameOrigin(req))return json({error:'Invalid request origin'},403)
  if(!(req.headers.get('Content-Type')||'').startsWith('application/json'))return json({error:'Content-Type must be application/json'},415)
  if(!env.ADMIN_ACCOUNTS||env.ADMIN_SESSION_SECRET?.length<32||env.ADMIN_SERVICE_SECRET?.length<32||!env.AUTH_DB)return json({error:'Admin login is not configured. Follow ADMIN-LOGIN-SETUP-RU.md'},503)
  let data:any
  try {if(Number(req.headers.get('Content-Length')||0)>2048)return json({error:'Request too large'},413);data=await req.json()} catch {return json({error:'Invalid request'},400)}
  const username=String(data?.username||'').trim().toLowerCase()
  const password=String(data?.password||'')
  if(username.length>50||password.length>300||password.length<1)return json({error:'Неверный логин или пароль'},401)
  const ip=req.headers.get('CF-Connecting-IP')||'unknown'
  const ipKey=await attemptsKey(env,`ip:${ip}`)
  const userKey=await attemptsKey(env,`user:${username}`)
  const now=Math.floor(Date.now()/1000)
  if(await isLocked(env,ipKey,now)||await isLocked(env,userKey,now))return json({error:'Слишком много попыток. Попробуйте через 15 минут.'},429)
  let accounts:Record<string,string>
  try{accounts=JSON.parse(env.ADMIN_ACCOUNTS)}catch{return json({error:'Invalid ADMIN_ACCOUNTS configuration'},503)}
  // Keep the same answer for unknown users; no role/username enumeration.
  const expected=allowedAccount(username)?accounts[username]:undefined
  const valid=expected?await verifyPassword(username,password,expected,env.ADMIN_SESSION_SECRET):false
  if(!valid){
    await Promise.all([failedAttempt(env,ipKey,now),failedAttempt(env,userKey,now)])
    return json({error:'Неверный логин или пароль'},401)
  }
  await Promise.all([env.AUTH_DB.prepare('DELETE FROM admin_login_rate_limit WHERE key=?1').bind(ipKey).run(),env.AUTH_DB.prepare('DELETE FROM admin_login_rate_limit WHERE key=?1').bind(userKey).run()])
  const role:Role=username as Role
  const ver=await accountVersion(env,role)
  if(!ver)return json({error:'Admin accounts are not configured'},503)
  const value=await signed({username:role,role,iat:now,exp:now+maxAge,ver},env.ADMIN_SESSION_SECRET)
  return json({ok:true,user:{username:role,role}},200,{'Set-Cookie':cookie(value,maxAge)})
}
async function makeServiceJwt(identity:Principal,secret:string){
  const now=Math.floor(Date.now()/1000)
  const header=base64url(encoder.encode(JSON.stringify({alg:'HS256',typ:'JWT'})))
  const body=base64url(encoder.encode(JSON.stringify({iss:'bst-navigator-admin',aud:'bst-navigator',sub:identity.username,role:identity.role,iat:now,exp:now+60})))
  const sig=base64url(new Uint8Array(await crypto.subtle.sign('HMAC',await keyFor(secret),encoder.encode(`${header}.${body}`))))
  return `${header}.${body}.${sig}`
}
const proxyPath=(p:string)=>p.startsWith('/api/cf-admin/')||p==='/api/directions'||p.startsWith('/api/directions/')
export default {
 async fetch(request:Request,env:Env):Promise<Response>{
  const url=new URL(request.url),path=url.pathname
  if(path==='/api/admin-auth/login')return request.method==='POST'?handleLogin(request,env):json({error:'Method not allowed'},405)
  if(path==='/api/admin-auth/logout'){
   if(request.method!=='POST')return json({error:'Method not allowed'},405)
   if(!sameOrigin(request))return json({error:'Invalid request origin'},403)
   return json({ok:true},200,{'Set-Cookie':cookie('',0)})
  }
  const principal=await getSession(request,env)
  if(path==='/api/admin-auth/me'){
   if(request.method!=='GET')return json({error:'Method not allowed'},405)
    if(!principal)return json({authenticated:false},401)
    const refresh=await renewedCookie(principal,env)
    return json({authenticated:true,user:{username:principal.username,role:principal.role}},200,refresh?{'Set-Cookie':refresh}:{})
  }
  if(path.startsWith('/api/')){
   if(!proxyPath(path))return json({error:'Not found'},404)
   if(!principal)return json({error:'Требуется авторизация'},401)
   if(!['GET','HEAD'].includes(request.method)&&principal.role!=='admin')return json({error:'У директора доступ только для просмотра'},403)
   if(!['GET','HEAD'].includes(request.method)&&!sameOrigin(request))return json({error:'Invalid request origin'},403)
   const target=new URL(request.url);target.hostname='bst-navigator';target.protocol='https:'
   const headers=new Headers(request.headers)
   headers.delete('Cookie');headers.delete('Authorization');headers.delete('X-BST-Admin-Token');headers.delete('CF-Access-Jwt-Assertion')
   headers.set('X-BST-Admin-Token',await makeServiceJwt(principal,env.ADMIN_SERVICE_SECRET))
   headers.set('X-BST-Request','1')
   const upstream=await env.API.fetch(new Request(target.toString(),{method:request.method,headers,body:['GET','HEAD'].includes(request.method)?undefined:await request.arrayBuffer(),redirect:'manual'}))
   const responseHeaders=new Headers(upstream.headers)
   responseHeaders.delete('Set-Cookie');responseHeaders.set('Cache-Control','no-store')
    const refresh=await renewedCookie(principal,env)
    if(refresh)responseHeaders.set('Set-Cookie',refresh)
   return new Response(upstream.body,{status:upstream.status,headers:responseHeaders})
  }
  // Public static SPA files contain no private data; all data endpoints check sessions.
  return env.ASSETS.fetch(request)
 }
} satisfies ExportedHandler<Env>
