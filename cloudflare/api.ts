import {isPlausibleNickname,isPlausibleFullName,normalizePersonName} from '../shared/person-name'
import {isAdmissionSchool} from '../shared/admission-schools'
import {env} from 'cloudflare:workers'
import type {Env} from './worker'
import {auditedD1Write,auditStatement} from './audited-write'
import {createSessionSecurity} from '../apps/api/src/security/sessions'
import {requestProtection} from '../apps/api/src/security/requests'
import {authRateKey} from '../apps/api/src/security/auth-rate-key'
import {diagnoseNoRecommendations,studyModeMatches} from '../shared/recommendation-availability'
const workerEnv = env as Env
import { httpServerHandler } from 'cloudflare:node'
import { PrismaD1 } from '@prisma/adapter-d1'
import { createVerify, createPublicKey } from 'node:crypto' 
import express,{type NextFunction,type Request,type Response} from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import {rateLimit, type Store, type Options} from 'express-rate-limit'
import { PrismaClient, Prisma } from './generated/client/client'
import { z,ZodError } from 'zod'
import {randomUUID,randomInt,createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import jwt from 'jsonwebtoken'
const { verify } = jwt
import {DIMENSIONS,calculateCompetencies,calculateTrackAffinities,eligibleForGrade,matchTrackProgram,topStrengths,type Scores} from '../apps/api/src/common/engine'
import {BST_BOT_MENU,BST_BOT_UI,BST_BOT_PROGRAMS,BST_BOT_LANG_CHOICES} from './telegram-menu'

const prisma=new PrismaClient({adapter:new PrismaD1(workerEnv.DB)})
const app=express()
const origin=workerEnv.WEB_ORIGIN || workerEnv.PUBLIC_SITE_ORIGIN || ''
const jwtSecret=workerEnv.JWT_SECRET
if(!jwtSecret||jwtSecret.length<32||/^(CHANGE_THIS_|REPLACE_WITH_)/.test(jwtSecret))throw new Error('Set a sufficiently long JWT_SECRET using wrangler secret put')
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({origin,credentials:true}))
app.use(express.json({limit:'120kb'}))
app.use(cookieParser())
// Shared across Worker isolates. The outer Worker supplies the trusted peer.
class WorkerRateLimitStore implements Store {
 private windowMs=60000
 constructor(readonly prefix:string){}
 init(options:Options){this.windowMs=options.windowMs}
 private key(key:string){return this.prefix+':'+createHash('sha256').update(key).digest('hex')}
 async increment(key:string){
  const now=Date.now()
  const row=await workerEnv.DB.prepare(`INSERT INTO ApiRateLimit(key,totalHits,expiresAt) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET totalHits=CASE WHEN expiresAt<=? THEN 1 ELSE totalHits+1 END,
    expiresAt=CASE WHEN expiresAt<=? THEN excluded.expiresAt ELSE expiresAt END RETURNING totalHits,expiresAt`)
   .bind(this.key(key),now+this.windowMs,now,now).first<{totalHits:number,expiresAt:number}>()
  if(!row)throw Error('Counter unavailable')
  return {totalHits:row.totalHits,resetTime:new Date(row.expiresAt)}
 }
 async decrement(key:string){await workerEnv.DB.prepare('UPDATE ApiRateLimit SET totalHits=max(0,totalHits-1) WHERE key=?').bind(this.key(key)).run()}
 async resetKey(key:string){await workerEnv.DB.prepare('DELETE FROM ApiRateLimit WHERE key=?').bind(this.key(key)).run()}
}
const peer=(req:Request)=>req.get('x-bst-client-ip')||'unknown'
const limiter=rateLimit({windowMs:900000,limit:120,keyGenerator:req=>authRateKey(req,workerEnv.BST_BOT_BRIDGE_SECRET,peer(req)),standardHeaders:'draft-7',legacyHeaders:false,store:new WorkerRateLimitStore('auth')})
const authCookie='bst_auth'
type Claims={id:string,role:string,authVersion:3}
type R=Request & {identity?:Claims,guestKey?:string}
const asyncRoute=(fn:(req:R,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{Promise.resolve(fn(req as R,res,next)).catch(next)}
const bad=(code=400,message='Sörov notögri')=>Object.assign(new Error(message),{status:code})
const sessionSecurity=createSessionSecurity(jwtSecret,workerEnv.NODE_ENV==='production',{
 find:id=>prisma.authSession.findUnique({where:{id},include:{user:{select:{role:true}}}}),
 create:data=>prisma.authSession.create({data}),
 remove:id=>prisma.authSession.deleteMany({where:{id}}),
 purge:before=>prisma.authSession.deleteMany({where:{expiresAt:{lte:before}}})
})
app.use((req,res,next)=>{
 res.locals.allowedOrigins=[origin,workerEnv.PUBLIC_SITE_ORIGIN,workerEnv.ADMIN_ORIGIN].filter(Boolean)
 if((req.path.startsWith('/api/cf-admin/')||/^\/api\/directions(?:\/|$)/.test(req.path))&&adminServiceIdentity(req)){
  req.headers['x-bst-request']='1'
  if(req.get('origin'))res.locals.allowedOrigins.push(req.get('origin'))
 }
 requestProtection(req,res,next)
})
app.get('/api/ready',asyncRoute(async(_req,res)=>{
 const result=await workerEnv.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('AuthSession','ApiRateLimit','WebsiteOtpCooldown','AssessmentCompletion','TestFeedback','TelegramWebhookReceipt')").all()
 if(result.results.length!==6)throw bad(503,'Schema unavailable')
 res.json({ok:true,database:'available'})
}))
app.use(asyncRoute(async(req,_res,next)=>{
 req.identity=await sessionSecurity.authenticate(req.cookies[authCookie]||'')
 next()
}))
const budgetKey=(req:R)=>req.identity?.id||peer(req)
const writes=rateLimit({windowMs:900000,limit:120,keyGenerator:budgetKey,store:new WorkerRateLimitStore('write'),legacyHeaders:false})
app.use((req,res,next)=>{
 if(['GET','HEAD','OPTIONS'].includes(req.method)||req.path.startsWith('/api/telegram/'))return next()
 writes(req,res,next)
})
app.post(['/api/tests/sessions/:id/complete','/api/recommendations/:sessionId/recalculate'],
 rateLimit({windowMs:60000,limit:5,keyGenerator:budgetKey,store:new WorkerRateLimitStore('compute'),legacyHeaders:false}))
function requireLogin(req:R){if(!req.identity)throw bad(401,'Avval tizimga kiring');return req.identity}
function requireAdmin(req:R){const id=requireLogin(req);if(!['admin','consultant'].includes(id.role))throw bad(403,'Ruxsat yetarli emas');return id}
function requireSuperAdmin(req:R){const id=requireLogin(req);if(id.role!=='admin')throw bad(403,'Faqat administrator uçun');return id}
const setAuthCookie=(res:Response,payload:Claims)=>sessionSecurity.issue(res,payload)
// A JWT alone is not proof of a still-existing account (e.g. after production reset).
// Recheck the D1 user and their verified phone for every assessment operation.
async function requireVerifiedStudent(req:R){
 const identity=requireLogin(req)
 const user=await prisma.user.findUnique({where:{id:identity.id},select:{id:true,role:true,phone:true,phoneVerifiedAt:true}})
 if(!user||user.role!=='student'||!user.phone||!user.phoneVerifiedAt)
  throw bad(401,'Avval telefon raqamingizni tasdiqlab, ro‘yxatdan o‘ting')
 return user
}
async function ownerSession(req:R,id:string){
 const user=await requireVerifiedStudent(req)
 const session=await prisma.testSession.findUnique({where:{id}})
 if(!session||session.userId!==user.id)throw bad(404,'Test topilmadi')
 return session
}
function presentProgram(program:any){return {
 ...program,isDemo:program.status==='DEMO'||program.institution?.status==='DEMO',
 ...(program.specialty?{specialty:{...program.specialty,dimensions:JSON.parse(program.specialty.dimensionsJson)}}:{}),
 }}


app.get('/api/health',(_req,res)=>res.json({ok:true,engine:'cloudflare-d1',mode:'cloudflare',date:new Date().toISOString()}))

// Telegram bot -> web login handoff. Bot secrets never reach the browser.
// The Telegram adapter must validate contact.user_id === message.from.id.
const bridgeSecret=workerEnv.BST_BOT_BRIDGE_SECRET
const botIdentity=z.string().regex(/^\d{1,20}$/)
const hashLink=(token:string)=>createHash('sha256').update(token).digest('hex')
function requireBotBridge(req:R){
 if(!bridgeSecret||bridgeSecret.length<32||bridgeSecret.includes('REPLACE_WITH_'))throw bad(503,'Telegram ulanishi sozlanmagan')
 const provided=req.header('x-bst-bot-secret')||''
 const expectedHash=createHash('sha256').update(bridgeSecret).digest()
 const providedHash=createHash('sha256').update(provided).digest()
 if(!timingSafeEqual(expectedHash,providedHash))throw bad(401,'Botga ruxsat yo‘q')
}
function studentOnly(u:{role:string}){if(u.role!=='student')throw bad(403,'Telegram arizalari faqat o‘quvchilar uchun')}
async function issueHandoff(userId:string){
 const token=randomBytes(32).toString('base64url')
 await prisma.telegramLoginTicket.deleteMany({where:{OR:[{expiresAt:{lt:new Date()}},{userId}]}})
 await prisma.telegramLoginTicket.create({data:{tokenHash:hashLink(token),userId,expiresAt:new Date(Date.now()+5*60_000)}})
 return token
}
// Telegram chat OTP: the bot receives the code over its private bridge and
// delivers it in the same verified Telegram chat. Only the hash is persisted.
const telegramOtpHash=(telegramId:string,code:string)=>createHash('sha256').update(`${telegramId}:${code}:${jwtSecret}`).digest('hex')
const telegramOtpCode=z.string().regex(/^\d{6}$/)
async function beginTelegramOtp(telegramId:string,phone:string,allowStaffReq?:R){
 const byTelegram=await prisma.user.findUnique({where:{telegramId}})
 if(byTelegram&&byTelegram.phone!==phone)throw bad(409,'Bu Telegram profili boshqa raqamga bog‘langan')
 let user=await prisma.user.findUnique({where:{phone}})
 if(user){
  studentOnly(user)
  if(user.telegramId&&user.telegramId!==telegramId)throw bad(409,'Telefon boshqa Telegram profiliga bog‘langan')
 }
 const previous=await prisma.telegramOtpChallenge.findUnique({where:{telegramId}})
 const now=new Date()
 if(previous&&now.getTime()-previous.issuedAt.getTime()<60_000)throw bad(429,'Yangi kodni 60 soniyadan keyin so‘rang')
 if(user)user=await prisma.user.update({where:{id:user.id},data:{telegramId}})
 else user=await prisma.user.create({data:{phone,telegramId,phoneVerifiedAt:null,role:'student'}})
 await prisma.telegramLoginTicket.deleteMany({where:{userId:user.id}})
 const code=String(randomInt(0,1_000_000)).padStart(6,'0')
 await prisma.telegramOtpChallenge.upsert({
  where:{telegramId},
  update:{userId:user.id,codeHash:telegramOtpHash(telegramId,code),issuedAt:now,expiresAt:new Date(now.getTime()+300_000),attempts:0},
  create:{telegramId,userId:user.id,codeHash:telegramOtpHash(telegramId,code),issuedAt:now,expiresAt:new Date(now.getTime()+300_000)}
 })
 return code
}
async function verifyTelegramOtp(telegramId:string,code:string,allowStaffReq?:R){
 const challenge=await prisma.telegramOtpChallenge.findUnique({where:{telegramId}})
 const now=new Date()
 if(!challenge||challenge.expiresAt<=now||challenge.attempts>=5)throw bad(401,'Kod eskirgan. /start orqali qayta boshlang.')
 const expected=createHash('sha256').update(challenge.codeHash).digest()
 const actual=createHash('sha256').update(telegramOtpHash(telegramId,code)).digest()
 if(!timingSafeEqual(expected,actual)){
  await prisma.telegramOtpChallenge.updateMany({where:{telegramId,codeHash:challenge.codeHash,attempts:{lt:5}},data:{attempts:{increment:1}}})
  throw bad(401,'Kod noto‘g‘ri. Qayta urinib ko‘ring.')
 }
 const removed=await prisma.telegramOtpChallenge.deleteMany({where:{telegramId,codeHash:challenge.codeHash,expiresAt:{gt:now},attempts:{lt:5}}})
 if(removed.count!==1)throw bad(401,'Kod ishlatilgan. /start orqali qayta boshlang.')
 const user=await prisma.user.findUnique({where:{id:challenge.userId}})
 if(!user||user.telegramId!==telegramId)throw bad(401,'Telegram ma’lumotlari mos kelmadi')
 studentOnly(user)
 await prisma.user.update({where:{id:user.id},data:{phoneVerifiedAt:now}})
 return {token:await issueHandoff(user.id),expiresIn:300}
}
// Telegram itself verifies the sender's own contact.user_id. That proof is
// enough to link a bot visitor; an extra chat OTP is unnecessary here.
async function verifyTelegramOwnContact(telegramId:string,phone:string){
 const byTelegram=await prisma.user.findUnique({where:{telegramId}})
 if(byTelegram?.phone&&byTelegram.phone!==phone)throw bad(409,'Telegram boshqa raqamga bog‘langan')
 const byPhone=await prisma.user.findUnique({where:{phone}})
 if(byPhone){
  studentOnly(byPhone)
  if(byPhone.telegramId&&byPhone.telegramId!==telegramId)throw bad(409,'Telefon boshqa Telegram profiliga bog‘langan')
 }
 if(byTelegram&&byPhone&&byTelegram.id!==byPhone.id)throw bad(409,'Raqam boshqa profilga bog‘langan')
 const now=new Date()
 const user=byTelegram
  ?await prisma.user.update({where:{id:byTelegram.id},data:{phone,phoneVerifiedAt:now}})
  :byPhone
    ?await prisma.user.update({where:{id:byPhone.id},data:{telegramId,phoneVerifiedAt:now}})
    :await prisma.user.create({data:{telegramId,phone,phoneVerifiedAt:now,role:'student'}})
 studentOnly(user)
 // Clear previous bot OTP state and invalidate older single-use test URLs.
 await prisma.telegramOtpChallenge.deleteMany({where:{telegramId}})
 return user
}
app.post('/api/telegram/bot/contact',limiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const {telegramId,phone}=z.object({telegramId:botIdentity,phone:z.string().regex(/^\+998\d{9}$/)}).parse(req.body)
 const code=await beginTelegramOtp(telegramId,phone)
 res.json({ok:true,code,expiresIn:300})
}))
app.post('/api/telegram/bot/otp/verify',limiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const {telegramId,code}=z.object({telegramId:botIdentity,code:telegramOtpCode}).parse(req.body)
 res.json(await verifyTelegramOtp(telegramId,code))
}))
app.post('/api/telegram/bot/handoff',limiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const {telegramId}=z.object({telegramId:botIdentity}).parse(req.body)
 const user=await prisma.user.findUnique({where:{telegramId}})
 if(!user||!user.phone||!user.phoneVerifiedAt)throw bad(401,'Avval Telegram OTP kodini tasdiqlang')
 studentOnly(user)
 res.json({token:await issueHandoff(user.id),expiresIn:300})
}))
// Telegram confirmation outbox. The existing aiogram process uses the bridge
// secret to claim and acknowledge messages; the website never sees Telegram IDs.
// A persisted queue survives bot restarts and makes application submission
// independent from Telegram availability.
const noticeLimiter=rateLimit({windowMs:15*60*1000,limit:400,standardHeaders:'draft-7',legacyHeaders:false,keyGenerator:peer,store:new WorkerRateLimitStore('notice')})
app.post('/api/telegram/bot/notifications/claim',noticeLimiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const now=new Date()
 const stale=new Date(now.getTime()-2*60_000)
 // Prevent an interrupted fifth attempt from remaining claimed forever.
 await prisma.telegramApplicationNotice.updateMany({
  where:{status:'sending',attempts:{gte:5},claimedAt:{lte:stale}},
  data:{status:'failed',claimedAt:null,claimToken:null}
 })
 for(let attempt=0;attempt<4;attempt++){
  const row=await prisma.telegramApplicationNotice.findFirst({
   where:{attempts:{lt:5},OR:[{status:'pending',nextAttemptAt:{lte:now}},{status:'sending',claimedAt:{lte:stale}}]},
   include:{application:{include:{program:true,session:true}}},orderBy:{createdAt:'asc'}
  })
  if(!row){res.json({notification:null});return}
  const claimToken=randomUUID()
  const claimed=await prisma.telegramApplicationNotice.updateMany({
   where:{id:row.id,status:row.status,claimedAt:row.claimedAt},
   data:{status:'sending',claimedAt:now,claimToken,attempts:{increment:1}}
  })
  if(claimed.count!==1)continue
  res.json({notification:{
   id:row.id,claimToken,telegramId:row.telegramId,
   applicationId:row.applicationId,
   programNameUz:row.application.program.nameUz,
   programNameRu:row.application.program.nameRu,
   language:row.application.session.language
  }})
  return
 }
 res.json({notification:null})
}))
app.post('/api/telegram/bot/notifications/ack',noticeLimiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const {id,claimToken,delivered}=z.object({
  id:z.string().min(10).max(80),claimToken:z.string().uuid(),delivered:z.boolean()
 }).parse(req.body)
 const notice=await prisma.telegramApplicationNotice.findUnique({where:{id}})
 if(!notice||notice.status!=='sending'||notice.claimToken!==claimToken)throw bad(409,'Xabar navbati yangilangan')
 const failureStatus=notice.attempts>=5?'failed':'pending'
 const retryMs=Math.min(10*60_000,10_000*Math.pow(3,Math.min(notice.attempts,4)))
 const updated=await prisma.telegramApplicationNotice.updateMany({
  where:{id,status:'sending',claimToken},
  data:{status:delivered?'sent':failureStatus,sentAt:delivered?new Date():null,
   claimedAt:null,claimToken:null,nextAttemptAt:delivered?new Date():new Date(Date.now()+retryMs)}
 })
 if(updated.count!==1)throw bad(409,'Xabar navbati yangilangan')
 res.json({ok:true})
}))

