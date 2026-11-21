import type {Prisma} from '../../generated/client/index.js'
import { z } from 'zod'
import type { ApiRequest as R, RouteContext } from './context'

export function registerAdminRoutes(context: RouteContext) {
 const {app,prisma,env,asyncRoute,bad,requireAdmin,requireSuperAdmin,audit} = context
async function auditedMutation<T extends {id:string}>(actorId:string,action:string,operation:(tx:Prisma.TransactionClient)=>Promise<T>):Promise<T>{
 return prisma.$transaction(async tx=>{const row=await operation(tx);await tx.adminAuditLog.create({data:{actorId,action,entityId:row.id}});return row})
}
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
 const row=await auditedMutation(actor.id,`admission:${status}`,tx=>tx.admissionApplication.update({where:{id:req.params.id},data:{status}}));
 res.json({application:{id:row.id,status:row.status}})
}))

app.patch('/api/admin/consultations/:id',asyncRoute(async(req,res)=>{const u=requireAdmin(req);const {status}=z.object({status:z.enum(['new','in_progress','closed'])}).parse(req.body);const row=await auditedMutation(u.id,`consultation:${status}`,tx=>tx.consultationRequest.update({where:{id:req.params.id},data:{status}}));res.json({consultation:row})}))
app.get('/api/admin/questions',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({questions:await prisma.question.findMany({where:{testVersion:{isPublished:true}},include:{options:true},orderBy:{position:'asc'}})})}))
app.patch('/api/admin/questions/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({promptRu:z.string().min(5).optional(),promptUz:z.string().min(5).optional(),isRequired:z.boolean().optional()}).parse(req.body)
 const q=await auditedMutation(u.id,'question:update',tx=>tx.question.update({where:{id:req.params.id},data}));res.json({question:q})
}))
app.get('/api/admin/institutions',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({institutions:await prisma.institution.findMany({orderBy:{nameRu:'asc'}})})}))
app.post('/api/admin/institutions',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2),nameUz:z.string().min(2),city:z.string().min(2),type:z.enum(['UNIVERSITY','TECHNIKUM','COLLEGE']),descriptionRu:z.string().default(''),descriptionUz:z.string().default('')}).parse(req.body)
 const row=await auditedMutation(u.id,'institution:create',tx=>tx.institution.create({data:{...data,status:'DRAFT'}}));res.status(201).json({institution:row})
}))
app.patch('/api/admin/institutions/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2).optional(),nameUz:z.string().min(2).optional(),city:z.string().min(2).optional(),descriptionRu:z.string().optional(),descriptionUz:z.string().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional()}).parse(req.body)
 const row=await auditedMutation(u.id,'institution:update',tx=>tx.institution.update({where:{id:req.params.id},data:{...data,...(data.status==='VERIFIED'?{lastVerifiedAt:new Date()}:{})}}));res.json({institution:row})
}))
app.get('/api/admin/programs',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({programs:await prisma.educationProgram.findMany({include:{institution:true,specialty:true},orderBy:{nameRu:'asc'}})})}))
app.post('/api/admin/programs',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({institutionId:z.string(),specialtyId:z.string(),nameRu:z.string().min(2),nameUz:z.string().min(2),eligibleAfter:z.enum(['NINE','ELEVEN','BOTH']),language:z.enum(['uz','ru']),duration:z.string().optional(),mode:z.string().default('day')}).parse(req.body)
 const row=await auditedMutation(u.id,'program:create',tx=>tx.educationProgram.create({data:{...data,status:'DRAFT',isActive:false}}));res.status(201).json({program:row})
}))
app.patch('/api/admin/programs/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({nameRu:z.string().min(2).optional(),nameUz:z.string().min(2).optional(),eligibleAfter:z.enum(['NINE','ELEVEN','BOTH']).optional(),language:z.enum(['uz','ru']).optional(),isActive:z.boolean().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional(),admissionDetails:z.string().nullable().optional()}).parse(req.body)
 const row=await auditedMutation(u.id,'program:update',tx=>tx.educationProgram.update({where:{id:req.params.id},data:{...data,...(data.status==='VERIFIED'?{lastVerifiedAt:new Date()}:{})}}));res.json({program:row})
}))
app.get('/api/admin/groups',asyncRoute(async(req,res)=>{requireAdmin(req);res.json({groups:await prisma.studyGroup.findMany({include:{program:true}})})}))
app.post('/api/admin/groups',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({programId:z.string(),name:z.string().min(2),language:z.enum(['uz','ru']),schedule:z.string().optional(),seats:z.number().int().nonnegative().nullable().optional()}).parse(req.body)
 const row=await auditedMutation(u.id,'group:create',tx=>tx.studyGroup.create({data:{...data,status:'DRAFT',isActive:false}}));res.status(201).json({group:row})
}))
app.patch('/api/admin/groups/:id',asyncRoute(async(req,res)=>{
 const u=requireSuperAdmin(req)
 const data=z.object({name:z.string().optional(),language:z.enum(['uz','ru']).optional(),schedule:z.string().nullable().optional(),seats:z.number().int().nonnegative().nullable().optional(),isActive:z.boolean().optional(),status:z.enum(['DRAFT','DEMO','VERIFIED']).optional()}).parse(req.body)
 const row=await auditedMutation(u.id,'group:update',tx=>tx.studyGroup.update({where:{id:req.params.id},data}));res.json({group:row})
}))
// Local-only adapter for the standalone Vue admin dashboard. In production
// the independent Cloudflare admin Worker uses signed Access JWT + Service Binding.
// No bypass or demo users: all local routes require a verified admin login.
function localAdmin(req:R){
 if(env.NODE_ENV==='production'||!/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.ip||''))throw bad(403,'Local administration is only available on this PC')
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
 const application=await auditedMutation(actor.id,`admission:${status}`,tx=>tx.admissionApplication.update({where:{id:req.params.id},data:{status}}));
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
 const id=z.coerce.number().int().positive().max(2147483647).parse(req.params.id)
 const before=await prisma.adminDirection.findUnique({where:{id}})
 if(!before)throw bad(404,'Direction not found')
 const program=await prisma.educationProgram.findUnique({where:{id:before.programId}})
 if(!program)throw bad(404,'Program not found')
 const row=await prisma.$transaction(async tx=>{
 await tx.educationProgram.update({where:{id:before.programId},data:{nameUz:name,nameRu:name,isActive:status==='active',duration:`${durationYears} yil`,admissionDetails:educationForm==='dual'?'Kunduzgi · Dual ta’lim':'Kunduzgi'}})
 await tx.studyGroup.updateMany({where:{programId:before.programId},data:{isActive:status==='active'}})
 const row=await tx.adminDirection.update({where:{id},data:{name,code,description,durationYears,educationForm,status}})
 await tx.adminAuditLog.create({data:{actorId:actor.id,action:'direction:update',entityId:before.programId}})
 return row
 })
 res.json(row)
}))
app.delete('/api/directions/:id',asyncRoute(async(req,res)=>{
 const actor=await localAdminActor(req)
 if(actor.role!=='admin')throw bad(403,'Administrator only')
 localAdminMutation(req)
 const id=z.coerce.number().int().positive().max(2147483647).parse(req.params.id)
 const row=await prisma.adminDirection.findUnique({where:{id}})
 if(!row)throw bad(404,'Direction not found')
 await prisma.$transaction(async tx=>{
 await tx.educationProgram.update({where:{id:row.programId},data:{isActive:false}})
 await tx.studyGroup.updateMany({where:{programId:row.programId},data:{isActive:false}})
 await tx.adminDirection.update({where:{id},data:{status:'inactive'}})
 await tx.adminAuditLog.create({data:{actorId:actor.id,action:'direction:deactivate',entityId:row.programId}})
 })
 res.status(204).end()
}))

}
