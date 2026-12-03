import {isPlausibleNickname,isPlausibleFullName,isPlausibleProfileName,normalizePersonName} from '../../../shared/person-name'
import {isKnownSchool} from '../../../shared/bukhara-schools'
import 'dotenv/config'
import express,{type NextFunction,type Request,type Response} from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import {rateLimit} from 'express-rate-limit'
import { Prisma } from '../generated/client/index.js'
import { createPrismaClient } from './database'
import { z,ZodError } from 'zod'
import {randomUUID,randomInt,createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import jwt from 'jsonwebtoken'
const { sign, verify } = jwt
import {DIMENSIONS,calculateCompetencies,calculateTrackAffinities,eligibleForGrade,matchTrackProgram,topStrengths,type Scores} from './common/engine'
import {diagnoseNoRecommendations,studyModeMatches} from '../../../shared/recommendation-availability'

const prisma=createPrismaClient()
const app=express()
const origin=process.env.WEB_ORIGIN||'http://localhost:5173'
const jwtSecret=process.env.JWT_SECRET
if(!jwtSecret||jwtSecret.length<32)throw new Error('Set a sufficiently long JWT_SECRET in apps/api/.env')
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({origin,credentials:true}))
app.use(express.json({limit:'120kb'}))
app.use(cookieParser())
const limiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false})
const authCookie='bst_auth',guestCookie='bst_guest'
type Claims={id:string,role:string,authVersion:2}
type R=Request & {identity?:Claims,guestKey?:string}
const asyncRoute=(fn:(req:R,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{Promise.resolve(fn(req as R,res,next)).catch(next)}
const bad=(code=400,message='Sörov notögri')=>Object.assign(new Error(message),{status:code})
function claim(req:R):Claims|undefined{try{const c=verify(req.cookies[authCookie]||'',jwtSecret!) as Claims;return c.authVersion===2?c:undefined}catch{return undefined}}
app.use((req:Request,res:Response,next:NextFunction)=>{
 const r=req as R; r.identity=claim(r)
 let guest=r.cookies[guestCookie]
 if(typeof guest!=='string'||!(/^[a-f0-9-]{36}$/.test(guest))){
  guest=randomUUID(); res.cookie(guestCookie,guest,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:365*86400_000})
 }
 r.guestKey=guest;next()
})
function requireLogin(req:R){if(!req.identity)throw bad(401,'Avval tizimga kiring');return req.identity}
function requireAdmin(req:R){const id=requireLogin(req);if(!['admin','consultant'].includes(id.role))throw bad(403,'Ruxsat yetarli emas');return id}
function requireSuperAdmin(req:R){const id=requireLogin(req);if(id.role!=='admin')throw bad(403,'Faqat administrator uçun');return id}
function setAuthCookie(res:Response,payload:Claims){const jwt=sign(payload,jwtSecret!,{expiresIn:'7d'});res.cookie(authCookie,jwt,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:7*86400_000})}
async function ownerSession(req:R,id:string){
 const session=await prisma.testSession.findUnique({where:{id}})
 if(!session||!(session.userId && session.userId===req.identity?.id || !session.userId && session.guestKey===req.guestKey))throw bad(404,'Test topilmadi')
 return session
}
function presentProgram(program:any){return {
 ...program,isDemo:program.status==='DEMO'||program.institution?.status==='DEMO',
 ...(program.specialty?{specialty:{...program.specialty,dimensions:JSON.parse(program.specialty.dimensionsJson)}}:{}),
 }}
async function audit(actorId:string,action:string,entityId?:string){await prisma.adminAuditLog.create({data:{actorId,action,entityId}})}

app.get('/api/health',(_req,res)=>res.json({ok:true,engine:'local-1.0',mode:'demo',date:new Date().toISOString()}))