// A bot contact is NOT website registration. The user must enter their phone on
// /login and verify the website-specific code in Telegram before taking a test.
// Retired even for previously generated ?bst_login= URLs.
app.post('/api/telegram/consume',(_req,res)=>res.status(410).json({error:'Saytda telefon orqali ro‘yxatdan o‘ting'}))

// Website login: a persistent D1 challenge is delivered into the Telegram
// chat previously linked by sharing the user's own contact with the bot.
// This is NOT SMS and does not work with phone numbers that have not started our bot.
const phoneSchema=z.string().regex(/^\+998\d{9}$/,'Raqam +998XXXXXXXXX formatida bo‘lishi kerak')
const websiteOtpDigest=(id:string,code:string)=>createHash('sha256').update(`${id}:${code}:${jwtSecret}`).digest('hex')
type WebsiteOtpRow={requestId:string,userId:string,codeHash:string,expiresAt:number,attempts:number}
app.post('/api/auth/phone/request',limiter,asyncRoute(async(req,res)=>{
 const {phone}=z.object({phone:phoneSchema}).parse(req.body)
 const user=await prisma.user.findUnique({where:{phone}})
 const now=Date.now(),requestId=randomUUID()
 const subject=createHash('sha256').update(jwtSecret+':'+phone).digest('hex')
 const claim=await workerEnv.DB.prepare(`INSERT INTO WebsiteOtpCooldown(subjectKey,issuedAt) VALUES (?,?)
  ON CONFLICT(subjectKey) DO UPDATE SET issuedAt=excluded.issuedAt WHERE issuedAt<=?`).bind(subject,now,now-60000).run()
 if(!claim.meta.changes)throw bad(429,'Yangi kodni 60 soniyadan keyin so‘rang')
 const response={requestId,expiresIn:300,delivery:'telegram-bot'}
 if(!user||!user.telegramId||!user.phoneVerifiedAt||user.role!=='student'){res.json(response);return}
 await workerEnv.DB.prepare('DELETE FROM WebsitePhoneOtp WHERE userId = ? OR expiresAt <= ?').bind(user.id,now).run()
 const code=String(randomInt(0,1_000_000)).padStart(6,'0')
 await workerEnv.DB.prepare('INSERT INTO WebsitePhoneOtp (requestId,userId,codeHash,issuedAt,expiresAt,attempts) VALUES (?,?,?,?,?,0)')
  .bind(requestId,user.id,websiteOtpDigest(requestId,code),now,now+300_000).run()
 try{
  const language=await telegramLanguage(user.telegramId)
  const notice=language==='ru'
   ?`🔐 BST YURT RAVNAQI — код для входа на сайт: <code>${code}</code>\n⏱ Действует 5 минут. Никому не сообщайте.`
   :language==='en'
    ?`🔐 BST YURT RAVNAQI — website sign-in code: <code>${code}</code>\n⏱ Valid for 5 minutes. Do not share it.`
    :`🔐 BST YURT RAVNAQI — saytga kirish kodi: <code>${code}</code>\n⏱ Kod 5 daqiqa amal qiladi. Hech kimga bermang.`
  await telegramSend(user.telegramId,notice,undefined,true)
 }catch(e){
  await workerEnv.DB.prepare('DELETE FROM WebsitePhoneOtp WHERE requestId = ?').bind(requestId).run()
  console.error('Telegram site login delivery failed')
 }
 res.json(response)
}))
app.post('/api/auth/phone/verify',limiter,asyncRoute(async(req,res)=>{
 const {requestId,code}=z.object({requestId:z.string().uuid(),code:z.string().regex(/^\d{6}$/)}).parse(req.body)
 const row=await workerEnv.DB.prepare('SELECT requestId,userId,codeHash,expiresAt,attempts FROM WebsitePhoneOtp WHERE requestId = ?')
  .bind(requestId).first<WebsiteOtpRow>()
 const now=Date.now()
 if(!row||Number(row.expiresAt)<=now)throw bad(401,'Kod eskirgan. Yangi kod so‘rang.')
 if(Number(row.attempts)>=5)throw bad(429,'Urinishlar soni tugadi. Yangi kod so‘rang.')
 const expected=Buffer.from(row.codeHash,'hex'),actual=Buffer.from(websiteOtpDigest(requestId,code),'hex')
 if(expected.length!==actual.length||!timingSafeEqual(expected,actual)){
  await workerEnv.DB.prepare('UPDATE WebsitePhoneOtp SET attempts = attempts + 1 WHERE requestId = ? AND attempts < 5')
   .bind(requestId).run()
  throw bad(401,'Tasdiqlash kodi noto‘g‘ri')
 }
 const consumed=await workerEnv.DB.prepare('DELETE FROM WebsitePhoneOtp WHERE requestId = ? AND expiresAt > ? AND attempts < 5 AND codeHash = ?')
  .bind(requestId,now,row.codeHash).run()
 if((consumed.meta?.changes||0)!==1)throw bad(401,'Kod allaqachon ishlatilgan yoki eskirgan')
 const user=await prisma.user.findUnique({where:{id:row.userId}})
 if(!user||user.role!=='student'||!user.telegramId||!user.phoneVerifiedAt)throw bad(401,'Profil tasdiqlanmagan')
 await setAuthCookie(res,{id:user.id,role:'student',authVersion:3})
 await bstTgVerifiedStage(user.id,'registered','login:'+requestId,req)
 // Never transfer anonymous sessions from a shared browser to a newly verified account.
 res.json({user:{id:user.id,phone:user.phone,role:user.role}})
}))
// Legacy email/password endpoints deliberately disabled: phone is the only login method.
app.post('/api/auth/login',(_req,res)=>res.status(410).json({error:'Telefon raqami orqali kiring'}))
app.post('/api/auth/register',(_req,res)=>res.status(410).json({error:'Telefon raqami orqali röyxatdan öting'}))
app.post('/api/auth/logout',asyncRoute(async(req,res)=>{await sessionSecurity.revoke(req.cookies[authCookie]||'');res.clearCookie(authCookie);res.json({ok:true})}))
app.get('/api/auth/me',asyncRoute(async(req,res)=>{
 if(!req.identity){res.json({user:null});return}
 const user=await prisma.user.findUnique({where:{id:req.identity.id},select:{id:true,phone:true,phoneVerifiedAt:true,role:true,profile:true}})
 if(!user || (user.role==='student' && (!user.phone || !user.phoneVerifiedAt))){
  res.clearCookie(authCookie)
  res.json({user:null})
  return
 }
 res.json({user:{id:user.id,phone:user.phone,role:req.identity.role,profile:user.profile}})
}))
app.delete('/api/auth/me',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const account=await prisma.user.findUnique({where:{id:user.id}})
 if(account?.role!=='student')throw bad(403,'Staff account')
 if(await prisma.adminAuditLog.count({where:{actorId:user.id}}))throw bad(409,'Retention review required')
 await workerEnv.DB.batch([
  ...(account.telegramId?['TelegramBotVisitor','TelegramFunnelEvent'].map(table=>workerEnv.DB.prepare(`DELETE FROM "${table}" WHERE telegramId=?`).bind(account.telegramId)):[]),
  ...['TelegramOtpChallenge','ConsultationRequest','LearningPath','TestSession'].map(table=>workerEnv.DB.prepare(`DELETE FROM "${table}" WHERE userId=?`).bind(user.id)),
  workerEnv.DB.prepare("DELETE FROM User WHERE id=? AND role='student'").bind(user.id)
 ])
 res.clearCookie('bst_tg_ref');res.clearCookie(authCookie);res.json({ok:true})
}))

