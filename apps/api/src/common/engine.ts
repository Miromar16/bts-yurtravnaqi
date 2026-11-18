// This is transparent, deterministic preference matching, NOT clinical testing or an LLM.
export const DIMENSIONS=['analytics','technology','communication','management','creativity','practice'] as const
export type Dimension=typeof DIMENSIONS[number]
export type Scores=Record<Dimension,number>
export interface ScoredAnswer { options:{impactJson:string}[] }
export interface ScoredProgram {id:string;specialty:{dimensionsJson:string}}
const blank=():Scores=>({analytics:0,technology:0,communication:0,management:0,creativity:0,practice:0})
export function calculateCompetencies(answers:ScoredAnswer[]):Scores{
 const totals=blank()
 for(const answer of answers){for(const option of answer.options){
   const impact=JSON.parse(option.impactJson) as Partial<Scores>
   for(const d of DIMENSIONS) totals[d]+=Math.max(0,Number(impact[d])||0)
 }}
 const max=Math.max(1,...Object.values(totals))
 return Object.fromEntries(DIMENSIONS.map(d=>[d,Math.round(100*totals[d]/max)])) as Scores
}
export function matchProgram(profile:Scores,target:Scores):number{
 const lengthP=Math.sqrt(DIMENSIONS.reduce((sum,d)=>sum+profile[d]**2,0))
 const lengthT=Math.sqrt(DIMENSIONS.reduce((sum,d)=>sum+target[d]**2,0))
 if(!lengthP || !lengthT)return 0
 const dot=DIMENSIONS.reduce((sum,d)=>sum+profile[d]*target[d],0)
 const cosine=dot/(lengthP*lengthT)
 const distance=DIMENSIONS.reduce((sum,d)=>sum+Math.abs(profile[d]-target[d]),0)/(DIMENSIONS.length*100)
 return Math.max(0,Math.min(100,Math.round(100*(0.72*cosine+0.28*(1-distance)))))
}
export function topStrengths(profile:Scores,target:Scores){
 return [...DIMENSIONS].sort((a,b)=>profile[b]*target[b]-profile[a]*target[a]).slice(0,3)
}
export function eligibleForGrade(eligibleAfter:string,grade:number):boolean{
 // Grade 5–8: career exploration only, not admission eligibility.
 if(!Number.isInteger(grade)||grade<5||grade>11)return false
 if(grade<=8)return ['NINE','ELEVEN','BOTH'].includes(eligibleAfter)
 if(grade===9)return ['NINE','BOTH'].includes(eligibleAfter)
 // Grade 10–11: future options after completing grade 11.
 return ['ELEVEN','BOTH'].includes(eligibleAfter)
}

// Version 3 questionnaire includes gentle preferences about concrete study
// tracks. These keys are embedded into impactJson, leaving the 6-axis radar
// and all earlier answer records fully compatible.
export const TRACK_SLUGS=['bank-inspector','digital-data','it-networks','graphic-design','taxation','logistics','cybersecurity','telecom'] as const
export type TrackSlug=typeof TRACK_SLUGS[number]
export type TrackScores=Record<TrackSlug,number>
export function calculateTrackAffinities(answers:ScoredAnswer[]):TrackScores{
 const totals=Object.fromEntries(TRACK_SLUGS.map(slug=>[slug,0])) as TrackScores
 for(const answer of answers)for(const option of answer.options){
  const weights=JSON.parse(option.impactJson) as Record<string,number>
  for(const slug of TRACK_SLUGS)totals[slug]+=Math.max(0,Number(weights[`track:${slug}`])||0)
 }
 const maximum=Math.max(...Object.values(totals))
 if(maximum===0)return totals // older test versions did not have track keys
 return Object.fromEntries(TRACK_SLUGS.map(slug=>[slug,Math.round(100*totals[slug]/maximum)])) as TrackScores
}
export function matchTrackProgram(profile:Scores,target:Scores,affinity:TrackScores,slug:string):number{
 const common=matchProgram(profile,target)
 // Keep the previous score semantics for old results and any custom tracks.
 if(!TRACK_SLUGS.includes(slug as TrackSlug)||!Object.values(affinity).some(v=>v>0))return common
 return Math.max(0,Math.min(100,Math.round(0.70*common+0.30*affinity[slug as TrackSlug])))
}
