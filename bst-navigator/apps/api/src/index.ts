import 'dotenv/config'
import express,{type NextFunction,type Request,type Response} from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import {rateLimit} from 'express-rate-limit'
import { PrismaClient, Prisma } from '@prisma/client'
import { z,ZodError } from 'zod'
import {randomUUID} from 'node:crypto'
import jwt from 'jsonwebtoken'
const { sign, verify } = jwt
import bcrypt from 'bcryptjs'
const { hash, compare } = bcrypt
import {DIMENSIONS,calculateCompetencies,eligibleForGrade,matchProgram,topStrengths,type Scores} from './common/engine'

const prisma=new PrismaClient()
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
type Claims={id:string,role:string}
type R=Request & {identity?:Claims,guestKey?:string}
const asyncRoute=(fn:(req:R,res:Response,next:NextFunction)=>Promise<unknown>)=>(req:Request,res:Response,next:NextFunction)=>{Promise.resolve(fn(req as R,res,next)).catch(next)}
const bad=(code=400,message='Некорректный запрос')=>Object.assign(new Error(message),{status:code})
function claim(req:R):Claims|undefined{try{return verify(req.cookies[authCookie]||'',jwtSecret!) as Claims}catch{return undefined}}
app.use((req:Request,res:Response,next:NextFunction)=>{
 const r=req as R; r.identity=claim(r)
 let guest=r.cookies[guestCookie]
 if(typeof guest!=='string'||!(/^[a-f0-9-]{36}$/.test(guest))){
  guest=randomUUID(); res.cookie(guestCookie,guest,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:365*86400_000})
 }
 r.guestKey=guest;next()
})
function requireLogin(req:R){if(!req.identity)throw bad(401,'Войдите в аккаунт');return req.identity}
function requireAdmin(req:R){const id=requireLogin(req);if(!['admin','consultant'].includes(id.role))throw bad(403,'Недостаточно прав');return id}
function requireSuperAdmin(req:R){const id=requireLogin(req);if(id.role!=='admin')throw bad(403,'Только для администратора');return id}
function setAuthCookie(res:Response,payload:Claims){const jwt=sign(payload,jwtSecret!,{expiresIn:'7d'});res.cookie(authCookie,jwt,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:7*86400_000})}
async function ownerSession(req:R,id:string){
 const session=await prisma.testSession.findUnique({where:{id}})
 if(!session||!(session.userId && session.userId===req.identity?.id || !session.userId && session.guestKey===req.guestKey))throw bad(404,'Тест не найден')
 return session
}
function presentProgram(program:any){return {
 ...program,isDemo:program.status==='DEMO'||program.institution?.status==='DEMO',
 ...(program.specialty?{specialty:{...program.specialty,dimensions:JSON.parse(program.specialty.dimensionsJson)}}:{}),
 }}
async function audit(actorId:string,action:string,entityId?:string){await prisma.adminAuditLog.create({data:{actorId,action,entityId}})}

