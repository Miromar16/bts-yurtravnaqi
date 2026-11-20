/** Stable, non-mutating highest-match-first order for both new and saved reports. */
export function rankByMatch<T extends {score:number;rank?:number;program?:{id:string}}>(rows:readonly T[]):T[]{
 return [...rows].sort((a,b)=>Number(b.score)-Number(a.score)
   || Number(a.rank||0)-Number(b.rank||0)
   || String(a.program?.id||'').localeCompare(String(b.program?.id||'')))
}