// Telegram bot -> web login handoff. Bot secrets never reach the browser.
// The Telegram adapter must validate contact.user_id === message.from.id.
const bridgeSecret=process.env.BST_BOT_BRIDGE_SECRET
const botIdentity=z.string().regex(/^\d{1,20}$/)
const hashLink=(token:string)=>createHash('sha256').update(token).digest('hex')
function requireBotBridge(req:R){
 if(!bridgeSecret||bridgeSecret.length<32||bridgeSecret.includes('REPLACE_WITH_'))throw bad(503,'Telegram ulanishi sozlanmagan')
 const provided=req.header('x-bst-bot-secret')||''
 const expectedHash=createHash('sha256').update(bridgeSecret).digest()
 const providedHash=createHash('sha256').update(provided).digest()
 if(!timingSafeEqual(expectedHash,providedHash))throw bad(401,'Botga ruxsat yo‘q')
}
// Admins sometimes use their own Telegram number to test the student journey
// while developing locally. Keep their stored staff role, but ONLY permit the
// student handoff from loopback and NEVER in NODE_ENV=production. A Telegram
// handoff always receives a role=student cookie (not an admin cookie).
function studentOnly(u:{role:string},req:R){
 if(u.role==='student')return
 const fromLoopback=/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.ip||'')
 if(process.env.NODE_ENV!=='production'&&fromLoopback&&['admin','consultant'].includes(u.role))return
 throw bad(403,'Telegram arizalari faqat o‘quvchilar uchun')
}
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
  studentOnly(user,allowStaffReq!)
  if(user.telegramId&&user.telegramId!==telegramId)throw bad(409,'Telefon boshqa Telegram profiliga bog‘langan')
 }
 const previous=await prisma.telegramOtpChallenge.findUnique({where:{telegramId}})
 const now=new Date()
 if(previous&&now.getTime()-previous.issuedAt.getTime()<60_000)throw bad(429,'Yangi kodni 60 soniyadan keyin so‘rang')
 if(user)user=await prisma.user.update({where:{id:user.id},data:{telegramId,phoneVerifiedAt:null}})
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
 studentOnly(user,allowStaffReq!)
 await prisma.user.update({where:{id:user.id},data:{phoneVerifiedAt:now}})
 return {token:await issueHandoff(user.id),expiresIn:300}
}
app.post('/api/telegram/bot/contact',limiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const {telegramId,phone}=z.object({telegramId:botIdentity,phone:z.string().regex(/^\+998\d{9}$/)}).parse(req.body)
 const code=await beginTelegramOtp(telegramId,phone,req)
 res.json({ok:true,code,expiresIn:300})
}))
app.post('/api/telegram/bot/otp/verify',limiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const {telegramId,code}=z.object({telegramId:botIdentity,code:telegramOtpCode}).parse(req.body)
 res.json(await verifyTelegramOtp(telegramId,code,req))
}))
app.post('/api/telegram/bot/handoff',limiter,asyncRoute(async(req,res)=>{
 requireBotBridge(req)
 const {telegramId}=z.object({telegramId:botIdentity}).parse(req.body)
 const user=await prisma.user.findUnique({where:{telegramId}})
 if(!user||!user.phone||!user.phoneVerifiedAt)throw bad(401,'Avval Telegram OTP kodini tasdiqlang')
 studentOnly(user,req)
 res.json({token:await issueHandoff(user.id),expiresIn:300})
}))
// Telegram confirmation outbox. The existing aiogram process uses the bridge
// secret to claim and acknowledge messages; the website never sees Telegram IDs.
// A persisted queue survives bot restarts and makes application submission
// independent from Telegram availability.
const noticeLimiter=rateLimit({windowMs:15*60*1000,limit:400,standardHeaders:'draft-7',legacyHeaders:false})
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

app.post('/api/telegram/consume',limiter,asyncRoute(async(req,res)=>{
 const {token}=z.object({token:z.string().min(40).max(100).regex(/^[A-Za-z0-9_-]+$/)}).parse(req.body)
 const now=new Date()
 const key=hashLink(token)
 const ticket=await prisma.telegramLoginTicket.findUnique({where:{tokenHash:key},include:{user:true}})
 if(!ticket||ticket.expiresAt<=now)throw bad(401,'Havola eskirgan. Telegram botdan yangisini oling.')
 studentOnly(ticket.user,req)
 // Single-use claim: a concurrent replay cannot consume the same token twice.
 const consumed=await prisma.telegramLoginTicket.deleteMany({where:{tokenHash:key,expiresAt:{gt:now}}})
 if(consumed.count!==1)throw bad(401,'Havola allaqachon ishlatilgan')
 setAuthCookie(res,{id:ticket.user.id,role:'student',authVersion:2})
 // Do not attach old anonymous tests from shared devices to a Telegram identity.
 res.json({ok:true,user:{id:ticket.user.id,phone:ticket.user.phone,role:'student'}})
}))

