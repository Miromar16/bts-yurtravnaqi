/** Explains why an already-completed assessment has no matching programs.
 *  Does not loosen admission restrictions or invent dual-education programs.
 */
export type NoRecommendationReason = 'mode' | 'city' | 'grade' | 'catalog'
export type AvailableStudyMode = 'day' | 'dual' | 'evening'
export interface AvailabilityProgram {
  eligibleAfter:string
  city:string
  mode:string
  admissionDetails:string|null
}
export interface AvailabilityFilters {
  grade:number
  city:string|null|undefined
  willingToMove:boolean
  preferredMode:string
}
const gradeAllows=(eligibleAfter:string,grade:number)=>{
 if(!Number.isInteger(grade)||grade<5||grade>11)return false
 if(grade<=8)return ['NINE','ELEVEN','BOTH'].includes(eligibleAfter)
 if(grade===9)return ['NINE','BOTH'].includes(eligibleAfter)
 return ['ELEVEN','BOTH'].includes(eligibleAfter)
}
const cityKey=(name:string)=>{
  const s=name.toLocaleLowerCase().trim()
  if(['buxoro','бухара','bukhara'].includes(s))return 'bukhara'
  if(['toshkent','toşkent','ташкент','tashkent'].includes(s))return 'tashkent'
  return s
}
export function studyModeMatches(program:Pick<AvailabilityProgram,'mode'|'admissionDetails'>,preferredMode:string):boolean{
  return preferredMode==='any'||program.mode===preferredMode||
    (preferredMode==='dual'&&/dual/i.test(program.admissionDetails||''))
}
export function diagnoseNoRecommendations(programs:readonly AvailabilityProgram[],filters:AvailabilityFilters){
  const byGrade=programs.filter(p=>gradeAllows(p.eligibleAfter,filters.grade))
  const byCity=byGrade.filter(p=>!filters.city||filters.willingToMove||cityKey(p.city)===cityKey(filters.city))
  const hasModeMatch=byCity.some(p=>studyModeMatches(p,filters.preferredMode))
  const availableModes=[...new Set(byCity.flatMap(p=>[
    ...(['day','dual','evening'].includes(p.mode)?[p.mode as AvailableStudyMode]:[]),
    ...(/dual/i.test(p.admissionDetails||'')?['dual' as AvailableStudyMode]:[])
  ]))]
  const reason:NoRecommendationReason=hasModeMatch?'catalog':byCity.length?'mode':byGrade.length?'city':programs.length?'grade':'catalog'
  return{reason,availableModes}
}