// Versioned testing
app.get('/api/tests/current',asyncRoute(async(req,res)=>{
 await requireVerifiedStudent(req)
 const test=await prisma.testVersion.findFirst({where:{isPublished:true},orderBy:{version:'desc'},include:{questions:{orderBy:{position:'asc'},include:{options:{orderBy:{position:'asc'}}}}}})
 if(!test)throw bad(503,'Test hali e’lon qilinmagan')
 res.json({version:test.version,id:test.id,sections:['interests','skills','scenarios','preferences','plans'],questions:test.questions.map(({options,...q})=>({...q,options:options.map(({impactJson,...option})=>option)}))})
}))
// Students who started earlier published test versions can continue them.
// Old test versions and answer IDs are preserved by the non-destructive seed.
app.get('/api/tests/versions/:id',asyncRoute(async(req,res)=>{
 await requireVerifiedStudent(req)
 const test=await prisma.testVersion.findUnique({where:{id:req.params.id},include:{questions:{orderBy:{position:'asc'},include:{options:{orderBy:{position:'asc'}}}}}})
 if(!test)throw bad(404,'Test versiyasi topilmadi')
 res.json({version:test.version,id:test.id,sections:['interests','skills','scenarios','preferences','plans'],questions:test.questions.map(({options,...q})=>({...q,options:options.map(({impactJson,...o})=>o)}))})
}))
app.post('/api/tests/sessions',asyncRoute(async(req,res)=>{
 const user=await requireVerifiedStudent(req)
 const data=z.object({grade:z.number().int().min(5).max(11),nickname:z.string().trim().transform(normalizePersonName).pipe(z.string().min(2,'Ism majburiy').max(80).refine(isPlausibleNickname, {message:'Haqiqiy ism kiriting (familiya ixtiyoriy)'})),city:z.string().max(100).optional(),language:z.enum(['uz','ru']).default('uz'),willingToMove:z.boolean().default(false),preferredMode:z.enum(['any','day','dual','evening']).default('any')}).parse(req.body)
 const version=await prisma.testVersion.findFirst({where:{isPublished:true},orderBy:{version:'desc'}})
 if(!version)throw bad(503,'Test hozirça mavjud emas')
 const session=await prisma.testSession.create({data:{...data,testVersionId:version.id,userId:user.id,guestKey:null}})
 await bstTgVerifiedStage(user.id,'test_started','test-start:'+session.id,req)
 res.status(201).json({session})
}))
app.get('/api/tests/sessions/:id',asyncRoute(async(req,res)=>{
 await ownerSession(req,req.params.id)
 const session=await prisma.testSession.findUnique({where:{id:req.params.id},include:{answers:true}})
 res.json({session})
}))
app.put('/api/tests/sessions/:id/answers',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.id)
 if(session.completedAt)throw bad(409,'Test allaqaçon yakunlangan')
 const data=z.object({questionId:z.string(),selectedIds:z.array(z.string()).min(1).max(5)}).parse(req.body)
 const q=await prisma.question.findFirst({where:{id:data.questionId,testVersionId:session.testVersionId},include:{options:true}})
 if(!q)throw bad(404,'Savol topilmadi')
 if(new Set(data.selectedIds).size!==data.selectedIds.length)throw bad(400,'Duplicate selection')
 if(q.kind==='single'&&data.selectedIds.length!==1)throw bad(400,'Bitta javobni tanlang')
 if(!data.selectedIds.every(id=>q.options.some(o=>o.id===id)))throw bad(400,'Javob varianti notögri')
 const a=await workerEnv.DB.prepare(`INSERT INTO StudentAnswer(id,sessionId,questionId,selectedIdsJson,updatedAt)
 SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM TestSession WHERE id=? AND completedAt IS NULL)
 ON CONFLICT(sessionId,questionId) DO UPDATE SET selectedIdsJson=excluded.selectedIdsJson,updatedAt=excluded.updatedAt RETURNING *`)
 .bind(randomUUID(),session.id,q.id,JSON.stringify(data.selectedIds),new Date().toISOString(),session.id).first()
 if(!a)throw bad(409,'Test already completed')
 res.json({answer:a})
}))
async function makeRecommendations(sessionId:string,grade:number,city:string|undefined|null,willingToMove:boolean,language:string,preferredMode:string){
 const questions=await prisma.question.findMany({where:{testVersion:{sessions:{some:{id:sessionId}}}},select:{id:true,isRequired:true}})
 const answers=await prisma.studentAnswer.findMany({where:{sessionId}})
 const missing=questions.filter(q=>q.isRequired&&!answers.some(a=>a.questionId===q.id))
 if(missing.length)throw bad(400,`Majburiy savollar töliq javoblanmagan: ${missing.length}`)
 const allOptionIds=[...new Set(answers.flatMap(a=>JSON.parse(a.selectedIdsJson) as string[]))]
 const options=await prisma.answerOption.findMany({where:{id:{in:allOptionIds}}})
 const byId=new Map(options.map(o=>[o.id,o]))
 const inputs=answers.map(a=>({options:(JSON.parse(a.selectedIdsJson) as string[]).map(id=>byId.get(id)).filter((v):v is NonNullable<typeof v>=>!!v)}))
 const profile=calculateCompetencies(inputs)
 const trackAffinities=calculateTrackAffinities(inputs)
 const programs=await prisma.educationProgram.findMany({where:{isActive:true,status:{in:['VERIFIED','DEMO']},institution:{status:{in:['VERIFIED','DEMO']}}},include:{specialty:true,institution:true,groups:{where:{isActive:true}}}})
 const cityKey=(text:string)=>{const s=text.toLocaleLowerCase().trim();return ['buxoro','бухара','bukhara'].includes(s)?'bukhara':['toshkent','toşkent','ташкент','tashkent'].includes(s)?'tashkent':s}
 const eligible=programs.filter(p=>isCurrentBSTProgram(p)&&eligibleForGrade(p.eligibleAfter,grade)&&(!city||willingToMove||cityKey(p.institution.city)===cityKey(city)))
 const filtered=eligible.filter(p=>studyModeMatches(p,preferredMode))
 const output=filtered.map(program=>{
  const target=JSON.parse(program.specialty.dimensionsJson) as Scores
  const score=matchTrackProgram(profile,target,trackAffinities,program.specialty.slug)
  const strength=topStrengths(profile,target)
  // Language is a soft preference, not an invented admission restriction.
  const languageBonus=program.language===language?2:0
  const matchedGroup=program.groups.find(g=>g.language===language&&g.isActive) || program.groups.find(g=>g.isActive)
  return{program,score:Math.min(100,score+languageBonus),strength,matchedGroup}
 }).sort((a,b)=>b.score-a.score || a.program.id.localeCompare(b.program.id)).slice(0,5)
 const availability=output.length?undefined:diagnoseNoRecommendations(programs.filter(isCurrentBSTProgram).map(p=>({...p,city:p.institution.city})),{grade,city,willingToMove,preferredMode})
 return{profile,output,availability,algorithmVersion:'local-3.0.0'}
}
function recommendationStatements(sessionId:string,result:Awaited<ReturnType<typeof makeRecommendations>>){
 const batchId=randomUUID(),time=new Date().toISOString()
 return result.output.map((row,i)=>workerEnv.DB.prepare(`INSERT INTO Recommendation
 (id,sessionId,programId,score,rank,explanationJson,competencyJson,batchId,algorithmVersion,createdAt)
 VALUES (?,?,?,?,?,?,?,?,?,?)`).bind(randomUUID(),sessionId,row.program.id,row.score,i+1,
 JSON.stringify({strength:row.strength,matchedGroupId:row.matchedGroup?.id||null}),JSON.stringify(result.profile),batchId,result.algorithmVersion,time))
}
app.post('/api/tests/sessions/:id/complete',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.id)
 if(session.completedAt)throw bad(409,'Test allaqaçon yakunlangan')
 const result=await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
 const now=new Date().toISOString()
 try{
  await workerEnv.DB.batch([
   workerEnv.DB.prepare('INSERT INTO AssessmentCompletion (sessionId) VALUES (?)').bind(session.id),
   ...recommendationStatements(session.id,result),
   workerEnv.DB.prepare('UPDATE TestSession SET completedAt=?,updatedAt=? WHERE id=?').bind(now,now,session.id)
  ])
 }catch(error){
  if((await prisma.testSession.findUnique({where:{id:session.id}}))?.completedAt)throw bad(409,'Test already completed')
  throw error
 }
 await bstTgVerifiedStage(session.userId,'test_completed','test-complete:'+session.id,req)
 res.json({sessionId:session.id,count:result.output.length})
}))
app.post('/api/tests/sessions/:id/feedback',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.id)
 if(!session.completedAt)throw bad(409,'Avval testni yakunlang')
 const {rating}=z.object({rating:z.number().int().min(1).max(5)}).parse(req.body)
 const result=await workerEnv.DB.prepare('INSERT INTO TestFeedback(sessionId,rating,createdAt) VALUES (?,?,?) ON CONFLICT(sessionId) DO NOTHING').bind(session.id,rating,Date.now()).run()
 const saved=await workerEnv.DB.prepare('SELECT rating FROM TestFeedback WHERE sessionId=?').bind(session.id).first()
 res.status(result.meta.changes?201:200).json(saved)
}))
app.get('/api/recommendations/:sessionId',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.sessionId)
 if(!session.completedAt)throw bad(409,'Avval testni yakunlang')
 const current=await prisma.recommendation.findFirst({where:{sessionId:session.id},orderBy:[{createdAt:'desc'},{rank:'asc'}],select:{batchId:true}})
 const recommendations=await prisma.recommendation.findMany({where:{sessionId:session.id,batchId:current?.batchId||'none'},orderBy:[{createdAt:'desc'},{rank:'asc'}],include:{program:{include:{specialty:true,institution:true,groups:{where:{isActive:true}}}}}})
 const latestBatch=recommendations[0]?.batchId
 const latest=recommendations.filter(r=>r.batchId===latestBatch).sort((a,b)=>b.score-a.score || a.rank-b.rank || a.programId.localeCompare(b.programId))
 const feedbackRating=await workerEnv.DB.prepare('SELECT rating FROM TestFeedback WHERE sessionId=?').bind(session.id).first<number>('rating')
 const fallback=latest.length?null:await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
 res.json({session,feedbackRating,availability:fallback?.availability,profile:latest[0]?JSON.parse(latest[0].competencyJson):fallback?.profile,algorithmVersion:latest[0]?.algorithmVersion||'local-1.0.0',recommendations:latest.map(r=>({id:r.id,rank:r.rank,score:r.score,explanation:JSON.parse(r.explanationJson),program:presentProgram(r.program)})),demoMode:true,disclaimer:'Ballar şartli algoritmik moslikni bildiradi, oqişga kiriş ehtimolini emas. Barcha namuna dasturlar tekşirilishi kerak.'})
}))
app.post('/api/recommendations/:sessionId/recalculate',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.sessionId)
 if(!session.completedAt)throw bad(409,'Avval testni yakunlang')
 const result=await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
 if(!result.output.length)throw bad(409,'No matching programs')
 await workerEnv.DB.batch(recommendationStatements(session.id,result))
 res.json({count:result.output.length})
}))