// Phone sign-in: one-time code, no email/password. SMS provider deliberately not faked.
// Local demo only: print code to the backend terminal, available on loopback.
type OtpChallenge = {phone:string;digest:Buffer;expiresAt:number;attempts:number}
const otpChallenges = new Map<string,OtpChallenge>()
const lastOtpRequest = new Map<string,number>()
const otpDigest = (id:string,code:string) => createHash('sha256').update(`${id}:${code}:${jwtSecret}`).digest()
const phoneSchema=z.string().regex(/^\+998\d{9}$/,'Raqam +998XXXXXXXXX formatida bölişi kerak')
const devPhoneOtpEnabled=(req:R)=>process.env.NODE_ENV!=='production'&&process.env.BST_DEV_OTP!=='false'&&/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.ip||'')
app.post('/api/auth/phone/request',limiter,asyncRoute(async(req,res)=>{
 const {phone}=z.object({phone:phoneSchema}).parse(req.body)
 if(!devPhoneOtpEnabled(req))throw bad(503,'SMS xizmati sozlanmagan. Lokal rejimdan foydalaning.')
 const now=Date.now()
 for(const [id,c] of otpChallenges)if(c.expiresAt<now)otpChallenges.delete(id)
 const last=lastOtpRequest.get(phone)||0
 if(now-last<60_000)throw bad(429,'Yangi kodni 60 soniyadan keyin sörang')
 const id=randomUUID(), code=String(randomInt(0,1_000_000)).padStart(6,'0')
 otpChallenges.set(id,{phone,digest:otpDigest(id,code),expiresAt:now+5*60_000,attempts:0})
 lastOtpRequest.set(phone,now)
 console.log(`[BST LOCAL OTP] ${phone}: ${code} (5 daqiqa amal qiladi)`)
 res.json({requestId:id,expiresIn:300,delivery:'local-terminal'})
}))
app.post('/api/auth/phone/verify',limiter,asyncRoute(async(req,res)=>{
 const {requestId,code}=z.object({requestId:z.string().uuid(),code:z.string().regex(/^\d{6}$/)}).parse(req.body)
 const c=otpChallenges.get(requestId)
 if(!c||c.expiresAt<Date.now())throw bad(401,'Kodning amal qiliş muddati tugagan. Yangi kod sörang.')
 c.attempts++
 if(c.attempts>5){otpChallenges.delete(requestId);throw bad(429,'Urinışlar soni tügadi. Yangi kod sörang.')}
 if(!timingSafeEqual(c.digest,otpDigest(requestId,code)))throw bad(401,'Tasdiqlaş kodi notögri')
 otpChallenges.delete(requestId)
 let user=await prisma.user.findUnique({where:{phone:c.phone}})
 if(!user)user=await prisma.user.create({data:{phone:c.phone,phoneVerifiedAt:new Date(),role:'student'}})
 else if(!user.phoneVerifiedAt)user=await prisma.user.update({where:{id:user.id},data:{phoneVerifiedAt:new Date()}})
 setAuthCookie(res,{id:user.id,role:user.role,authVersion:2})
 await prisma.testSession.updateMany({where:{guestKey:req.guestKey,userId:null},data:{userId:user.id,guestKey:null}})
 res.json({user:{id:user.id,phone:user.phone,role:user.role}})
}))
// Legacy email/password endpoints deliberately disabled: phone is the only login method.
app.post('/api/auth/login',(_req,res)=>res.status(410).json({error:'Telefon raqami orqali kiring'}))
app.post('/api/auth/register',(_req,res)=>res.status(410).json({error:'Telefon raqami orqali röyxatdan öting'}))
app.post('/api/auth/logout',(_req,res)=>{res.clearCookie(authCookie);res.json({ok:true})})
app.get('/api/auth/me',asyncRoute(async(req,res)=>{
 if(!req.identity){res.json({user:null});return}
 const user=await prisma.user.findUnique({where:{id:req.identity.id},select:{id:true,phone:true,role:true,profile:true}})
 // Return the session's scoped role, not the database's staff role,
 // so a Telegram student session never appears to be an admin session.
 res.json({user:user?{...user,role:req.identity.role}:null})
}))
app.delete('/api/auth/me',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 await prisma.$transaction(async tx=>{
  await tx.testSession.deleteMany({where:{userId:user.id}}) // cascades answers and recommendations
  await tx.consultationRequest.deleteMany({where:{userId:user.id}})
  await tx.learningPath.deleteMany({where:{userId:user.id}})
  await tx.user.delete({where:{id:user.id}}) // cascades profile and saved programs
 })
 res.clearCookie(authCookie);res.json({ok:true})
}))

