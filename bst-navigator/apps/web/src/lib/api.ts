export async function api<T=any>(path:string,options:RequestInit={}):Promise<T>{
 const response=await fetch(`/api${path}`,{...options,credentials:'include',headers:{'Content-Type':'application/json',...(options.headers||{})}})
 let body:any
 try{body=await response.json()}catch{body={}}
 if(!response.ok)throw new Error(body.error||`Ошибка HTTP ${response.status}`)
 return body as T
}
export const post=(path:string,data:any)=>api(path,{method:'POST',body:JSON.stringify(data)})
export const put=(path:string,data:any)=>api(path,{method:'PUT',body:JSON.stringify(data)})
export const patch=(path:string,data:any)=>api(path,{method:'PATCH',body:JSON.stringify(data)})
export const del=(path:string)=>api(path,{method:'DELETE'})
export const dimLabels:Record<string,{ru:string,uz:string}>={
 analytics:{ru:'Аналитика',uz:'Tahlil'},technology:{ru:'Технологии',uz:'Texnologiya'},
 communication:{ru:'Коммуникация',uz:'Muloqot'},management:{ru:'Управление',uz:'Boshqaruv'},
 creativity:{ru:'Творчество',uz:'Ijodkorlik'},practice:{ru:'Практика',uz:'Amaliyot'}
}
export const gradeLabel=(grade:number,lang:string)=>grade===9?(lang==='ru'?'После 9-го класса':'9-sinfdan keyin'):(lang==='ru'?'После 11-го класса':'11-sinfdan keyin')