// Current public BST catalog. Legacy records remain in SQLite for history.
const bstProgramGrades:Record<string,string>={
 'bank-inspector':'NINE','digital-data':'NINE','it-networks':'NINE','graphic-design':'NINE',
 taxation:'ELEVEN',logistics:'ELEVEN',cybersecurity:'ELEVEN',telecom:'ELEVEN'
}
function isCurrentBSTProgram(p:{institution:{nameUz:string};specialty:{slug:string};eligibleAfter:string}):boolean{
 return p.institution.nameUz.toLocaleLowerCase().trim()==='buxoro soliq texnikumi'
  &&bstProgramGrades[p.specialty.slug]===p.eligibleAfter
}

// Catalog
app.get('/api/institutions',asyncRoute(async(req,res)=>{
 const query=z.object({city:z.string().optional(),type:z.string().optional()}).parse(req.query)
 const rows=await prisma.institution.findMany({where:{programs:{some:{isActive:true}},...(query.city?{city:{contains:query.city}}:{}),...(query.type?{type:query.type}:{})},include:{_count:{select:{programs:true}}},orderBy:{nameRu:'asc'}})
 res.json({institutions:rows})
}))
app.get('/api/institutions/:id',asyncRoute(async(req,res)=>{
 const value=await prisma.institution.findUnique({where:{id:req.params.id},include:{programs:{where:{isActive:true},include:{specialty:true,groups:{where:{isActive:true}}}}}})
 if(!value)throw bad(404,'Ta’lim muassasasi topilmadi')
 res.json({institution:{...value,programs:value.programs.map(p=>({...p,specialty:{...p.specialty,dimensionsJson:undefined}}))}})
}))
app.get('/api/programs',asyncRoute(async(req,res)=>{
 const query=z.object({grade:z.coerce.number().optional(),type:z.string().optional(),search:z.string().optional(),city:z.string().optional()}).parse(req.query)
 const programs=await prisma.educationProgram.findMany({where:{isActive:true,...(query.type?{institution:{type:query.type}}:{})},include:{institution:true,specialty:true,groups:{where:{isActive:true}}}})
 const list=programs.filter(p=>isCurrentBSTProgram(p)&&(!query.grade||eligibleForGrade(p.eligibleAfter,query.grade))&&(!query.city||p.institution.city.toLowerCase().includes(query.city.toLowerCase()))&&(!query.search||`${p.nameRu} ${p.nameUz} ${p.institution.nameRu}`.toLowerCase().includes(query.search.toLowerCase())))
 res.json({programs:list.map(presentProgram),demoMode:true})
}))
app.get('/api/programs/compare',asyncRoute(async(req,res)=>{
 const ids=String(req.query.ids||'').split(',').slice(0,3)
 const programs=await prisma.educationProgram.findMany({where:{id:{in:ids}},include:{institution:true,specialty:true,groups:true}})
 res.json({programs:programs.map(presentProgram)})
}))
app.get('/api/programs/:id',asyncRoute(async(req,res)=>{
 const p=await prisma.educationProgram.findUnique({where:{id:req.params.id},include:{institution:true,specialty:true,groups:true,requirements:true}})
 if(!p)throw bad(404,'Dastur topilmadi')
 res.json({program:presentProgram(p)})
}))
app.get('/api/study-groups',asyncRoute(async(req,res)=>{
 const id=typeof req.query.programId==='string'?req.query.programId:undefined
 const groups=await prisma.studyGroup.findMany({where:{isActive:true,...(id?{programId:id}:{}),program:{isActive:true}},include:{program:{include:{institution:true,specialty:true}}}})
 res.json({groups:groups.filter(g=>isCurrentBSTProgram(g.program)).map(({program,...group})=>group)})
}))

// Student dashboard
app.get('/api/profile',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const profile=await prisma.studentProfile.findUnique({where:{userId:user.id}})
 res.json({profile})
}))
app.patch('/api/profile',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const data=z.object({nickname:z.string().trim().max(60).refine(isPlausibleNickname, {message:'Ism to‘g‘ri va harflardan iborat bo‘lishi kerak'}).optional(),city:z.string().max(80).optional(),grade:z.number().int().min(5).max(11).optional(),language:z.enum(['uz','ru']).optional()}).parse(req.body)
 const profile=await prisma.studentProfile.upsert({where:{userId:user.id},create:{userId:user.id,...data},update:data})
 res.json({profile})
}))
app.get('/api/profile/results',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const sessions=await prisma.testSession.findMany({where:{userId:user.id},orderBy:{createdAt:'desc'},select:{id:true,grade:true,nickname:true,completedAt:true,createdAt:true,_count:{select:{recommendations:true}}}})
 res.json({sessions})
}))
app.get('/api/profile/saved',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const saved=await prisma.savedProgram.findMany({where:{userId:user.id},include:{program:{include:{institution:true,specialty:true}}}})
 res.json({saved:saved.map(s=>({...s,program:presentProgram(s.program)}))})
}))
app.post('/api/profile/saved',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const {programId}=z.object({programId:z.string()}).parse(req.body)
 if(!await prisma.educationProgram.findUnique({where:{id:programId}}))throw bad(404,'Dastur topilmadi')
 const saved=await prisma.savedProgram.upsert({where:{userId_programId:{userId:user.id,programId}},create:{userId:user.id,programId},update:{}})
 res.status(201).json({saved})
}))
app.delete('/api/profile/saved/:programId',asyncRoute(async(req,res)=>{const u=requireLogin(req);await prisma.savedProgram.deleteMany({where:{userId:u.id,programId:req.params.programId}});res.json({ok:true})}))
app.post('/api/consultations',limiter,asyncRoute(async(req,res)=>{
 const data=z.object({name:z.string().min(2).max(80),contact:z.string().min(4).max(160),direction:z.string().min(2).max(160),preferredTime:z.string().max(80).optional(),note:z.string().max(800).optional(),consent:z.literal(true)}).parse(req.body)
 const row=await prisma.consultationRequest.create({data:{...data,userId:req.identity?.id||null}})
 res.status(201).json({id:row.id,status:row.status})
}))
app.get('/api/consultations/my',asyncRoute(async(req,res)=>{const u=requireLogin(req);res.json({consultations:await prisma.consultationRequest.findMany({where:{userId:u.id},orderBy:{createdAt:'desc'}})})}))

// Application submitted after a completed BST assessment. Phone is sourced
// from verified auth (Telegram contact or OTP), not user-editable form fields.
const admissionInput=z.object({
 sessionId:z.string().min(10).max(100),programId:z.string().min(10).max(100),
 fullName:z.string().trim().min(5).max(120).transform(normalizePersonName).refine(isPlausibleFullName),
 birthDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
 school:z.string().trim().refine(isAdmissionSchool),
 schoolStatus:z.enum(['studying','graduated','unspecified']).default('unspecified'),consent:z.literal(true)
})
app.post('/api/admissions',limiter,asyncRoute(async(req,res)=>{
 const auth=requireLogin(req)
 const user=await prisma.user.findUnique({where:{id:auth.id}})
 if(!user?.phoneVerifiedAt||!user.phone)throw bad(403,'Ariza uchun tasdiqlangan telefon kerak')
 const data=admissionInput.parse(req.body)
 const dob=new Date(`${data.birthDate}T00:00:00.000Z`)
 if(Number.isNaN(dob.getTime())||dob.toISOString().slice(0,10)!==data.birthDate||data.birthDate>=new Date().toISOString().slice(0,10)||dob.getUTCFullYear()<1900)throw bad(400,'Tug‘ilgan sana notögri')
 const session=await prisma.testSession.findUnique({where:{id:data.sessionId}})
 if(!session||session.userId!==user.id||!session.completedAt)throw bad(403,'Avval testni yakunlang')
 const already=await prisma.admissionApplication.findUnique({where:{sessionId:session.id}})
 if(already){res.json({ok:true,id:already.id,status:already.status,alreadySubmitted:true});return}
 const latestRecommendation=await prisma.recommendation.findFirst({where:{sessionId:session.id},orderBy:[{createdAt:'desc'},{rank:'asc'}]})
 const selected=await prisma.recommendation.findFirst({where:{sessionId:session.id,programId:data.programId,batchId:latestRecommendation?.batchId||'none'},include:{program:{include:{institution:true,specialty:true}}}})
 if(!selected||!selected.program.isActive||!isCurrentBSTProgram(selected.program))throw bad(400,'Test tavsiyalaridan yo‘nalishni tanlang')
 try{
  const matchedGroupId=(JSON.parse(selected.explanationJson) as {matchedGroupId?:string|null}).matchedGroupId||null
  const group=matchedGroupId?await prisma.studyGroup.findFirst({where:{id:matchedGroupId,programId:data.programId,isActive:true}}):null
  const appRow=await prisma.admissionApplication.create({data:{userId:user.id,sessionId:session.id,programId:data.programId,groupId:group?.id||null,fullName:data.fullName,birthDate:dob,school:data.school,schoolStatus:data.schoolStatus,consent:true}})
  // Saving the application must not depend on Telegram availability.
  if(user.telegramId){try{await prisma.telegramApplicationNotice.create({data:{applicationId:appRow.id,telegramId:user.telegramId}})}catch(error){console.error('Telegram notice queue failed',error)}}
  res.status(201).json({ok:true,id:appRow.id,status:appRow.status})
 }catch(err){
  if(err instanceof Prisma.PrismaClientKnownRequestError&&err.code==='P2002'){
   const existing=await prisma.admissionApplication.findUnique({where:{sessionId:session.id}})
   if(existing){res.json({ok:true,id:existing.id,status:existing.status,alreadySubmitted:true});return}
  }
  throw err
 }
}))
app.get('/api/admissions/by-session/:sessionId',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const application=await prisma.admissionApplication.findFirst({where:{sessionId:req.params.sessionId,userId:user.id},select:{id:true,programId:true,status:true,createdAt:true}})
 res.json({application})
}))


// Admin endpoints; ALL writes are server-authorized and audited.
app.get('/api/admin/dashboard',asyncRoute(async(req,res)=>{
 requireAdmin(req)
 const [completed,consultations,applications,users,programs,top]=await Promise.all([
  prisma.testSession.count({where:{completedAt:{not:null}}}),prisma.consultationRequest.count(),prisma.admissionApplication.count(),prisma.user.count(),prisma.educationProgram.count(),
  prisma.recommendation.groupBy({by:['programId'],_count:{programId:true},orderBy:{_count:{programId:'desc'}},take:5})
 ])
 const programIds=top.map(v=>v.programId)
 const names=await prisma.educationProgram.findMany({where:{id:{in:programIds}}})
 res.json({completed,consultations,applications,users,programs,top:top.map(x=>({name:names.find(p=>p.id===x.programId)?.nameUz||'—',count:x._count.programId}))})
}))
app.get('/api/admin/consultations',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({consultations:await prisma.consultationRequest.findMany({orderBy:{createdAt:'desc'},take:100})})}))
app.get('/api/admin/admissions',asyncRoute(async(req,res)=>{
 requireAdmin(req)
 const applications=await prisma.admissionApplication.findMany({orderBy:{createdAt:'desc'},take:200,select:{
  id:true,fullName:true,birthDate:true,school:true,schoolStatus:true,consent:true,status:true,createdAt:true,
  user:{select:{phone:true}},program:{select:{nameUz:true,nameRu:true,eligibleAfter:true}},group:{select:{name:true,schedule:true}}
 }})
 res.json({applications})
}))
app.patch('/api/admin/admissions/:id',asyncRoute(async(req,res)=>{
 const actor=requireAdmin(req)
 const {status}=z.object({status:z.enum(['new','in_progress','closed'])}).parse(req.body)
 const row=await auditedD1Write(workerEnv.DB,actor.id,`admission:${status}`,'AdmissionApplication',{where:{id:req.params.id},data:{status}},id=>prisma.admissionApplication.findUniqueOrThrow({where:{id}}))
 res.json({application:{id:row.id,status:row.status}})
}))