// Versioned testing
app.get('/api/tests/current',asyncRoute(async(_req,res)=>{
 const test=await prisma.testVersion.findFirst({where:{isPublished:true},orderBy:{version:'desc'},include:{questions:{orderBy:{position:'asc'},include:{options:{orderBy:{position:'asc'}}}}}})
 if(!test)throw bad(503,'Test hali e’lon qilinmagan')
 res.json({version:test.version,id:test.id,sections:['interests','skills','scenarios','preferences','plans'],questions:test.questions.map(({options,...q})=>({...q,options:options.map(({impactJson,...option})=>option)}))})
}))
// Students who started earlier published test versions can continue them.
// Old test versions and answer IDs are preserved by the non-destructive seed.
app.get('/api/tests/versions/:id',asyncRoute(async(req,res)=>{
 const test=await prisma.testVersion.findUnique({where:{id:req.params.id},include:{questions:{orderBy:{position:'asc'},include:{options:{orderBy:{position:'asc'}}}}}})
 if(!test)throw bad(404,'Test versiyasi topilmadi')
 res.json({version:test.version,id:test.id,sections:['interests','skills','scenarios','preferences','plans'],questions:test.questions.map(({options,...q})=>({...q,options:options.map(({impactJson,...o})=>o)}))})
}))
app.post('/api/tests/sessions',asyncRoute(async(req,res)=>{
 const data=z.object({grade:z.number().int().min(5).max(11),nickname:z.string().max(60).refine(isPlausibleNickname,{message:'Enter a plausible name'}).optional(),city:z.string().max(100).optional(),language:z.enum(['uz','ru']).default('uz'),willingToMove:z.boolean().default(false),preferredMode:z.enum(['any','day','dual','evening']).default('any')}).parse(req.body)
 const version=await prisma.testVersion.findFirst({where:{isPublished:true},orderBy:{version:'desc'}})
 if(!version)throw bad(503,'Test hozirça mavjud emas')
 const session=await prisma.testSession.create({data:{...data,testVersionId:version.id,userId:req.identity?.id||null,guestKey:req.identity?null:req.guestKey}})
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
 if(q.kind==='single'&&data.selectedIds.length!==1)throw bad(400,'Bitta javobni tanlang')
 if(!data.selectedIds.every(id=>q.options.some(o=>o.id===id)))throw bad(400,'Javob varianti notögri')
 const a=await prisma.studentAnswer.upsert({where:{sessionId_questionId:{sessionId:session.id,questionId:q.id}},create:{sessionId:session.id,questionId:q.id,selectedIdsJson:JSON.stringify(data.selectedIds)},update:{selectedIdsJson:JSON.stringify(data.selectedIds)}})
 res.json({answer:a})
}))
// Scores are derived from selected answer options, not from recommendation rows.
// Even if no program matches the school grade or mode, the radar remains available.
async function calculateSessionInterestProfile(sessionId:string){
 const answers=await prisma.studentAnswer.findMany({where:{sessionId}})
 const allOptionIds=[...new Set(answers.flatMap(a=>JSON.parse(a.selectedIdsJson) as string[]))]
 const options=await prisma.answerOption.findMany({where:{id:{in:allOptionIds}}})
 const byId=new Map(options.map(o=>[o.id,o]))
 const inputs=answers.map(a=>({options:(JSON.parse(a.selectedIdsJson) as string[]).map(id=>byId.get(id)).filter((v):v is NonNullable<typeof v>=>!!v)}))
 return {profile:calculateCompetencies(inputs),trackAffinities:calculateTrackAffinities(inputs),hasAnswers:inputs.some(a=>a.options.length>0),answeredQuestionIds:new Set(answers.map(a=>a.questionId))}
}
async function diagnoseMissingForSession(session:{grade:number;city:string|null;willingToMove:boolean;preferredMode:string}){
 const programs=await prisma.educationProgram.findMany({where:{isActive:true,status:{in:['VERIFIED','DEMO']},institution:{status:{in:['VERIFIED','DEMO']}}},include:{specialty:true,institution:true}})
 const current=programs.filter(p=>isCurrentBSTProgram(p))
 return diagnoseNoRecommendations(current.map(p=>({eligibleAfter:p.eligibleAfter,city:p.institution.city,mode:p.mode,admissionDetails:p.admissionDetails})),session)
}
async function makeRecommendations(sessionId:string,grade:number,city:string|undefined|null,willingToMove:boolean,language:string,preferredMode:string){
 const questions=await prisma.question.findMany({where:{testVersion:{sessions:{some:{id:sessionId}}}},select:{id:true,isRequired:true}})
 const {profile,trackAffinities,answeredQuestionIds}=await calculateSessionInterestProfile(sessionId)
 const missing=questions.filter(q=>q.isRequired&&!answeredQuestionIds.has(q.id))
 if(missing.length)throw bad(400,`Majburiy savollar töliq javoblanmagan: ${missing.length}`)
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
 return{profile,output,algorithmVersion:'local-3.0.0'}
}
app.post('/api/tests/sessions/:id/complete',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.id)
 if(session.completedAt)throw bad(409,'Test allaqaçon yakunlangan')
 const result=await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
 const batchId=randomUUID()
 await prisma.$transaction(async tx=>{
  await tx.testSession.update({where:{id:session.id},data:{completedAt:new Date()}})
  for(let i=0;i<result.output.length;i++){
   const row=result.output[i]
   await tx.recommendation.create({data:{sessionId:session.id,batchId,programId:row.program.id,rank:i+1,score:row.score,explanationJson:JSON.stringify({strength:row.strength,matchedGroupId:row.matchedGroup?.id||null}),competencyJson:JSON.stringify(result.profile),algorithmVersion:result.algorithmVersion}})
  }
 })
 res.json({sessionId:session.id,count:result.output.length})
}))
app.get('/api/recommendations/:sessionId',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.sessionId)
 if(!session.completedAt)throw bad(409,'Avval testni yakunlang')
 const recommendations=await prisma.recommendation.findMany({where:{sessionId:session.id},orderBy:[{createdAt:'desc'},{rank:'asc'}],include:{program:{include:{specialty:true,institution:true,groups:{where:{isActive:true}}}}}})
 const latestBatch=recommendations[0]?.batchId
 const latest=recommendations.filter(r=>r.batchId===latestBatch).sort((a,b)=>b.score-a.score || a.rank-b.rank || a.programId.localeCompare(b.programId))
 // Older completed sessions may have no Recommendation rows at all.
 // Rebuild the radar from original answers without modifying the D1 database.
 const assessment=latest.length?null:await calculateSessionInterestProfile(session.id)
 const profile=latest.length?JSON.parse(latest[0].competencyJson):assessment?.hasAnswers?assessment.profile:null
 const availability=latest.length?null:await diagnoseMissingForSession(session)

 res.json({session,profile,availability,algorithmVersion:latest[0]?.algorithmVersion||'local-1.0.0',recommendations:latest.map(r=>({id:r.id,rank:r.rank,score:r.score,explanation:JSON.parse(r.explanationJson),program:presentProgram(r.program)})),demoMode:true,disclaimer:'Ballar şartli algoritmik moslikni bildiradi, oqişga kiriş ehtimolini emas. Barcha namuna dasturlar tekşirilishi kerak.'})
}))
app.post('/api/recommendations/:sessionId/recalculate',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.sessionId)
 if(!session.completedAt)throw bad(409,'Avval testni yakunlang')
 const result=await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
 const batchId=randomUUID()
 for(let i=0;i<result.output.length;i++){
  const row=result.output[i]
  await prisma.recommendation.create({data:{sessionId:session.id,batchId,programId:row.program.id,rank:i+1,score:row.score,explanationJson:JSON.stringify({strength:row.strength,matchedGroupId:row.matchedGroup?.id||null}),competencyJson:JSON.stringify(result.profile),algorithmVersion:result.algorithmVersion}})
 }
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
 // Show application data in the cabinet even for applications created before
 // profile autofill was introduced. Explicitly saved profile fields win.
 const [profile,application,latestSession]=await Promise.all([
  prisma.studentProfile.findUnique({where:{userId:user.id}}),
  prisma.admissionApplication.findFirst({where:{userId:user.id},orderBy:{createdAt:'desc'},select:{fullName:true,session:{select:{grade:true,city:true}}}}),
  prisma.testSession.findFirst({where:{userId:user.id},orderBy:{createdAt:'desc'},select:{nickname:true,grade:true,city:true}})
 ])
 res.json({profile:{...profile,
  nickname:profile?.nickname||application?.fullName||latestSession?.nickname||'',
  city:profile?.city||application?.session.city||latestSession?.city||'',
  grade:profile?.grade??application?.session.grade??latestSession?.grade??9
 }})
}))
app.patch('/api/profile',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const data=z.object({nickname:z.string().trim().transform(normalizePersonName).refine(v=>!v||isPlausibleProfileName(v),{message:'Введите настоящее имя или ФИО'}).optional(),city:z.string().trim().max(80).optional(),grade:z.number().int().min(5).max(11).optional(),language:z.enum(['uz','ru']).optional()}).parse(req.body)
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
 fullName:z.string().trim().min(5).max(120).transform(normalizePersonName).refine(isPlausibleFullName,{message:'Укажите фамилию и имя. Отчество необязательно.'}),
 birthDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
 school:z.string().trim().refine(isKnownSchool,{message:'Выберите школу из списка.'}),
 schoolStatus:z.enum(['studying','graduated','unspecified']).default('unspecified'),consent:z.literal(true)
})
app.post('/api/admissions',limiter,asyncRoute(async(req,res)=>{
 const auth=requireLogin(req)
 const user=await prisma.user.findUnique({where:{id:auth.id}})
 if(!user?.phoneVerifiedAt||!user.phone)throw bad(403,'Ariza uchun tasdiqlangan telefon kerak')
 const data=admissionInput.parse(req.body)
 const dob=new Date(`${data.birthDate}T00:00:00.000Z`)
 if(Number.isNaN(dob.getTime())||dob.toISOString().slice(0,10)!==data.birthDate||dob>=new Date()||dob.getUTCFullYear()<1900)throw bad(400,'Tug‘ilgan sana notögri')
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
  const appRow=await prisma.$transaction(async(tx)=>{
   const created=await tx.admissionApplication.create({data:{userId:user.id,sessionId:session.id,programId:data.programId,groupId:group?.id||null,fullName:data.fullName,birthDate:dob,school:data.school,schoolStatus:data.schoolStatus,consent:true}})
   // Save the submitted student's real name and school grade in the profile.
   await tx.studentProfile.upsert({where:{userId:user.id},create:{userId:user.id,nickname:data.fullName,grade:session.grade,city:session.city||''},update:{nickname:data.fullName,grade:session.grade,city:session.city||''}})
   // Queue exactly one confirmation for users who entered through Telegram.
   if(user.telegramId)await tx.telegramApplicationNotice.create({data:{applicationId:created.id,telegramId:user.telegramId}})
   return created
  })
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
 const row=await prisma.admissionApplication.update({where:{id:req.params.id},data:{status}})
 await audit(actor.id,`admission:${status}`,row.id)
 res.json({application:{id:row.id,status:row.status}})
}))

