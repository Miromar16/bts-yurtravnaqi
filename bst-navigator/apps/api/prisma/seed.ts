import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'node:fs'
import bcrypt from 'bcryptjs'
const { hash } = bcrypt
const prisma = new PrismaClient()
type SeedData = {
  questions: {section:string;ru:string;uz:string;options:{ru:string;uz:string;impact:Record<string,number>}[]}[];
  specialties:{slug:string;ru:string;uz:string;descRu:string;descUz:string;dims:Record<string,number>}[];
  institutions:{slug:string;ru:string;uz:string;city:string;type:string;ruDescription:string;uzDescription:string}[];
  programs:{institution:string;specialty:string;grade:string;duration:string;language:string}[];
}
const data:SeedData = JSON.parse(readFileSync(new URL('./seed-data.json',import.meta.url),'utf8'))
async function main(){
 const version=await prisma.testVersion.upsert({where:{version:1},create:{version:1,isPublished:true},update:{isPublished:true}})
 for (let i=0;i<data.questions.length;i++){
   const q=data.questions[i]
   const saved=await prisma.question.upsert({where:{code:`q${String(i+1).padStart(2,'0')}`},create:{code:`q${String(i+1).padStart(2,'0')}`,testVersionId:version.id,section:q.section,promptRu:q.ru,promptUz:q.uz,position:i+1},update:{section:q.section,promptRu:q.ru,promptUz:q.uz,position:i+1}})
   if(await prisma.answerOption.count({where:{questionId:saved.id}})===0){
    await prisma.answerOption.createMany({data:q.options.map((o,index)=>({questionId:saved.id,textRu:o.ru,textUz:o.uz,impactJson:JSON.stringify(o.impact),position:index}))})
   }
 }
 const specIds:Record<string,string>={}
 for(const s of data.specialties){
   const v=await prisma.specialty.upsert({where:{slug:s.slug},create:{slug:s.slug,nameRu:s.ru,nameUz:s.uz,descriptionRu:s.descRu,descriptionUz:s.descUz,dimensionsJson:JSON.stringify(s.dims)},update:{nameRu:s.ru,nameUz:s.uz,descriptionRu:s.descRu,descriptionUz:s.descUz,dimensionsJson:JSON.stringify(s.dims)}})
   specIds[s.slug]=v.id
 }
 const institutionIds:Record<string,string>={}
 for(const inst of data.institutions){
   let v=await prisma.institution.findFirst({where:{nameUz:inst.uz}})
   if (!v)v=await prisma.institution.create({data:{nameRu:inst.ru,nameUz:inst.uz,city:inst.city,type:inst.type,descriptionRu:inst.ruDescription,descriptionUz:inst.uzDescription,status:'DEMO'}})
   institutionIds[inst.slug]=v.id
 }
 for(const p of data.programs){
  const iid=institutionIds[p.institution],sid=specIds[p.specialty]
  let v=await prisma.educationProgram.findFirst({where:{institutionId:iid,specialtyId:sid,eligibleAfter:p.grade}})
  if(!v)v=await prisma.educationProgram.create({data:{institutionId:iid,specialtyId:sid,nameRu:data.specialties.find(s=>s.slug===p.specialty)!.ru,nameUz:data.specialties.find(s=>s.slug===p.specialty)!.uz,duration:p.duration,language:p.language,eligibleAfter:p.grade,status:'DEMO',isActive:true}})
  const name=`DEMO-${p.specialty.toUpperCase()}-${p.language.toUpperCase()}`
  const g=await prisma.studyGroup.findFirst({where:{programId:v.id,name}})
  if(!g)await prisma.studyGroup.create({data:{programId:v.id,name,language:p.language,schedule:'Расписание не подтверждено',status:'DEMO',seats:null}})
 }
 const adminEmail=process.env.BST_ADMIN_EMAIL?.trim().toLowerCase()
 const adminPassword=process.env.BST_ADMIN_PASSWORD
 if(adminEmail && adminPassword && adminPassword.length>=12){
  await prisma.user.upsert({where:{email:adminEmail},create:{email:adminEmail,passwordHash:await hash(adminPassword,12),role:'admin'},update:{role:'admin',passwordHash:await hash(adminPassword,12)}})
  console.log(`Administrator configured: ${adminEmail}`)
 }else{ console.log('Admin not created: define BST_ADMIN_EMAIL and a BST_ADMIN_PASSWORD of at least 12 characters in apps/api/.env') }
 console.log(`Seed complete: ${data.questions.length} questions; ${data.programs.length} clearly marked DEMO programs.`)
}
main().catch(e=>{console.error(e);process.exit(1)}).finally(()=>prisma.$disconnect())