app.patch('/api/admin/consultations/:id',asyncRoute(async(req,res)=>{const u=requireAdmin(req);const {status}=z.object({status:z.enum(['new','in_progress','closed'])}).parse(req.body);const row=await auditedD1Write(workerEnv.DB,u.id,`consultation:${status}`,'ConsultationRequest',{where:{id:req.params.id},data:{status}},id=>prisma.consultationRequest.findUniqueOrThrow({where:{id}}));res.json({consultation:row})}))
app.get('/api/admin/questions',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({questions:await prisma.question.findMany({where:{testVersion:{isPublished:true}},include:{options:true},orderBy:{position:'asc'}})})}))
app.patch('/api/admin/questions/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({promptRu:z.string().min(5).optional(),promptUz:z.string().min(5).optional(),isRequired:z.boolean().optional()}).parse(req.body)
 const q=await auditedD1Write(workerEnv.DB,u.id,'question:update','Question',{where:{id:req.params.id},data},id=>prisma.question.findUniqueOrThrow({where:{id}}));res.json({question:q})
}))
app.get('/api/admin/institutions',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({institutions:await prisma.institution.findMany({orderBy:{nameRu:'asc'}})})}))
app.post('/api/admin/institutions',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2),nameUz:z.string().min(2),city:z.string().min(2),type:z.enum(['UNIVERSITY','TECHNIKUM','COLLEGE']),descriptionRu:z.string().default(''),descriptionUz:z.string().default('')}).parse(req.body)
 const row=await auditedD1Write(workerEnv.DB,u.id,'institution:create','Institution',{data:{...data,status:'DRAFT'}},id=>prisma.institution.findUniqueOrThrow({where:{id}}));res.status(201).json({institution:row})
}))
app.patch('/api/admin/institutions/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2).optional(),nameUz:z.string().min(2).optional(),city:z.string().min(2).optional(),descriptionRu:z.string().optional(),descriptionUz:z.string().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional()}).parse(req.body)
 const row=await auditedD1Write(workerEnv.DB,u.id,'institution:update','Institution',{where:{id:req.params.id},data:{...data,...(data.status==='VERIFIED'?{lastVerifiedAt:new Date()}:{})}},id=>prisma.institution.findUniqueOrThrow({where:{id}}));res.json({institution:row})
}))
app.get('/api/admin/programs',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({programs:await prisma.educationProgram.findMany({include:{institution:true,specialty:true},orderBy:{nameRu:'asc'}})})}))
app.post('/api/admin/programs',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({institutionId:z.string(),specialtyId:z.string(),nameRu:z.string().min(2),nameUz:z.string().min(2),eligibleAfter:z.enum(['NINE','ELEVEN','BOTH']),language:z.enum(['uz','ru']),duration:z.string().optional(),mode:z.string().default('day')}).parse(req.body)
 const row=await auditedD1Write(workerEnv.DB,u.id,'program:create','EducationProgram',{data:{...data,status:'DRAFT',isActive:false}},id=>prisma.educationProgram.findUniqueOrThrow({where:{id}}));res.status(201).json({program:row})
}))
app.patch('/api/admin/programs/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2).optional(),nameUz:z.string().min(2).optional(),eligibleAfter:z.enum(['NINE','ELEVEN','BOTH']).optional(),language:z.enum(['uz','ru']).optional(),isActive:z.boolean().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional(),admissionDetails:z.string().nullable().optional()}).parse(req.body)
 const row=await auditedD1Write(workerEnv.DB,u.id,'program:update','EducationProgram',{where:{id:req.params.id},data:{...data,...(data.status==='VERIFIED'?{lastVerifiedAt:new Date()}:{})}},id=>prisma.educationProgram.findUniqueOrThrow({where:{id}}));res.json({program:row})
}))
app.get('/api/admin/groups',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({groups:await prisma.studyGroup.findMany({include:{program:true}})})}))
app.post('/api/admin/groups',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({programId:z.string(),name:z.string().min(2),language:z.enum(['uz','ru']),schedule:z.string().optional(),seats:z.number().int().nonnegative().nullable().optional()}).parse(req.body)
 const row=await auditedD1Write(workerEnv.DB,u.id,'group:create','StudyGroup',{data:{...data,status:'DRAFT',isActive:false}},id=>prisma.studyGroup.findUniqueOrThrow({where:{id}}));res.status(201).json({group:row})
}))
app.patch('/api/admin/groups/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({name:z.string().optional(),language:z.enum(['uz','ru']).optional(),schedule:z.string().nullable().optional(),seats:z.number().int().nonnegative().nullable().optional(),isActive:z.boolean().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional()}).parse(req.body)
 const row=await auditedD1Write(workerEnv.DB,u.id,'group:update','StudyGroup',{where:{id:req.params.id},data},id=>prisma.studyGroup.findUniqueOrThrow({where:{id}}));res.json({group:row})
}))
// ================= Cloudflare Access admin API =================
// Never trust a user-submitted email/header. Validate Cloudflare Access JWT with
// the team's public JWKS *and* an explicit admin-email allowlist.
let accessKeys: {keys: {kid:string;kty:string;n:string;e:string}[];until:number} | null=null
function b64(value:string){return Buffer.from(value.replace(/-/g,'+').replace(/_/g,'/'),'base64')}
type AdminServiceIdentity = {username: 'admin'|'director', role: 'admin'|'director'}
function adminServiceIdentity(req:R):AdminServiceIdentity|null {
 const token=String(req.header('x-bst-admin-token')||'')
 if(!token)return null
 const secret=String(workerEnv.ADMIN_SERVICE_SECRET||'')
 if(secret.length<32)throw bad(503,'Admin service secret is not configured')
 let payload:any
 try {
  payload=verify(token,secret,{algorithms:['HS256'],audience:'bst-navigator',issuer:'bst-navigator-admin',clockTolerance:5})
 } catch {throw bad(401,'Invalid admin service token')}
 if(!payload||!['admin','director'].includes(payload.sub)||payload.role!==payload.sub||!Number.isInteger(payload.iat)||!Number.isInteger(payload.exp)||payload.exp-payload.iat>90)throw bad(401,'Invalid admin service identity')
 return {username:payload.sub,role:payload.role}
}
async function cfIdentity(req:R):Promise<string>{
 const staff=adminServiceIdentity(req)
 if(staff)return `bst-${staff.username}@auth.invalid`
 const team=String(workerEnv.CF_ACCESS_TEAM_DOMAIN||'').replace(/^https?:\/\//,'').replace(/\/$/,'')
 const aud=String(workerEnv.CF_ACCESS_AUD||'')
 const allowed=String(workerEnv.CF_ADMIN_EMAILS||'').split(',').map((s:string)=>s.toLowerCase().trim()).filter(Boolean)
 if(!/^[-a-z0-9]+\.cloudflareaccess\.com$/.test(team)||!aud||!allowed.length)throw bad(503,'Cloudflare Access admin protection is not configured')
 const jwt=String(req.header('Cf-Access-Jwt-Assertion')||req.cookies?.CF_Authorization||'')
 const segments=jwt.split('.')
 if(segments.length!==3)throw bad(401,'Cloudflare Access sign-in required')
 let head:any,payload:any
 try{head=JSON.parse(b64(segments[0]).toString('utf8'));payload=JSON.parse(b64(segments[1]).toString('utf8'))}catch{throw bad(401,'Invalid Cloudflare Access token')}
 const now=Math.floor(Date.now()/1000)
 if(head.alg!=='RS256'||!head.kid||!Number.isInteger(payload.exp)||payload.exp<=now||
    payload.nbf>now+60||payload.iss!==`https://${team}`||
    !(Array.isArray(payload.aud)?payload.aud.includes(aud):payload.aud===aud)||
    typeof payload.email!=='string'||!allowed.includes(payload.email.toLowerCase()))throw bad(403,'Admin access denied')
 if(!accessKeys||accessKeys.until<Date.now()){
  const response=await fetch(`https://${team}/cdn-cgi/access/certs`,{signal:AbortSignal.timeout(8000)})
  if(!response.ok)throw bad(503,'Cloudflare Access keys unavailable')
  const data=await response.json() as {keys:{kid:string;kty:string;n:string;e:string}[]}
  accessKeys={keys:data.keys,until:Date.now()+5*60_000}
 }
 const jwk=accessKeys.keys.find(k=>k.kid===head.kid&&k.kty==='RSA')
 if(!jwk)throw bad(401,'Cloudflare Access key mismatch')
 const key=createPublicKey({key:{kty:'RSA',n:jwk.n,e:jwk.e},format:'jwk'} as any)
 const verifier=createVerify('RSA-SHA256')
 verifier.update(`${segments[0]}.${segments[1]}`);verifier.end()
 if(!verifier.verify(key,b64(segments[2])))throw bad(401,'Invalid Cloudflare Access signature')
 return payload.email.toLowerCase()
}
async function adminActor(req:R){
 const staff=adminServiceIdentity(req)
 if(staff && staff.role!=='admin')throw bad(403,'Only the administrator can modify data')
 const email=await cfIdentity(req)
 const existing=await prisma.user.findUnique({where:{email}})
 if(existing){if(existing.role!=='admin')throw bad(403,'Admin account role mismatch');return existing}
 return prisma.user.create({data:{email,role:'admin'}})
}
// The admin frontend consumes actual database rows, not demo users.
app.get('/api/cf-admin/overview',asyncRoute(async(req,res)=>{
 await cfIdentity(req)
 const [sessions,applications,users,programs,totalUsers,totalSessions,totalCompleted,totalApplications,totalPrograms]=await Promise.all([
  prisma.testSession.findMany({orderBy:{createdAt:'desc'},take:300,include:{user:{select:{id:true,phone:true}},recommendations:{orderBy:{rank:'asc'},include:{program:{select:{nameUz:true}}}},application:{select:{fullName:true,group:{select:{name:true}}}}}}),
  prisma.admissionApplication.findMany({orderBy:{createdAt:'desc'},take:200,include:{program:{select:{nameUz:true}},group:{select:{name:true}},user:{select:{phone:true}}}}),
  prisma.user.findMany({orderBy:{createdAt:'desc'},take:300,select:{id:true,email:true,phone:true,role:true,createdAt:true,telegramId:true}}),
  prisma.educationProgram.findMany({where:{isActive:true},select:{id:true,nameUz:true}}),
  prisma.user.count(),prisma.testSession.count(),prisma.testSession.count({where:{completedAt:{not:null}}}),
  prisma.admissionApplication.count(),prisma.educationProgram.count({where:{isActive:true}})
 ])
 const students=sessions.map((s,i)=>({id:i+1,reference:s.id,
  name:s.application?.fullName||s.nickname||(s.user?.phone?`O‘quvchi •••${s.user.phone.slice(-4)}`:'Mehmon'),
  grade:s.grade,group:s.application?.group?.name||'—',status:s.completedAt?'Active':'Needs attention',tests:s.completedAt?1:0,
  direction:s.recommendations[0]?.program.nameUz||'—',email:s.user?.phone||'—'}))
 const results=sessions.map((s,i)=>({id:i+1,reference:s.id,student:s.application?.fullName||s.nickname||(s.user?.phone?`O‘quvchi •••${s.user.phone.slice(-4)}`:'Mehmon'),grade:s.grade,
  test:'BST Career DNA',score:s.recommendations[0]?.score||0,date:s.createdAt.toISOString().slice(0,10),direction:s.recommendations[0]?.program.nameUz||'—',status:s.completedAt?'Completed':'In progress'}))
 res.json({students,results,users:users.map(u=>({...u,telegramId:undefined})),applications:applications.map(a=>({id:a.id,fullName:a.fullName,birthDate:a.birthDate.toISOString().slice(0,10),school:a.school,schoolStatus:a.schoolStatus,status:a.status,createdAt:a.createdAt.toISOString(),phone:a.user.phone,programName:a.program.nameUz,groupName:a.group?.name||null})),
  counts:{users:totalUsers,sessions:totalSessions,completed:totalCompleted,applications:totalApplications,programs:totalPrograms}})
}))
app.patch('/api/cf-admin/admissions/:id',asyncRoute(async(req,res)=>{
 const actor=await adminActor(req)
 const {status}=z.object({status:z.enum(['new','in_progress','closed'])}).parse(req.body)
 const result=await auditedD1Write(workerEnv.DB,actor.id,`admission:${status}`,'AdmissionApplication',{where:{id:req.params.id},data:{status}},id=>prisma.admissionApplication.findUniqueOrThrow({where:{id}}))
 res.json({application:{id:result.id,status:result.status}})
}))
app.get('/api/directions',asyncRoute(async(req,res)=>{
 await cfIdentity(req)
 const rows=await prisma.adminDirection.findMany({orderBy:{id:'asc'}})
 res.json(rows)
}))
app.post('/api/directions',asyncRoute(async(req,res)=>{
 await adminActor(req)
 // Only eight verified tracks can be published without also defining a test
 // dimension profile, grade of admission and study group. Never silently add
 // new published programs from a partial admin form.
 throw bad(422,'Yangi yo‘nalish qo‘shish uchun qabul sinfi va test profilini tasdiqlang. Mavjud 8 yo‘nalishni tahrirlash mumkin.')
}))
app.patch('/api/directions/:id',asyncRoute(async(req,res)=>{
 const actor=await adminActor(req)
 const {name,code,description,durationYears,educationForm,status}=z.object({name:z.string().min(2).max(150),code:z.string().min(2).max(40),description:z.string().nullable().optional(),durationYears:z.number().int().min(1).max(5),educationForm:z.enum(['kunduzgi','dual','kechki','sirtqi']),status:z.enum(['active','inactive'])}).parse(req.body)
 const before=await prisma.adminDirection.findUnique({where:{id:z.coerce.number().int().positive().max(2147483647).parse(req.params.id)}})
 if(!before)throw bad(404,'Yo‘nalish topilmadi')
 // Updates are soft; existing recommendation records remain valid.
 const program=await prisma.educationProgram.findUnique({where:{id:before.programId}})
 if(!program)throw bad(404,'Program not found')
 if(!['kunduzgi','dual'].includes(educationForm))throw bad(422,'BST dasturlari uchun hozir faqat kunduzgi/dual tasdiqlangan')
 const now=new Date().toISOString(),active=status==='active'?1:0
 await workerEnv.DB.batch([
  workerEnv.DB.prepare('UPDATE EducationProgram SET nameUz=?,nameRu=?,isActive=?,duration=?,admissionDetails=? WHERE id=?')
   .bind(name,name,active,durationYears+' yil',educationForm==='dual'?'Kunduzgi · Dual ta’lim':'Kunduzgi',before.programId),
  workerEnv.DB.prepare('UPDATE StudyGroup SET isActive=?,updatedAt=? WHERE programId=?').bind(active,now,before.programId),
  workerEnv.DB.prepare('UPDATE AdminDirection SET name=?,code=?,description=?,durationYears=?,educationForm=?,status=?,updatedAt=? WHERE id=?')
   .bind(name,code,description===undefined?before.description:description,durationYears,educationForm,status,now,before.id),
  auditStatement(workerEnv.DB,actor.id,'direction:update',before.programId)
 ])
 const updated=await prisma.adminDirection.findUniqueOrThrow({where:{id:before.id}})
 res.json(updated)
}))
app.delete('/api/directions/:id',asyncRoute(async(req,res)=>{
 const actor=await adminActor(req)
 const before=await prisma.adminDirection.findUnique({where:{id:z.coerce.number().int().positive().max(2147483647).parse(req.params.id)}})
 if(!before)throw bad(404,'Yo‘nalish topilmadi')
 const now=new Date().toISOString()
 await workerEnv.DB.batch([
  workerEnv.DB.prepare('UPDATE EducationProgram SET isActive=0 WHERE id=?').bind(before.programId),
  workerEnv.DB.prepare('UPDATE StudyGroup SET isActive=0,updatedAt=? WHERE programId=?').bind(now,before.programId),
  workerEnv.DB.prepare("UPDATE AdminDirection SET status='inactive',updatedAt=? WHERE id=?").bind(now,before.id),
  auditStatement(workerEnv.DB,actor.id,'direction:deactivate',before.programId)
 ])
 res.status(204).end()
}))

// ================= Telegram webhook: no persistent Python process required =================
// The legacy Python bot's menu is ported here. The Cloudflare webhook now
// verifies contact ownership directly; website sign-in codes go to Telegram.
type TelegramLang = 'uz'|'ru'|'en'
type TelegramMenuAction = 'test'|'programs'|'about'|'admission'|'news'|'resources'|'admin'|'language'
const telegramActionNames: TelegramMenuAction[] = ['test','programs','about','admission','news','resources','admin','language']
const telegramChoiceMap = BST_BOT_LANG_CHOICES as Record<string,TelegramLang>
const telegramMenu = BST_BOT_MENU as Record<TelegramLang,readonly string[]>
const telegramText = BST_BOT_UI as Record<TelegramLang,Record<string,string>>
const telegramHtml = (s:string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
function mainTelegramKeyboard(lang:TelegramLang,id:string){
 const keys=telegramMenu[lang]
 // Telegram's ordinary reply keyboard does not support URL buttons. Use
 // an inline URL button instead of web_app: one tap opens the normal website.
 // Other menu sections use callbacks and remain inside the Telegram chat.
 return {inline_keyboard:[
  [{text:keys[0],url:bstTgLink('site',id,lang)},{text:keys[1],callback_data:`bst-menu:${lang}:programs`}],
  [{text:keys[2],callback_data:`bst-menu:${lang}:about`},{text:keys[3],callback_data:`bst-menu:${lang}:admission`}],
  [{text:keys[4],callback_data:`bst-menu:${lang}:news`},{text:keys[5],callback_data:`bst-menu:${lang}:resources`}],
  [{text:keys[6],url:bstTgLink('support',id,lang)},{text:keys[7],callback_data:`bst-menu:${lang}:language`}]
 ]}
}
function contactTelegramKeyboard(lang:TelegramLang){
 // No "Main menu" button before the visitor shares their own contact.
 return {keyboard:[[{text:telegramText[lang].phone_button,request_contact:true}]],resize_keyboard:true,one_time_keyboard:true}
}
function languageTelegramKeyboard(){
 return {keyboard:Object.keys(telegramChoiceMap).map(text=>[{text}]),resize_keyboard:true,one_time_keyboard:true}
}
function telegramSelectAction(text:string):{action:TelegramMenuAction,lang:TelegramLang}|null{
 for(const lang of ['uz','ru','en'] as const){
  const pos=telegramMenu[lang].indexOf(text)
  if(pos!==-1)return {action:telegramActionNames[pos],lang}
 }
 if(text==='📚 Yo‘nalishlar')return {action:'programs',lang:'uz'} // Previous Cloudflare button
 if(text==='🔄 Yangi test havolasi')return {action:'test',lang:'uz'}
 return null
}
async function telegramLanguage(id:string):Promise<TelegramLang>{
 // Store preferences independently of User: the visitor may not have shared
 // their contact yet. If migration is pending, core OTP still works in Uzbek.
 try{
  const preference=await workerEnv.DB.prepare('SELECT language FROM TelegramBotPreference WHERE telegramId = ?').bind(id).first<{language:string}>()
  if(preference?.language==='ru'||preference?.language==='en')return preference.language
 }catch(e){console.warn('Telegram language preference unavailable',e instanceof Error?e.message:'unknown')}
 return 'uz'
}
async function saveTelegramLanguage(id:string,lang:TelegramLang):Promise<void>{
 try{
  await workerEnv.DB.prepare('INSERT INTO TelegramBotPreference (telegramId,language) VALUES (?,?) ON CONFLICT(telegramId) DO UPDATE SET language=excluded.language').bind(id,lang).run()
 }catch(e){console.warn('Telegram language preference unavailable',e instanceof Error?e.message:'unknown')}
}

async function telegramSend(
  chatId: string,
  text: string,
  reply_markup?: any,
  html = false
) {
  const token = String(workerEnv.TELEGRAM_BOT_TOKEN || '');

  if (!/^\d+:[\w-]{30,}$/.test(token)) {
    console.error('TELEGRAM_BOT_TOKEN missing or invalid format');
    throw new Error('Telegram token not configured');
  }

  const result = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        ...(html ? { parse_mode: 'HTML' } : {}),
        ...(reply_markup ? { reply_markup } : {})
      })
    }
  );

  if (!result.ok) {
    const response = await result.json().catch(() => null) as
      | { error_code?: number; description?: string }
      | null;

    console.error('Telegram sendMessage failed', {
      status: result.status,
      code: response?.error_code,
      description: response?.description
    });

    throw new Error(`Telegram API response ${result.status}`);
  }
}