app.patch('/api/admin/consultations/:id',asyncRoute(async(req,res)=>{const u=requireAdmin(req);const {status}=z.object({status:z.enum(['new','in_progress','closed'])}).parse(req.body);const row=await prisma.consultationRequest.update({where:{id:req.params.id},data:{status}});await audit(u.id,`consultation:${status}`,row.id);res.json({consultation:row})}))
app.get('/api/admin/questions',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({questions:await prisma.question.findMany({where:{testVersion:{isPublished:true}},include:{options:true},orderBy:{position:'asc'}})})}))
app.patch('/api/admin/questions/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({promptRu:z.string().min(5).optional(),promptUz:z.string().min(5).optional(),isRequired:z.boolean().optional()}).parse(req.body)
 const q=await prisma.question.update({where:{id:req.params.id},data});await audit(u.id,'question:update',q.id);res.json({question:q})
}))
app.get('/api/admin/institutions',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({institutions:await prisma.institution.findMany({orderBy:{nameRu:'asc'}})})}))
app.post('/api/admin/institutions',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2),nameUz:z.string().min(2),city:z.string().min(2),type:z.enum(['UNIVERSITY','TECHNIKUM','COLLEGE']),descriptionRu:z.string().default(''),descriptionUz:z.string().default('')}).parse(req.body)
 const row=await prisma.institution.create({data:{...data,status:'DRAFT'}});await audit(u.id,'institution:create',row.id);res.status(201).json({institution:row})
}))
app.patch('/api/admin/institutions/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2).optional(),nameUz:z.string().min(2).optional(),city:z.string().min(2).optional(),descriptionRu:z.string().optional(),descriptionUz:z.string().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional()}).parse(req.body)
 const row=await prisma.institution.update({where:{id:req.params.id},data:{...data,...(data.status==='VERIFIED'?{lastVerifiedAt:new Date()}:{})}})
 await audit(u.id,'institution:update',row.id);res.json({institution:row})
}))
app.get('/api/admin/programs',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({programs:await prisma.educationProgram.findMany({include:{institution:true,specialty:true},orderBy:{nameRu:'asc'}})})}))
app.post('/api/admin/programs',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({institutionId:z.string(),specialtyId:z.string(),nameRu:z.string().min(2),nameUz:z.string().min(2),eligibleAfter:z.enum(['NINE','ELEVEN','BOTH']),language:z.enum(['uz','ru']),duration:z.string().optional(),mode:z.string().default('day')}).parse(req.body)
 const row=await prisma.educationProgram.create({data:{...data,status:'DRAFT',isActive:false}});await audit(u.id,'program:create',row.id);res.status(201).json({program:row})
}))
app.patch('/api/admin/programs/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2).optional(),nameUz:z.string().min(2).optional(),eligibleAfter:z.enum(['NINE','ELEVEN','BOTH']).optional(),language:z.enum(['uz','ru']).optional(),isActive:z.boolean().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional(),admissionDetails:z.string().nullable().optional()}).parse(req.body)
 const row=await prisma.educationProgram.update({where:{id:req.params.id},data:{...data,...(data.status==='VERIFIED'?{lastVerifiedAt:new Date()}:{})}});await audit(u.id,'program:update',row.id);res.json({program:row})
}))
app.get('/api/admin/groups',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({groups:await prisma.studyGroup.findMany({include:{program:true}})})}))
app.post('/api/admin/groups',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({programId:z.string(),name:z.string().min(2),language:z.enum(['uz','ru']),schedule:z.string().optional(),seats:z.number().int().nonnegative().nullable().optional()}).parse(req.body)
 const row=await prisma.studyGroup.create({data:{...data,status:'DRAFT',isActive:false}});await audit(u.id,'group:create',row.id);res.status(201).json({group:row})
}))
app.patch('/api/admin/groups/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({name:z.string().optional(),language:z.enum(['uz','ru']).optional(),schedule:z.string().nullable().optional(),seats:z.number().int().nonnegative().nullable().optional(),isActive:z.boolean().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional()}).parse(req.body)
 const row=await prisma.studyGroup.update({where:{id:req.params.id},data});await audit(u.id,'group:update',row.id);res.json({group:row})
}))
// Local-only adapter for the standalone Vue admin dashboard. In production
// the independent Cloudflare admin Worker uses signed Access JWT + Service Binding.
// No bypass or demo users: all local routes require a verified admin login.
function localAdmin(req:R){
 if(process.env.NODE_ENV==='production'||!/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.ip||''))throw bad(403,'Local administration is only available on this PC')
 return requireAdmin(req)
}
async function localAdminActor(req:R){
 const identity=localAdmin(req)
 const user=await prisma.user.findUnique({where:{id:identity.id},select:{id:true,role:true}})
 if(!user||!['admin','consultant'].includes(user.role))throw bad(403,'Admin access revoked')
 return user
}
function localAdminMutation(req:R){
 const origin=req.header('origin')||''
 if(!['http://localhost:5174','http://127.0.0.1:5174'].includes(origin))throw bad(403,'Invalid admin request origin')
}
app.get('/api/cf-admin/overview',asyncRoute(async(req,res)=>{
 await localAdminActor(req)
 const [sessions,applications,users,totalUsers,totalSessions,totalCompleted,totalApplications,totalPrograms]=await Promise.all([
  prisma.testSession.findMany({orderBy:{createdAt:'desc'},take:300,include:{user:{select:{id:true,phone:true}},recommendations:{orderBy:{rank:'asc'},include:{program:{select:{nameUz:true}}}},application:{select:{fullName:true,group:{select:{name:true}}}}}}),
  prisma.admissionApplication.findMany({orderBy:{createdAt:'desc'},take:200,include:{program:{select:{nameUz:true}},group:{select:{name:true}},user:{select:{phone:true}}}}),
  prisma.user.findMany({orderBy:{createdAt:'desc'},take:300,select:{id:true,email:true,phone:true,role:true,createdAt:true}}),
  prisma.user.count(),prisma.testSession.count(),prisma.testSession.count({where:{completedAt:{not:null}}}),
  prisma.admissionApplication.count(),prisma.educationProgram.count({where:{isActive:true}})
 ])
 const studentName=(s:any)=>s.application?.fullName||s.nickname||(s.user?.phone?`O‘quvchi •••${s.user.phone.slice(-4)}`:'Mehmon')
 const students=sessions.map((s,i)=>({id:i+1,reference:s.id,name:studentName(s),grade:s.grade,group:s.application?.group?.name||'—',status:s.completedAt?'Active':'Needs attention',tests:s.completedAt?1:0,direction:s.recommendations[0]?.program.nameUz||'—',email:s.user?.phone||'—'}))
 const results=sessions.map((s,i)=>({id:i+1,reference:s.id,student:studentName(s),grade:s.grade,test:'BST Career DNA',score:s.recommendations[0]?.score||0,date:s.createdAt.toISOString().slice(0,10),direction:s.recommendations[0]?.program.nameUz||'—',status:s.completedAt?'Completed':'In progress'}))
 res.json({students,results,users,applications:applications.map(a=>({id:a.id,fullName:a.fullName,birthDate:a.birthDate.toISOString().slice(0,10),school:a.school,schoolStatus:a.schoolStatus,status:a.status,createdAt:a.createdAt.toISOString(),phone:a.user.phone,programName:a.program.nameUz,groupName:a.group?.name||null})),
  counts:{users:totalUsers,sessions:totalSessions,completed:totalCompleted,applications:totalApplications,programs:totalPrograms}})
}))
app.patch('/api/cf-admin/admissions/:id',asyncRoute(async(req,res)=>{
 const actor=await localAdminActor(req)
 localAdminMutation(req)
 const {status}=z.object({status:z.enum(['new','in_progress','closed'])}).parse(req.body)
 const application=await prisma.admissionApplication.update({where:{id:req.params.id},data:{status}})
 await audit(actor.id,`admission:${status}`,application.id)
 res.json({application:{id:application.id,status:application.status}})
}))
app.get('/api/directions',asyncRoute(async(req,res)=>{
 await localAdminActor(req)
 res.json(await prisma.adminDirection.findMany({orderBy:{id:'asc'}}))
}))
app.post('/api/directions',asyncRoute(async(req,res)=>{
 await localAdminActor(req)
 localAdminMutation(req)
 throw bad(422,'Yangi yo‘nalish yaratish uchun qabul sinfi va test profilini avval tasdiqlang')
}))
app.patch('/api/directions/:id',asyncRoute(async(req,res)=>{
 const actor=await localAdminActor(req)
 if(actor.role!=='admin')throw bad(403,'Administrator only')
 localAdminMutation(req)
 const {name,code,description,durationYears,educationForm,status}=z.object({
  name:z.string().min(2).max(150),code:z.string().min(2).max(40),description:z.string().nullable().optional(),durationYears:z.number().int().min(1).max(5),
  educationForm:z.enum(['kunduzgi','dual']),status:z.enum(['active','inactive'])
 }).parse(req.body)
 const id=z.coerce.number().int().positive().parse(req.params.id)
 const before=await prisma.adminDirection.findUnique({where:{id}})
 if(!before)throw bad(404,'Direction not found')
 const program=await prisma.educationProgram.findUnique({where:{id:before.programId}})
 if(!program)throw bad(404,'Program not found')
 await prisma.educationProgram.update({where:{id:before.programId},data:{nameUz:name,nameRu:name,isActive:status==='active',duration:`${durationYears} yil`,admissionDetails:educationForm==='dual'?'Kunduzgi · Dual ta’lim':'Kunduzgi'}})
 await prisma.studyGroup.updateMany({where:{programId:before.programId},data:{isActive:status==='active'}})
 const row=await prisma.adminDirection.update({where:{id},data:{name,code,description,durationYears,educationForm,status}})
 await audit(actor.id,'direction:update',before.programId)
 res.json(row)
}))
app.delete('/api/directions/:id',asyncRoute(async(req,res)=>{
 const actor=await localAdminActor(req)
 if(actor.role!=='admin')throw bad(403,'Administrator only')
 localAdminMutation(req)
 const id=z.coerce.number().int().positive().parse(req.params.id)
 const row=await prisma.adminDirection.findUnique({where:{id}})
 if(!row)throw bad(404,'Direction not found')
 await prisma.educationProgram.update({where:{id:row.programId},data:{isActive:false}})
 await prisma.studyGroup.updateMany({where:{programId:row.programId},data:{isActive:false}})
 await prisma.adminDirection.update({where:{id},data:{status:'inactive'}})
 await audit(actor.id,'direction:deactivate',row.programId)
 res.status(204).end()
}))
app.use((_req,res)=>{res.status(404).json({error:'Sahifa topilmadi'})})
app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{
 if(err instanceof ZodError){res.status(400).json({error:'Ma’lumotlar notögri',details:err.flatten()});return}
 if(err instanceof Prisma.PrismaClientKnownRequestError){res.status(err.code==='P2025'?404:400).json({error:'Ma’lumotlar xatosi: '+err.code});return}
 const e=err as {status?:number,message?:string}
 if(!e.status||e.status>=500)console.error(err)
 res.status(e.status||500).json({error:e.status?e.message:'Server xatosi'})
})
const port=Number(process.env.PORT)||3000
const bindHost=process.env.BST_API_BIND_HOST || (process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1')
app.listen(port,bindHost,()=>console.log(`BST API: http://${bindHost}:${port}`))
