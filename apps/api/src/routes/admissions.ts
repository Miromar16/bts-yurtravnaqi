import {isPlausibleFullName,normalizePersonName} from '../../../../shared/person-name'
import {isAdmissionSchool} from '../../../../shared/admission-schools'
import { Prisma } from '../../generated/client/index.js'
import { z } from 'zod'
import type { ApiRequest as R, RouteContext } from './context'

export function registerAdmissionsRoutes(context: RouteContext) {
 const {app,prisma,limiter,asyncRoute,bad,requireLogin,isCurrentBSTProgram} = context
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
  const appRow=await prisma.$transaction(async(tx)=>{
   const created=await tx.admissionApplication.create({data:{userId:user.id,sessionId:session.id,programId:data.programId,groupId:group?.id||null,fullName:data.fullName,birthDate:dob,school:data.school,schoolStatus:data.schoolStatus,consent:true}})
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



}