app.get('/api/health',(_req,res)=>res.json({ok:true,engine:'local-1.0',mode:'demo',date:new Date().toISOString()}))
// Auth
app.post('/api/auth/register',limiter,asyncRoute(async(req,res)=>{
 const data=z.object({email:z.string().email(),password:z.string().min(10).max(128)}).parse(req.body)
 const email=data.email.toLowerCase().trim()
 if(await prisma.user.findUnique({where:{email}}))throw bad(409,'Этот адрес уже зарегистрирован')
 const user=await prisma.user.create({data:{email,passwordHash:await hash(data.password,12)}})
 setAuthCookie(res,{id:user.id,role:user.role})
 // Transfer only this browser's guest sessions.
 await prisma.testSession.updateMany({where:{guestKey:req.guestKey,userId:null},data:{userId:user.id,guestKey:null}})
 res.status(201).json({user:{id:user.id,email:user.email,role:user.role}})
}))
app.post('/api/auth/login',limiter,asyncRoute(async(req,res)=>{
 const data=z.object({email:z.string().email(),password:z.string().min(1)}).parse(req.body)
 const user=await prisma.user.findUnique({where:{email:data.email.toLowerCase().trim()}})
 if(!user||!(await compare(data.password,user.passwordHash)))throw bad(401,'Неверная почта или пароль')
 setAuthCookie(res,{id:user.id,role:user.role})
 await prisma.testSession.updateMany({where:{guestKey:req.guestKey,userId:null},data:{userId:user.id,guestKey:null}})
 res.json({user:{id:user.id,email:user.email,role:user.role}})
}))
app.post('/api/auth/logout',(_req,res)=>{res.clearCookie(authCookie);res.json({ok:true})})
app.get('/api/auth/me',asyncRoute(async(req,res)=>{
 if(!req.identity){res.json({user:null});return}
 const user=await prisma.user.findUnique({where:{id:req.identity.id},select:{id:true,email:true,role:true,profile:true}})
 res.json({user:user||null})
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
 if(!test)throw bad(503,'Тест ещё не опубликован')
 res.json({version:test.version,id:test.id,sections:['interests','skills','scenarios','preferences','plans'],questions:test.questions.map(({options,...q})=>({...q,options:options.map(({impactJson,...option})=>option)}))})
}))
app.post('/api/tests/sessions',asyncRoute(async(req,res)=>{
 const data=z.object({grade:z.union([z.literal(9),z.literal(11)]),nickname:z.string().max(60).optional(),city:z.string().max(100).optional(),language:z.enum(['uz','ru']).default('uz'),willingToMove:z.boolean().default(false),preferredMode:z.enum(['any','day','evening']).default('any')}).parse(req.body)
 const version=await prisma.testVersion.findFirst({where:{isPublished:true},orderBy:{version:'desc'}})
 if(!version)throw bad(503,'Тест недоступен')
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
 if(session.completedAt)throw bad(409,'Тест уже завершён')
 const data=z.object({questionId:z.string(),selectedIds:z.array(z.string()).min(1).max(5)}).parse(req.body)
 const q=await prisma.question.findFirst({where:{id:data.questionId,testVersionId:session.testVersionId},include:{options:true}})
 if(!q)throw bad(404,'Вопрос не найден')
 if(q.kind==='single'&&data.selectedIds.length!==1)throw bad(400,'Выбери один вариант')
 if(!data.selectedIds.every(id=>q.options.some(o=>o.id===id)))throw bad(400,'Неверный вариант ответа')
 const a=await prisma.studentAnswer.upsert({where:{sessionId_questionId:{sessionId:session.id,questionId:q.id}},create:{sessionId:session.id,questionId:q.id,selectedIdsJson:JSON.stringify(data.selectedIds)},update:{selectedIdsJson:JSON.stringify(data.selectedIds)}})
 res.json({answer:a})
}))
async function makeRecommendations(sessionId:string,grade:number,city:string|undefined|null,willingToMove:boolean,language:string,preferredMode:string){
 const questions=await prisma.question.findMany({where:{testVersion:{sessions:{some:{id:sessionId}}}},select:{id:true,isRequired:true}})
 const answers=await prisma.studentAnswer.findMany({where:{sessionId}})
 const missing=questions.filter(q=>q.isRequired&&!answers.some(a=>a.questionId===q.id))
 if(missing.length)throw bad(400,`Не завершены обязательные вопросы: ${missing.length}`)
 const allOptionIds=[...new Set(answers.flatMap(a=>JSON.parse(a.selectedIdsJson) as string[]))]
 const options=await prisma.answerOption.findMany({where:{id:{in:allOptionIds}}})
 const byId=new Map(options.map(o=>[o.id,o]))
 const inputs=answers.map(a=>({options:(JSON.parse(a.selectedIdsJson) as string[]).map(id=>byId.get(id)).filter((v):v is NonNullable<typeof v>=>!!v)}))
 const profile=calculateCompetencies(inputs)
 const programs=await prisma.educationProgram.findMany({where:{isActive:true,status:{in:['VERIFIED','DEMO']},institution:{status:{in:['VERIFIED','DEMO']}}},include:{specialty:true,institution:true,groups:{where:{isActive:true}}}})
 const cityKey=(text:string)=>{const s=text.toLocaleLowerCase().trim();return ['buxoro','бухара','bukhara'].includes(s)?'bukhara':['toshkent','ташкент','tashkent'].includes(s)?'tashkent':s}
 const eligible=programs.filter(p=>eligibleForGrade(p.eligibleAfter,grade)&&(!city||willingToMove||cityKey(p.institution.city)===cityKey(city)))
 const filtered=eligible.filter(p=>preferredMode==='any'||p.mode===preferredMode)
 const output=filtered.map(program=>{
  const target=JSON.parse(program.specialty.dimensionsJson) as Scores
  const score=matchProgram(profile,target)
  const strength=topStrengths(profile,target)
  // Language is a soft preference, not an invented admission restriction.
  const languageBonus=program.language===language?2:0
  const matchedGroup=program.groups.find(g=>g.language===language&&g.isActive) || program.groups.find(g=>g.isActive)
  return{program,score:Math.min(100,score+languageBonus),strength,matchedGroup}
 }).sort((a,b)=>b.score-a.score).slice(0,5)
 return{profile,output,algorithmVersion:'local-1.0.0'}
}
app.post('/api/tests/sessions/:id/complete',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.id)
 if(session.completedAt)throw bad(409,'Тест уже завершён')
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
 if(!session.completedAt)throw bad(409,'Сначала заверши тест')
 const recommendations=await prisma.recommendation.findMany({where:{sessionId:session.id},orderBy:[{createdAt:'desc'},{rank:'asc'}],include:{program:{include:{specialty:true,institution:true,groups:{where:{isActive:true}}}}}})
 const latestBatch=recommendations[0]?.batchId
 const latest=recommendations.filter(r=>r.batchId===latestBatch)
 res.json({session,profile:latest[0]?JSON.parse(latest[0].competencyJson):null,algorithmVersion:latest[0]?.algorithmVersion||'local-1.0.0',recommendations:latest.map(r=>({id:r.id,rank:r.rank,score:r.score,explanation:JSON.parse(r.explanationJson),program:presentProgram(r.program)})),demoMode:true,disclaimer:'Баллы — условное алгоритмическое соответствие, не вероятность поступления. Все демонстрационные программы требуют проверки.'})
}))
app.post('/api/recommendations/:sessionId/recalculate',asyncRoute(async(req,res)=>{
 const session=await ownerSession(req,req.params.sessionId)
 if(!session.completedAt)throw bad(409,'Сначала заверши тест')
 const result=await makeRecommendations(session.id,session.grade,session.city,session.willingToMove,session.language,session.preferredMode)
 const batchId=randomUUID()
 for(let i=0;i<result.output.length;i++){
  const row=result.output[i]
  await prisma.recommendation.create({data:{sessionId:session.id,batchId,programId:row.program.id,rank:i+1,score:row.score,explanationJson:JSON.stringify({strength:row.strength,matchedGroupId:row.matchedGroup?.id||null}),competencyJson:JSON.stringify(result.profile),algorithmVersion:result.algorithmVersion}})
 }
 res.json({count:result.output.length})
}))