// Telegram requires callback queries to be answered separately from sendMessage.
// A missing callback acknowledgement leaves the menu's loading spinner running.
async function telegramAnswerCallback(callbackId:string):Promise<void>{
 const token=String(workerEnv.TELEGRAM_BOT_TOKEN||'')
 if(!/^\d+:[\w-]{30,}$/.test(token))throw new Error('Telegram token not configured')
 const result=await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`,{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({callback_query_id:callbackId})
 })
 if(!result.ok){
  const response=await result.json().catch(()=>null) as {error_code?:number;description?:string}|null
  console.warn('Telegram answerCallbackQuery failed',{
   status:result.status,code:response?.error_code,description:response?.description
  })
 }
}

async function telegramProgramCatalog(chat:string,lang:TelegramLang,id:string){
 const words=telegramText[lang]
 let records: {nameUz:string;nameRu:string;eligibleAfter:string;admissionDetails:string|null}[]=[]
 try{
  records=await prisma.educationProgram.findMany({where:{isActive:true},select:{nameUz:true,nameRu:true,eligibleAfter:true,admissionDetails:true},orderBy:{nameUz:'asc'}})
 }catch(error){
  // Built-in catalog remains available while the D1 query is unavailable.
  console.error('Telegram program lookup failed',error instanceof Error?error.name:'unknown')
 }
 const programs=records.length?records.map(p=>{
  const fromOriginal=BST_BOT_PROGRAMS.find(old=>old[3]===p.nameUz)
  const grade=p.eligibleAfter==='NINE'?9:p.eligibleAfter==='ELEVEN'?11:(fromOriginal?.[1]||9)
  const dual=(p.admissionDetails||'').toLowerCase().includes('dual')||Boolean(fromOriginal?.[2])
  const name=lang==='ru'?p.nameRu:lang==='en'?(fromOriginal?.[5]||p.nameUz):p.nameUz
  return {emoji:fromOriginal?.[0]||'🎓',grade,dual,name}
 }):BST_BOT_PROGRAMS.map(p=>({emoji:p[0],grade:p[1],dual:p[2],name:p[lang==='ru'?4:lang==='en'?5:3]}))
 const parts=programs.map((p,i)=>{
  const group=words[p.grade===9?'grade_nine':'grade_eleven']
  return `${i+1}. ${p.emoji} <b>${telegramHtml(String(p.name))}</b>\n${group}${p.dual?words.dual:''}`
 })
 const header=records.length?words.programs:words.programs
 await telegramSend(chat,header+parts.join('\n\n'),mainTelegramKeyboard(lang,id),true)
}
function telegramTestLink(lang:TelegramLang){
 // Always open the public custom domain from the Telegram bot.
 // Keep the chosen language and open an ordinary website, not Telegram WebApp.
 return `https://soliqtexnikum.uz/?lang=${lang}`
}
async function sendTelegramTest(chat:string,id:string,lang:TelegramLang){
 const user=await prisma.user.findUnique({where:{telegramId:id}})
 if(!user?.phoneVerifiedAt||!user.phone){await telegramSend(chat,telegramText[lang].contact_first,contactTelegramKeyboard(lang));return}
 studentOnly(user)
 await telegramSend(chat,telegramText[lang].test_hint,{inline_keyboard:[[{text:telegramText[lang].test_button,url:bstTgLink('site',id,lang)}]]})
}
app.post('/api/telegram/webhook',asyncRoute(async(req,res)=>{
 const configured=String(workerEnv.TELEGRAM_WEBHOOK_SECRET||'')
 const secret=req.header('X-Telegram-Bot-Api-Secret-Token')||''
 if(!configured||configured.length<20||!timingSafeEqual(createHash('sha256').update(secret).digest(),createHash('sha256').update(configured).digest()))throw bad(401,'Telegram webhook unauthorized')
 const update=req.body
 const updateId=z.number().int().nonnegative().parse(update?.update_id)
 const now=Date.now(),claim=randomUUID()
 const result=await workerEnv.DB.prepare(`INSERT INTO TelegramWebhookReceipt(updateId,expiresAt,state,claimToken,claimedUntil)
  VALUES (?,?,'processing',?,?) ON CONFLICT(updateId) DO UPDATE SET claimToken=excluded.claimToken,claimedUntil=excluded.claimedUntil,
  state='processing',expiresAt=excluded.expiresAt WHERE expiresAt<=? OR (state='processing' AND claimedUntil<=?)`)
  .bind(updateId,now+86400000,claim,now+60000,now,now).run()
 if(!result.meta.changes){
  const state=await workerEnv.DB.prepare('SELECT state FROM TelegramWebhookReceipt WHERE updateId=?').bind(updateId).first('state')
  if(state!=='done')throw bad(503,'Update in progress')
  res.json({ok:true,duplicate:true});return
 }
 try{
  await processTelegramUpdate(update)
  await workerEnv.DB.prepare("UPDATE TelegramWebhookReceipt SET state='done' WHERE updateId=? AND claimToken=?").bind(updateId,claim).run()
 }catch(error){
  await workerEnv.DB.prepare('DELETE FROM TelegramWebhookReceipt WHERE updateId=? AND claimToken=?').bind(updateId,claim).run()
  throw error
 }
 res.json({ok:true})
}))
async function processTelegramUpdate(update:any):Promise<void>{
 const callback=update?.callback_query
 const message=update?.message ?? callback?.message
 const sender=update?.message?.from ?? callback?.from
 if(!message||!sender?.id||!message?.chat?.id){return}
 // Telegram contact/OTP is private to the student: do not respond in group chats.
 if(message.chat.type!=='private'){return}
 const id=String(sender.id),chat=String(message.chat.id),text=callback?'':String(message.text||'').trim()
 // Acknowledge callback and route every menu category as an ordinary action.
 let callbackAction:TelegramMenuAction|null=null
 let callbackLang:TelegramLang|null=null
 if(callback){
  try{await telegramAnswerCallback(String(callback.id))}catch(e){console.warn('Telegram callback acknowledgement failed',e instanceof Error?e.name:'unknown')}
  const raw=String(callback.data||'')
  if(!raw.startsWith('bst-menu:'))return
  const parts=raw.split(':')
  if(parts.length===3 && ['uz','ru','en'].includes(parts[1]))callbackLang=parts[1] as TelegramLang
  const candidate=(callbackLang?parts[2]:parts[1]) as TelegramMenuAction
  // Old buttons without embedded language continue to work as before.
  if(!telegramActionNames.includes(candidate))return
  callbackAction=candidate
  console.info('Telegram menu callback received',{action:candidate,lang:callbackLang||'saved'})
 }
 const languageChoice=telegramChoiceMap[text]
 let lang=callbackLang||await telegramLanguage(id)
 if(text==='/start'){
  await bstTgUpdateEvent(update,id,'start',sender)
  // Always let visitors choose their language before showing a contact request or menu.
  await telegramSend(chat,telegramText[lang].choose_language,languageTelegramKeyboard())
  return
 }
 if(languageChoice){
  await bstTgUpdateEvent(update,id,"language_"+languageChoice,sender)
  lang=languageChoice
  await saveTelegramLanguage(id,lang)
  // Returning verified users see the inline main menu; its URL button goes
  // straight to the website, not the Telegram Mini App environment.
  const verifiedUser=await prisma.user.findUnique({where:{telegramId:id},select:{phone:true,phoneVerifiedAt:true}})
  if(verifiedUser?.phone&&verifiedUser.phoneVerifiedAt){
   await telegramSend(chat,telegramText[lang].menu,mainTelegramKeyboard(lang,id))
  }else{
   await telegramSend(chat,telegramText[lang].welcome,contactTelegramKeyboard(lang),true)
  }
  return
 }
 const selection=callbackAction?{action:callbackAction,lang}:telegramSelectAction(text)
 if(selection)await bstTgUpdateEvent(update,id,'menu_'+selection.action,sender)
 else if(text==='/test')await bstTgUpdateEvent(update,id,'menu_test',sender)
 else if(text==='/menu')await bstTgUpdateEvent(update,id,'menu_opened',sender)
 if(selection&&selection.lang!==lang){
  lang=selection.lang
  await saveTelegramLanguage(id,lang)
 }
 if(text==='/menu'||/^🏠 (Asosiy menyu|Главное меню|Main menu)$/.test(text)){
  await telegramSend(chat,telegramText[lang].menu,mainTelegramKeyboard(lang,id))
 }else if(text==='/language'||selection?.action==='language'){
  await telegramSend(chat,telegramText[lang].choose_language,languageTelegramKeyboard())
 }else if(message.contact){
  // Existing OTP flow: verify the sender owns the phone number.
  if(String(message.contact.user_id||'')!==id){await telegramSend(chat,telegramText[lang].bad_phone,contactTelegramKeyboard(lang));return}
  let phone=String(message.contact.phone_number||'').replace(/[^\d]/g,'')
  if(phone.length===9)phone='998'+phone
  if(!/^998\d{9}$/.test(phone)){await telegramSend(chat,telegramText[lang].bad_phone,contactTelegramKeyboard(lang));return}
  try{
   // Telegram supplies the logged-in user's own phone contact and user_id.
   await verifyTelegramOwnContact(id,'+'+phone)
   await bstTgUpdateEvent(update,id,'contact_shared',sender)
   // The permanent menu is the only response after contact verification.
   // Its "Start test" URL button opens the ordinary website directly.
   await telegramSend(chat,telegramText[lang].menu,mainTelegramKeyboard(lang,id))
  }catch(e){
   if((e as {status?:number}).status===403||(e as {status?:number}).status===409)
    await telegramSend(chat,'Bu raqam boshqa profilga bog‘langan. Texnikumga murojaat qiling.')
   else throw e
  }
 }else if(text==='/test'||selection?.action==='test'){
  await sendTelegramTest(chat,id,lang)
 }else if(selection?.action==='programs'){
  await telegramProgramCatalog(chat,lang,id)
 }else if(selection?.action==='about'){
  await telegramSend(chat,telegramText[lang].about,{inline_keyboard:[[{text:'📍 Map / Xarita / Карта',url:'https://yandex.uz/maps/org/buxoro_soliq_texnikumi/120973612275/'}]]},true)
 }else if(selection?.action==='admin'){
  // Support buttons in older messages, which still send callback_data.
  await telegramSend(chat,telegramText[lang].admin,{inline_keyboard:[
   [{text:telegramMenu[lang][6],url:bstTgLink('support',id,lang)}]
  ]})
 }else if(selection?.action==='admission'||selection?.action==='news'||selection?.action==='resources'){
  await telegramSend(chat,telegramText[lang][selection.action],mainTelegramKeyboard(lang,id),selection.action==='admission')
 }else{
  await telegramSend(chat,telegramText[lang].menu,mainTelegramKeyboard(lang,id))
 }

}
// Scheduled dispatch keeps confirmations persistent and avoids polling in Workers.
export async function dispatchTelegramNotices(){
 const now=Date.now()
 await workerEnv.DB.batch([
  workerEnv.DB.prepare('DELETE FROM ApiRateLimit WHERE expiresAt<=?').bind(now),
  workerEnv.DB.prepare('DELETE FROM WebsiteOtpCooldown WHERE issuedAt<=?').bind(now-60000),
  workerEnv.DB.prepare('DELETE FROM TelegramWebhookReceipt WHERE expiresAt<=?').bind(now),
  workerEnv.DB.prepare('DELETE FROM WebsitePhoneOtp WHERE expiresAt<=?').bind(now)
 ])
 if(!workerEnv.TELEGRAM_BOT_TOKEN)return
 await prisma.telegramApplicationNotice.updateMany({where:{status:'sending',attempts:{gte:5},claimedAt:{lt:new Date(Date.now()-300000)}},data:{status:'failed',claimedAt:null,claimToken:null}})
 // Reconcile any application that committed while an outbox write failed.
 const missing=await prisma.admissionApplication.findMany({where:{telegramNotice:null,user:{telegramId:{not:null}}},include:{user:{select:{telegramId:true}}},take:20})
 for(const row of missing)if(row.user.telegramId){
  try{await prisma.telegramApplicationNotice.create({data:{applicationId:row.id,telegramId:row.user.telegramId}})}catch(e){console.error('notice reconcile failed',e instanceof Error?e.message:'unknown')}
 }
 const notices=await prisma.telegramApplicationNotice.findMany({where:{status:'pending',nextAttemptAt:{lte:new Date()},attempts:{lt:5}},take:20,include:{application:{include:{program:true}}}})
 for(const notice of notices){
  const claim=await prisma.telegramApplicationNotice.updateMany({where:{id:notice.id,status:'pending'},data:{status:'sending',attempts:{increment:1},claimedAt:new Date()}})
  if(!claim.count)continue
  try{
   await telegramSend(notice.telegramId,`✅ Arizangiz yuborildi!\n🎓 Yo‘nalish: ${notice.application.program.nameUz}\n🔖 Ariza raqami: ${notice.applicationId}\nTexnikum xodimlari arizani ko‘rib chiqishadi.`)
   await prisma.telegramApplicationNotice.update({where:{id:notice.id},data:{status:'sent',sentAt:new Date()}})
  }catch(e){
   console.error('Telegram confirmation delivery failed',e instanceof Error?e.message:'unknown')
   await prisma.telegramApplicationNotice.update({where:{id:notice.id},data:{status:notice.attempts>=4?'failed':'pending',nextAttemptAt:new Date(Date.now()+60_000*Math.min(32,2**notice.attempts))}})
  }
 }
 // Recover interrupted sends from previous Worker invocations.
 await prisma.telegramApplicationNotice.updateMany({where:{status:'sending',claimedAt:{lt:new Date(Date.now()-5*60_000)},attempts:{lt:5}},data:{status:'pending'}})
}

