// Shared strict-format checks for Russian and Uzbek names.
// A string heuristic cannot prove that a name is real; unusual real names
// must be reviewed by the admissions team rather than silently deleted.
export function normalizePersonName(value:string):string{
 const clean=String(value||'').normalize('NFC').replace(/[^\p{L}\p{M}\s'’‘ʻʼ\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,120)
 return clean.split(' ').map((part,i)=>{
  const lower=part.toLocaleLowerCase()
  if(i>1 && ['qizi',"o'g'li",'o‘g‘li','oʻgʻli','oʼgʼli'].includes(lower)) return lower
  return lower.replace(/(^|[-'’‘ʻʼ])([\p{L}])/gu,(_m,sep,ch:string)=>sep+ch.toLocaleUpperCase())
 }).join(' ')
}
const tokenPattern=/^[\p{L}\p{M}]+(?:[-'’‘ʻʼ][\p{L}\p{M}]+)*$/u
const vowel=/[aeiouyаeёиоуыэюяәөүі]/iu
const vowelsLatin=/[aeiouy]/iu
const vowelsCyrillic=/[аеёиоуыэюяәөүі]/iu
function plausiblePart(value:string):boolean{
 const letters=value.replace(/[-'’‘ʻʼ]/g,'')
 if(letters.length<2||letters.length>32||!tokenPattern.test(value))return false
 // Reject obviously artificial repeats like "омамамарггкааа", but allow double letters (Muhammad).
 if(/(.)\1\1/iu.test(letters))return false
 if(/(.{2,4})\1\1/iu.test(letters))return false
 if(!vowel.test(letters))return false
 // Reject long, low-diversity letter sequences such as "оарорававраро".
 // This is only a heuristic, not proof that a personal name is authentic.
 const diversity=new Set(Array.from(letters.toLocaleLowerCase())).size
 if(letters.length>=10 && (diversity<=4 || diversity/letters.length<0.36))return false
 if(/[a-z]/iu.test(letters)&&/[\u0400-\u04ff]/iu.test(letters))return false
 const latin=Boolean(vowelsLatin.test(letters))
 const noVowelRun=latin ? /[bcdfghjklmnpqrstvwxz]{6}/iu : /[бвгджзйклмнпрстфхцчшщъь]{6}/iu
 if(noVowelRun.test(letters))return false
 return true
}
// Never use an allowlist to validate first names: legitimate Uzbek, Russian and
// other names have many rare or regional spellings. We validate only structure.
// This deliberately cannot prove that a submitted name belongs to a real person.
const obviousPlaceholder=/^(?:test|testing|тест|тестовый|hello|привет|qwerty(?:uiop)?|йцукен(?:гшщ)?|asdf(?:ghjkl)?|фыва(?:прол)?|zxcv(?:bnm)?|ячсм(?:ить)?|admin|username|nickname)$/iu
function plausibleFreeNamePart(value:string):boolean{
 if(!plausiblePart(value))return false
 const letters=value.replace(/[-'’‘ʻʼ]/g,'').toLocaleLowerCase()
 if(obviousPlaceholder.test(letters))return false
 // Repeated chunks and keyboard walks are typical dummy data, not names.
 if(/^(.{2,8})\1$/iu.test(letters))return false
 if(/qwert|asdf|zxcv|йцук|фыва|ячсм/iu.test(letters))return false
 return true
}
// For the test introduction and profile, a single name or two name parts is
// enough, in either order. The admission application requires at least two.
export function isPlausibleNickname(value:string):boolean{
 const trimmed=String(value||'').trim()
 if(!trimmed || trimmed.length>80)return false
 const words=trimmed.split(/\s+/)
 if(words.length<1 || words.length>2)return false
 if(!words.every(plausibleFreeNamePart))return false
 // Do not accept mixed Latin/Cyrillic tokens or mixed scripts across tokens.
 const scripts=words.map(word=> /[а-яё\u0400-\u04ff]/iu.test(word) ? 'cyr' : 'lat')
 return new Set(scripts).size===1
}
export function isPlausibleFullName(value:string):boolean{
 const trimmed=String(value||'').trim()
 const parts=trimmed.split(/\s+/)
 if(parts.length<2 || parts.length>4)return false
 if(!parts.every(plausibleFreeNamePart))return false
 const alphabet=parts.map(p=>/[\u0400-\u04ff]/iu.test(p)?'cyr':'lat')
 if(new Set(alphabet).size>1)return false
 if(parts.length===4&&!/^(qizi|o['’‘ʻʼ]g['’‘ʻʼ]li)$/iu.test(parts[3]))return false
 if(parts.length===3 && /^(qizi|o['’‘ʻʼ]g['’‘ʻʼ]li)$/iu.test(parts[2]))return false
 return true
}

// The admission application accepts surname and first name, with an optional
// patronymic; the test introduction and profile also accept a single name.
export function isPlausibleProfileName(value:string):boolean{
 return isPlausibleNickname(value) || isPlausibleFullName(value)
}