// Catalog
app.get('/api/institutions',asyncRoute(async(req,res)=>{
 const query=z.object({city:z.string().optional(),type:z.string().optional()}).parse(req.query)
 const rows=await prisma.institution.findMany({where:{...(query.city?{city:{contains:query.city}}:{}),...(query.type?{type:query.type}:{})},include:{_count:{select:{programs:true}}},orderBy:{nameRu:'asc'}})
 res.json({institutions:rows})
}))
app.get('/api/institutions/:id',asyncRoute(async(req,res)=>{
 const value=await prisma.institution.findUnique({where:{id:req.params.id},include:{programs:{include:{specialty:true,groups:true}}}})
 if(!value)throw bad(404,'Учебное заведение не найдено')
 res.json({institution:{...value,programs:value.programs.map(p=>({...p,specialty:{...p.specialty,dimensionsJson:undefined}}))}})
}))
app.get('/api/programs',asyncRoute(async(req,res)=>{
 const query=z.object({grade:z.coerce.number().optional(),type:z.string().optional(),search:z.string().optional(),city:z.string().optional()}).parse(req.query)
 const programs=await prisma.educationProgram.findMany({where:{isActive:true,...(query.type?{institution:{type:query.type}}:{})},include:{institution:true,specialty:true,groups:{where:{isActive:true}}}})
 const list=programs.filter(p=>(!query.grade||eligibleForGrade(p.eligibleAfter,query.grade))&&(!query.city||p.institution.city.toLowerCase().includes(query.city.toLowerCase()))&&(!query.search||`${p.nameRu} ${p.nameUz} ${p.institution.nameRu}`.toLowerCase().includes(query.search.toLowerCase())))
 res.json({programs:list.map(presentProgram),demoMode:true})
}))
app.get('/api/programs/compare',asyncRoute(async(req,res)=>{
 const ids=String(req.query.ids||'').split(',').slice(0,3)
 const programs=await prisma.educationProgram.findMany({where:{id:{in:ids}},include:{institution:true,specialty:true,groups:true}})
 res.json({programs:programs.map(presentProgram)})
}))
app.get('/api/programs/:id',asyncRoute(async(req,res)=>{
 const p=await prisma.educationProgram.findUnique({where:{id:req.params.id},include:{institution:true,specialty:true,groups:true,requirements:true}})
 if(!p)throw bad(404,'Программа не найдена')
 res.json({program:presentProgram(p)})
}))
app.get('/api/study-groups',asyncRoute(async(req,res)=>{
 const id=typeof req.query.programId==='string'?req.query.programId:undefined
 const groups=await prisma.studyGroup.findMany({where:{isActive:true,...(id?{programId:id}:{})}})
 res.json({groups})
}))

