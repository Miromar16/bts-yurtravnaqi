// D1 has atomic batch(), but does not support Prisma interactive transactions.
// Only server-owned table/column names enter SQL; all values are bound parameters.
const columns={
 AdmissionApplication:['status'],ConsultationRequest:['status'],Question:['promptRu','promptUz','isRequired'],
 Institution:['nameRu','nameUz','city','type','descriptionRu','descriptionUz','status','lastVerifiedAt','updatedAt'],
 EducationProgram:['institutionId','specialtyId','nameRu','nameUz','eligibleAfter','language','duration','mode','status','isActive','admissionDetails','lastVerifiedAt'],
 StudyGroup:['programId','name','language','schedule','seats','status','isActive','updatedAt'],
} as const
type Table=keyof typeof columns
export function auditStatement(db:D1Database,actorId:string,action:string,entityId:string){
 return db.prepare('INSERT INTO AdminAuditLog (id,actorId,action,entityId) VALUES (?,?,?,?)').bind(crypto.randomUUID(),actorId,action,entityId)
}
export async function auditedD1Write<T>(db:D1Database,actorId:string,action:string,table:Table,args:{where?:{id:string};data:Record<string,unknown>},read:(id:string)=>Promise<T>):Promise<T>{
 if(!Object.hasOwn(columns,table))throw Error('Unsupported audit table')
 const id=args.where?.id||crypto.randomUUID(),data={...args.data}
 if(table==='Institution'||table==='StudyGroup')data.updatedAt=new Date()
 const keys=Object.keys(data).filter(key=>data[key]!==undefined)
 if(keys.some(key=>!(columns[table] as readonly string[]).includes(key)))throw Error('Unsupported audit column')
 const values=keys.map(key=>{
  const value=data[key]
  if(value instanceof Date)return value.toISOString()
  if(typeof value==='boolean')return value?1:0
  if(value===null||typeof value==='string'||typeof value==='number')return value
  throw Error('Unsupported database value')
 })
 const mutation=args.where
  ?db.prepare(keys.length?`UPDATE "${table}" SET ${keys.map(key=>`"${key}"=?`).join(',')} WHERE id=?`:`UPDATE "${table}" SET id=id WHERE id=?`).bind(...values,id)
  :db.prepare(`INSERT INTO "${table}" (id,${keys.map(key=>`"${key}"`).join(',')}) VALUES (?,${keys.map(()=>'?').join(',')})`).bind(id,...values)
 const log=db.prepare(`INSERT INTO AdminAuditLog (id,actorId,action,entityId) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM "${table}" WHERE id=?)`).bind(crypto.randomUUID(),actorId,action,id,id)
 const results=await db.batch([mutation,log])
 if(!results[0].meta.changes)throw Object.assign(Error('Record not found'),{status:404})
 return read(id)
}
