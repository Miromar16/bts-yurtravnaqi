import 'dotenv/config'
import { createPrismaClient } from '../src/database'
import { readFileSync } from 'node:fs'
const prisma = createPrismaClient()
type SeedData = {
  questions: {code:string;section:string;ru:string;uz:string;options:{ru:string;uz:string;impact:Record<string,number>;tracks?:Record<string,number>}[]}[];
  specialties:{slug:string;ru:string;uz:string;descRu:string;descUz:string;dims:Record<string,number>}[];
  institutions:{slug:string;ru:string;uz:string;city:string;type:string;ruDescription:string;uzDescription:string}[];
  programs:{institution:string;specialty:string;grade:string;duration:string|null;language:string;mode:'day';dual:boolean}[];
}
const data:SeedData = JSON.parse(readFileSync(new URL('./seed-data.json',import.meta.url),'utf8'))
async function main(){
 if(process.argv.includes('--if-empty') && await prisma.testVersion.count()>0)return
 // Keep versions 1 and 2 for existing and in-progress sessions.
 // New question codes are attached to version 3 only.
 const version=await prisma.testVersion.upsert({where:{version:3},create:{version:3,isPublished:true},update:{isPublished:true}})
 await prisma.testVersion.updateMany({where:{version:{not:3},isPublished:true},data:{isPublished:false}})
 for (let i=0;i<data.questions.length;i++){
   const q=data.questions[i]
   const saved=await prisma.question.upsert({where:{code:q.code},create:{code:q.code,testVersionId:version.id,section:q.section,promptRu:q.ru,promptUz:q.uz,position:i+1},update:{testVersionId:version.id,section:q.section,promptRu:q.ru,promptUz:q.uz,position:i+1}})
   // Update demo question wording in place, keeping option IDs so existing
   // answers and test histories remain valid. No delete/recreate migration.
   const existingOptions=await prisma.answerOption.findMany({where:{questionId:saved.id}})
   for(let index=0;index<q.options.length;index++){
    const option=q.options[index]
    const fields={textRu:option.ru,textUz:option.uz,impactJson:JSON.stringify({...option.impact,...Object.fromEntries(Object.entries(option.tracks||{}).map(([slug,score])=>[`track:${slug}`,score]))}),position:index}
    const existing=existingOptions.find(x=>x.position===index)
    if(existing)await prisma.answerOption.update({where:{id:existing.id},data:fields})
    else await prisma.answerOption.create({data:{questionId:saved.id,...fields}})
   }
 }
 const specIds:Record<string,string>={}
 for(const s of data.specialties){
   const v=await prisma.specialty.upsert({where:{slug:s.slug},create:{slug:s.slug,nameRu:s.ru,nameUz:s.uz,descriptionRu:s.descRu,descriptionUz:s.descUz,dimensionsJson:JSON.stringify(s.dims)},update:{nameRu:s.ru,nameUz:s.uz,descriptionRu:s.descRu,descriptionUz:s.descUz,dimensionsJson:JSON.stringify(s.dims)}})
   specIds[s.slug]=v.id
 }
 const institutionIds:Record<string,string>={}
 for(const inst of data.institutions){
   let v=await prisma.institution.findFirst({where:{OR:[{nameRu:inst.ru},{nameUz:inst.uz}]}})
   if (!v)v=await prisma.institution.create({data:{nameRu:inst.ru,nameUz:inst.uz,city:inst.city,type:inst.type,descriptionRu:inst.ruDescription,descriptionUz:inst.uzDescription,status:'DEMO'}})
   else if(v.status==='DEMO')v=await prisma.institution.update({where:{id:v.id},data:{nameUz:inst.uz,city:inst.city,descriptionUz:inst.uzDescription}})
   institutionIds[inst.slug]=v.id
 }
 // Retire all superseded DEMO offerings, including sample schools that
 // reused a current specialty slug (e.g. a legacy logistics group).
 // Match the exact institution + specialty + entry grade instead of slug alone.
 // Historical rows stay available for already completed assessments.
 // Never deactivate a VERIFIED program automatically.
 const currentPairs=new Set(data.programs.map(p=>
  `${institutionIds[p.institution]}:${specIds[p.specialty]}:${p.grade}`
 ))
 const olderDemoPrograms=await prisma.educationProgram.findMany({
  where:{status:'DEMO',isActive:true},
  select:{id:true,institutionId:true,specialtyId:true,eligibleAfter:true}
 })
 const retired=olderDemoPrograms.filter(p=>
  !currentPairs.has(`${p.institutionId}:${p.specialtyId}:${p.eligibleAfter}`)
 )
 if(retired.length){
  const ids=retired.map(p=>p.id)
  await prisma.educationProgram.updateMany({where:{id:{in:ids}},data:{isActive:false}})
  await prisma.studyGroup.updateMany({where:{programId:{in:ids}},data:{isActive:false}})
  console.log(`Inactive old demo programs (history retained): ${retired.length}`)
 }
 for(const p of data.programs){
  const iid=institutionIds[p.institution],sid=specIds[p.specialty]
  let v=await prisma.educationProgram.findFirst({where:{institutionId:iid,specialtyId:sid,eligibleAfter:p.grade}})
  const specialty=data.specialties.find(s=>s.slug===p.specialty)!
  const details=`${p.grade==='NINE'?'9':'11'}-sinf · Kunduzgi${p.dual?' · Dual ta’lim':''}`
  const fields={nameRu:specialty.ru,nameUz:specialty.uz,duration:p.duration,language:p.language,eligibleAfter:p.grade,mode:'day',admissionDetails:details}
  if(!v)v=await prisma.educationProgram.create({data:{institutionId:iid,specialtyId:sid,...fields,status:'DEMO',isActive:true}})
  else if(v.status==='DEMO')v=await prisma.educationProgram.update({where:{id:v.id},data:{...fields,isActive:true}})
  const name=`BST-${p.grade}-${p.specialty}-${p.dual?'DUAL':'KUNDUZGI'}`.toUpperCase()
  const schedule=p.dual?'Kunduzgi · Dual ta’lim':'Kunduzgi'
  const g=await prisma.studyGroup.findFirst({where:{programId:v.id,name}})
  if(!g)await prisma.studyGroup.create({data:{programId:v.id,name,language:p.language,schedule,status:'DEMO',seats:null}})
  else if(g.status==='DEMO')await prisma.studyGroup.update({where:{id:g.id},data:{schedule,language:p.language,isActive:true}})
  // Deactivate obsolete DEMO study groups for the same currently offered program.
  await prisma.studyGroup.updateMany({where:{programId:v.id,status:'DEMO',isActive:true,name:{not:name}},data:{isActive:false}})
 }
 // Create admin metadata only for the eight current BST programs.
 // Existing admin edits are kept; do not silently revert statuses on seed.
 for(const p of data.programs){
  const program=await prisma.educationProgram.findFirst({
   where:{institutionId:institutionIds[p.institution],specialtyId:specIds[p.specialty],eligibleAfter:p.grade}
  })
  if(!program)continue
  const specialty=data.specialties.find(s=>s.slug===p.specialty)!
  const exists=await prisma.adminDirection.findUnique({where:{programId:program.id}})
  if(!exists)await prisma.adminDirection.create({data:{
   programId:program.id,name:program.nameUz,code:p.specialty.toUpperCase().replace(/-/g,'_'),
   description:specialty.descUz,durationYears:parseInt(program.duration||'2',10)||2,
   educationForm:p.dual?'dual':'kunduzgi',status:program.isActive?'active':'inactive'
  }})
 }
 const adminPhone=process.env.BST_ADMIN_PHONE?.replace(/[^\d+]/g,'')
 if(adminPhone && /^\+998\d{9}$/.test(adminPhone)){
  const legacyEmail=process.env.BST_ADMIN_EMAIL?.trim().toLowerCase()
  const oldAdmin=legacyEmail?await prisma.user.findUnique({where:{email:legacyEmail}}):null
  const byPhone=await prisma.user.findUnique({where:{phone:adminPhone}})
  if(byPhone){await prisma.user.update({where:{id:byPhone.id},data:{role:'admin'}})}
  else if(oldAdmin){await prisma.user.update({where:{id:oldAdmin.id},data:{phone:adminPhone,role:'admin'}})}
  else{await prisma.user.create({data:{phone:adminPhone,role:'admin'}})}
  console.log(`Administrator phone configured`)
 } else console.log('Admin not configured: set BST_ADMIN_PHONE to +998XXXXXXXXX in apps/api/.env')
 console.log(`Seed complete: v3 with ${data.questions.length} questions; ${data.programs.length} BST program groups, sources to be verified before official admission claims.`)
}
main().catch(e=>{console.error(e);process.exit(1)}).finally(()=>prisma.$disconnect())