// Student dashboard
app.get('/api/profile',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const profile=await prisma.studentProfile.findUnique({where:{userId:user.id}})
 res.json({profile})
}))
app.patch('/api/profile',asyncRoute(async(req,res)=>{
 const user=requireLogin(req)
 const data=z.object({nickname:z.string().max(60).optional(),city:z.string().max(80).optional(),grade:z.union([z.literal(9),z.literal(11)]).optional(),language:z.enum(['uz','ru']).optional()}).parse(req.body)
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
 if(!await prisma.educationProgram.findUnique({where:{id:programId}}))throw bad(404,'Программа не найдена')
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

// Admin endpoints; ALL writes are server-authorized and audited.
app.get('/api/admin/dashboard',asyncRoute(async(req,res)=>{
 requireAdmin(req)
 const [completed,consultations,users,programs,top]=await Promise.all([
  prisma.testSession.count({where:{completedAt:{not:null}}}),prisma.consultationRequest.count(),prisma.user.count(),prisma.educationProgram.count(),
  prisma.recommendation.groupBy({by:['programId'],_count:{programId:true},orderBy:{_count:{programId:'desc'}},take:5})
 ])
 const programIds=top.map(v=>v.programId)
 const names=await prisma.educationProgram.findMany({where:{id:{in:programIds}}})
 res.json({completed,consultations,users,programs,top:top.map(x=>({name:names.find(p=>p.id===x.programId)?.nameRu||'—',count:x._count.programId}))})
}))
app.get('/api/admin/consultations',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({consultations:await prisma.consultationRequest.findMany({orderBy:{createdAt:'desc'},take:100})})}))
app.patch('/api/admin/consultations/:id',asyncRoute(async(req,res)=>{const u=requireAdmin(req);const {status}=z.object({status:z.enum(['new','in_progress','closed'])}).parse(req.body);const row=await prisma.consultationRequest.update({where:{id:req.params.id},data:{status}});await audit(u.id,`consultation:${status}`,row.id);res.json({consultation:row})}))
app.get('/api/admin/questions',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({questions:await prisma.question.findMany({include:{options:true},orderBy:{position:'asc'}})})}))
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
app.use((_req,res)=>{res.status(404).json({error:'Endpoint не найден'})})
app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{
 if(err instanceof ZodError){res.status(400).json({error:'Некорректные данные',details:err.flatten()});return}
 if(err instanceof Prisma.PrismaClientKnownRequestError){res.status(err.code==='P2025'?404:400).json({error:'Ошибка данных: '+err.code});return}
 const e=err as {status?:number,message?:string}
 if(!e.status||e.status>=500)console.error(err)
 res.status(e.status||500).json({error:e.status?e.message:'Ошибка сервера'})
})
const port=Number(process.env.PORT)||3000
app.listen(port,()=>console.log(`BST API: http://localhost:${port}`))