// BST Telegram analytics restoration (2026-12-03). Isolated from authentication and admissions.
import { createHmac as bstTgHmac } from 'node:crypto';
const bstTgStages:Record<string,string> = {start:'started',contact_shared:'sharedContact',site_link_opened:'clickedSite',site_loaded:'openedSite',registered:'registered',test_started:'startedTest',test_completed:'completedTest'};
const bstTgEvents = new Set([...Object.keys(bstTgStages),'menu_opened','language_uz','language_ru','language_en','menu_test','menu_programs','menu_about','menu_admission','menu_news','menu_resources','menu_admin','menu_language','support_link_opened']);
const bstTgId = (id:unknown) => typeof id === 'string' && /^[0-9]{1,20}$/.test(id);
const bstTgText = (v:unknown) => typeof v === 'string' ? v.slice(0,128) : null;
type TelegramSender = {username?:string; first_name?:string; last_name?:string}
async function recordTelegramActivity(id:string,event:string,key:string,sender:TelegramSender|null=null) {
  if(workerEnv.BST_TELEGRAM_ANALYTICS!=='true')return
  if (!bstTgId(id) || !bstTgEvents.has(event) || typeof key !== 'string' || key.length>200) return;
  const now=Date.now();
  try {
    const db=workerEnv.DB;
    const writes=[db.prepare(`INSERT INTO TelegramBotVisitor(telegramId,username,firstName,lastName,firstSeenAt,lastSeenAt) VALUES (?,?,?,?,?,?)
      ON CONFLICT(telegramId) DO UPDATE SET username=CASE WHEN ? THEN excluded.username ELSE username END,firstName=CASE WHEN ? THEN excluded.firstName ELSE firstName END,lastName=CASE WHEN ? THEN excluded.lastName ELSE lastName END,lastSeenAt=MAX(lastSeenAt,excluded.lastSeenAt) WHERE NOT EXISTS (SELECT 1 FROM TelegramBotActivity WHERE sourceKey=?)`)
      .bind(id,bstTgText(sender?.username),bstTgText(sender?.first_name),bstTgText(sender?.last_name),now,now,Number(!!sender),Number(!!sender),Number(!!sender),key),
      db.prepare('INSERT OR IGNORE INTO TelegramBotActivity(telegramId,event,occurredAt,sourceKey,origin) VALUES (?,?,?,?,\'live\')').bind(id,event,now,key)];
    if(bstTgStages[event]) writes.push(db.prepare('INSERT OR IGNORE INTO TelegramFunnelEvent(telegramId,event,occurredAt) VALUES (?,?,?)').bind(id,bstTgStages[event],now));
    await db.batch(writes);
  } catch { console.warn('Telegram analytics write failed'); } // Never break bot/OTP/test because of analytics.
}
function bstTgUpdateEvent(update:{update_id:number},id:string,event:string,sender:TelegramSender){
  if(!Number.isSafeInteger(update?.update_id))return Promise.resolve();
  return recordTelegramActivity(id,event,`tg:${update.update_id}:${event}`,sender);
}
function bstTgSign(kind:string,id:string,lang:string,nonce:string=randomUUID()) {
  if(!bstTgId(id)||!['uz','ru','en'].includes(lang)||String(jwtSecret||'').length<32)return null;
  const body=Buffer.from(JSON.stringify({kind,id,lang,nonce,exp:Date.now()+7*864e5})).toString('base64url');
  return body+'.'+bstTgHmac('sha256',jwtSecret!).update('bst-tg-analytics-v1:'+body).digest('base64url');
}
function bstTgVerify(token:unknown,kind:string){
  if(workerEnv.BST_TELEGRAM_ANALYTICS!=='true')return null;
  if(typeof token!=='string'||token.length>1024||String(jwtSecret||'').length<32)return null;
  try {
    const [body,signature,...rest]=token.split('.'); if(rest.length||!body||!signature)return null;
    const actual=Buffer.from(signature,'base64url'),expected=bstTgHmac('sha256',jwtSecret!).update('bst-tg-analytics-v1:'+body).digest();
    if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return null;
    const p=JSON.parse(Buffer.from(body,'base64url').toString());
    return p.kind===kind&&bstTgId(p.id)&&['uz','ru','en'].includes(p.lang)&&typeof p.nonce==='string'&&/^[a-f0-9-]{36}$/.test(p.nonce)&&Number.isSafeInteger(p.exp)&&p.exp>Date.now()?p:null;
  }catch{return null;}
}
function bstTgLink(kind:'site'|'support',id:string,lang:TelegramLang){
  if(workerEnv.BST_TELEGRAM_ANALYTICS!=='true')return kind==='site'?telegramTestLink(lang):'https://t.me/SOKXIBOV';
  const token=bstTgSign(kind,id,lang);
  return token?`https://soliqtexnikum.uz/api/telegram/${kind}-link?t=${encodeURIComponent(token)}`:kind==='support'?'https://t.me/SOKXIBOV':`https://soliqtexnikum.uz/?lang=${lang}`;
}
app.get('/api/telegram/site-link',asyncRoute(async(req,res)=>{
  const p=bstTgVerify(req.query.t,'site');
  if(!p)return res.redirect(302,'https://soliqtexnikum.uz/');
  if(req.method==='HEAD')return res.status(204).end();
  await recordTelegramActivity(p.id,'site_link_opened',`site:${p.nonce}`);
  res.cookie('bst_tg_ref',bstTgSign('visit',p.id,p.lang,p.nonce),{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:7*864e5});
  res.redirect(302,`https://soliqtexnikum.uz/?lang=${p.lang}&bst_tg=1`);
}));
app.get('/api/telegram/support-link',asyncRoute(async(req,res)=>{
  const p=bstTgVerify(req.query.t,'support');
  if(p&&req.method!=='HEAD')await recordTelegramActivity(p.id,'support_link_opened',`support:${p.nonce}`);
  res.redirect(302,'https://t.me/SOKXIBOV');
}));
app.post('/api/telegram/site-visit',asyncRoute(async(req,res)=>{
  const p=bstTgVerify(req.cookies?.bst_tg_ref,'visit');
  if(p)await recordTelegramActivity(p.id,'site_loaded',`visit:${p.nonce}`);
  res.status(204).end();
}));
async function bstTgVerifiedStage(userId:string|null,event:string,key:string,req:R){
  try {
    const p=bstTgVerify(req.cookies?.bst_tg_ref,'visit');
    if(!p)return;
    const user=await workerEnv.DB.prepare("SELECT telegramId FROM User WHERE id=? AND role='student' AND phoneVerifiedAt IS NOT NULL AND phone IS NOT NULL").bind(userId).first();
    if(user?.telegramId===p.id)await recordTelegramActivity(p.id,event,key);
  }catch{console.warn('Telegram analytics attribution failed');}
}
function bstTgPeriod(req:R){
  const period=req.query.period??'7d',dur:Record<string,number>={'24h':864e5,'7d':7*864e5,'30d':30*864e5,all:0};
  if(typeof period!=='string'||!Object.hasOwn(dur,period))throw bad(400,'Invalid period');
  return {period,since:period==='all'?0:Date.now()-dur[period]};
}
function bstTgPage(req:R){
  const parse=(v:unknown,def:number,max:number,min:number)=>{if(v===undefined)return def;if(typeof v!=='string'||!/^\d{1,9}$/.test(v)||Number(v)<min||Number(v)>max)throw bad(400,'Invalid pagination');return Number(v);};
  const q=req.query.q??'';if(typeof q!=='string'||q.length>80)throw bad(400,'Invalid search');
  return {offset:parse(req.query.offset,0,100000,0),limit:parse(req.query.limit,20,100,1),q:q.trim().toLowerCase()};
}
function requireTelegramDetailsAccess(req:R,details=false){
  const identity=adminServiceIdentity(req);
  if(!identity)throw bad(401,'Admin service authentication required');
  if(details&&identity?.role==='director')throw bad(403,'Administrator only');
}
const bstTgJoin=` FROM TelegramBotVisitor v LEFT JOIN User u ON u.telegramId=v.telegramId AND u.phoneVerifiedAt IS NOT NULL AND u.role='student' `;
const bstTgPersonFields=`v.telegramId,v.username,v.firstName,v.lastName,u.phone,v.firstSeenAt,v.lastSeenAt,(SELECT MIN(a.occurredAt) FROM TelegramBotActivity a WHERE a.telegramId=v.telegramId AND a.event='start') AS firstStartAt`;
const bstTgSearch=`(?='' OR instr(lower(v.telegramId),?)>0 OR instr(lower(coalesce(v.username,'')),?)>0 OR instr(lower(coalesce(v.firstName,'')||' '||coalesce(v.lastName,'')),?)>0 OR instr(coalesce(u.phone,''),?)>0)`;
const bstTgSearchArgs=(q:string)=>[q,q,q,q,q];
app.get('/api/cf-admin/telegram-stats',asyncRoute(async(req,res)=>{
  requireTelegramDetailsAccess(req);const {period,since}=bstTgPeriod(req);
  const {results}=await workerEnv.DB.prepare('SELECT event,COUNT(*) AS n FROM TelegramFunnelEvent WHERE occurredAt>=? GROUP BY event').bind(since).all<{event:string,n:number}>();
  const counts=Object.fromEntries(Object.values(bstTgStages).map(k=>[k,0]));
  for(const r of results)if(Object.hasOwn(counts,r.event))counts[r.event]=Number(r.n);
  res.json({period,updatedAt:new Date().toISOString(),counts});
}));
app.get('/api/cf-admin/telegram-users',asyncRoute(async(req,res)=>{
  requireTelegramDetailsAccess(req,true);const {period,since}=bstTgPeriod(req),{offset,limit,q}=bstTgPage(req),db=workerEnv.DB;
  const where=` WHERE v.lastSeenAt>=? AND ${bstTgSearch}`, args=[since,...bstTgSearchArgs(q)];
  const [total,rows]=await Promise.all([db.prepare('SELECT COUNT(*) AS n'+bstTgJoin+where).bind(...args).first(),db.prepare('SELECT '+bstTgPersonFields+bstTgJoin+where+' ORDER BY v.lastSeenAt DESC,v.telegramId LIMIT ? OFFSET ?').bind(...args,limit,offset).all()]);
  res.json({period,total:Number(total?.n??0),offset,limit,users:rows.results});
}));
app.get('/api/cf-admin/telegram-activity',asyncRoute(async(req,res)=>{
  requireTelegramDetailsAccess(req,true);const {period,since}=bstTgPeriod(req),{offset,limit,q}=bstTgPage(req),db=workerEnv.DB,event=req.query.event??'';
  if(typeof event!=='string'||(event&&!bstTgEvents.has(event)))throw bad(400,'Invalid event');
  const from=' FROM TelegramBotActivity a JOIN TelegramBotVisitor v ON v.telegramId=a.telegramId LEFT JOIN User u ON u.telegramId=v.telegramId AND u.phoneVerifiedAt IS NOT NULL AND u.role=\'student\' ';
  const base=` WHERE a.occurredAt>=? AND ${bstTgSearch}`,where=base+" AND (?='' OR a.event=?)",args=[since,...bstTgSearchArgs(q)],filtered=[...args,event,event];
  const [total,rows,summary]=await Promise.all([db.prepare('SELECT COUNT(*) AS n'+from+where).bind(...filtered).first(),db.prepare('SELECT a.id,a.telegramId,a.event,a.occurredAt,a.origin,v.username,v.firstName,v.lastName,u.phone'+from+where+' ORDER BY a.occurredAt DESC,a.id DESC LIMIT ? OFFSET ?').bind(...filtered,limit,offset).all(),db.prepare('SELECT a.event,COUNT(*) AS total,COUNT(DISTINCT a.telegramId) AS uniqueUsers'+from+base+' GROUP BY a.event ORDER BY total DESC,a.event').bind(...args).all()]);
  res.json({period,total:Number(total?.n??0),offset,limit,events:rows.results,byEvent:summary.results});
}));
app.get('/api/cf-admin/telegram-users/:id/activity',asyncRoute(async(req,res)=>{
  requireTelegramDetailsAccess(req,true);const id=req.params.id;if(!bstTgId(id))throw bad(400,'Invalid Telegram ID');
  const {period,since}=bstTgPeriod(req),{offset,limit}=bstTgPage(req),db=workerEnv.DB;
  const user=await db.prepare('SELECT '+bstTgPersonFields+bstTgJoin+' WHERE v.telegramId=?').bind(id).first();if(!user)throw bad(404,'Telegram user not found');
  const [total,rows]=await Promise.all([db.prepare('SELECT COUNT(*) AS n FROM TelegramBotActivity WHERE telegramId=? AND occurredAt>=?').bind(id,since).first(),db.prepare('SELECT id,event,occurredAt,origin FROM TelegramBotActivity WHERE telegramId=? AND occurredAt>=? ORDER BY occurredAt DESC,id DESC LIMIT ? OFFSET ?').bind(id,since,limit,offset).all()]);
  res.json({period,total:Number(total?.n??0),offset,limit,user,events:rows.results});
}));
app.get('/api/cf-admin/test-feedback',asyncRoute(async(req,res)=>{
  // Both staff roles may read anonymous ratings, never account identifiers.
  requireTelegramDetailsAccess(req);
  const {offset,limit}=bstTgPage(req);
  const db=workerEnv.DB;
  const [groups,page]=await db.batch<{rating:number,n?:number,createdAt?:number}>([
    db.prepare('SELECT rating,COUNT(*) AS n FROM TestFeedback GROUP BY rating'),
    db.prepare('SELECT rating,createdAt FROM TestFeedback ORDER BY createdAt DESC,sessionId DESC LIMIT ? OFFSET ?').bind(limit,offset)
  ]);
  const counts:Record<number,number>={1:0,2:0,3:0,4:0,5:0};
  for(const row of groups.results)counts[Number(row.rating)]=Number(row.n);
  const total=Object.values(counts).reduce((sum,n)=>sum+n,0);
  const average=total?Object.entries(counts).reduce((sum,[rating,n])=>sum+Number(rating)*n,0)/total:null;
  res.set('Cache-Control','no-store');
  res.json({counts,total,average,offset,limit,reviews:page.results});
}));

app.use((_req,res)=>{res.status(404).json({error:'Sahifa topilmadi'})})
app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{
 if(err instanceof ZodError){res.status(400).json({error:'Ma’lumotlar notögri',details:err.flatten()});return}
 if(err instanceof Prisma.PrismaClientKnownRequestError){res.status(err.code==='P2025'?404:400).json({error:'Ma’lumotlar xatosi: '+err.code});return}
 const e=err as {status?:number,message?:string}
 if(!e.status||e.status>=500)console.error('Worker request failed',res.locals.requestId)
 if(e.status===400 && err instanceof SyntaxError){res.status(400).json({error:'Malformed JSON'});return}
 res.status(e.status||500).json({error:e.status&&e.status<500?e.message:'Server xatosi'})
})

app.listen(3000)
export const expressFetch=httpServerHandler({port:3000})
// Reuse the exact same signed Access-token verifier for the admin SPA assets.
export async function checkAdminAccess(request:globalThis.Request):Promise<void>{
 const cookie=request.headers.get('Cookie')||''
 const jwtCookie=cookie.match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1]||''
 await cfIdentity({header:(k:string)=>request.headers.get(k),cookies:{CF_Authorization:jwtCookie}} as unknown as R)
}
