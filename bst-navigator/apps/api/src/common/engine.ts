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
 return (grade===9 && ['NINE','BOTH'].includes(eligibleAfter))||(grade===11 && ['ELEVEN','BOTH'].includes(eligibleAfter))
}
