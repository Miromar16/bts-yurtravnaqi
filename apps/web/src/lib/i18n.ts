import {politeQuestionPrompts} from './polite-questions'
import englishUi from './en-ui.json'
import questionEnglish from './question-en.json'
import {modernUz} from './uz'

export type AppLanguage = 'uz' | 'en' | 'ru'

// The first argument is the Russian source and English lookup key; the second
// is the Uzbek copy. Users see only the selected UZ, RU or EN language.
const en = englishUi as Record<string,string>
type TranslatedQuestion={prompt:string;options:string[];uzUpdated?:string;uzOptionsUpdated?:string[];legacyUz?:string;legacyUzOptions?:string[]}
const questionTranslations=questionEnglish as Record<string,TranslatedQuestion>
export function translate(lang:AppLanguage, key:string, uz:string):string {
  if(lang==='uz')return modernUz(uz)
  if(lang==='ru')return key
  if(!(key in en) && import.meta.env.DEV)console.warn('[BST i18n] English label missing:',key)
  return en[key] || uz
}

export function questionPrompt(q:any,lang:AppLanguage):string {
  if(lang==='en')return questionTranslations[q?.code]?.prompt || q?.promptUz || ''
  if(lang==='ru'){const raw=q?.promptRu||'';const entry=politeQuestionPrompts[q?.code];return entry&&raw===entry.ru[0]?entry.ru[1]:raw}
  const entry=questionTranslations[q?.code]
  const current=modernUz(q?.promptUz||'')
  const polite=politeQuestionPrompts[q?.code]
  if(polite && current===modernUz(polite.uz[0]))return modernUz(polite.uz[1])
  // Keep custom question edits from the admin panel. Rewrite only legacy seed text.
  if(entry?.uzUpdated && entry?.legacyUz && current===modernUz(entry.legacyUz))return modernUz(entry.uzUpdated)
  return current
}
export function questionOption(q:any,option:any,index:number,lang:AppLanguage):string {
  if(lang==='en')return questionTranslations[q?.code]?.options?.[index] || option?.textUz || ''
  if(lang==='ru')return option?.textRu||''
  const entry=questionTranslations[q?.code]
  const current=modernUz(option?.textUz||'')
  if(entry?.uzOptionsUpdated?.[index] && entry?.legacyUzOptions?.[index] && current===modernUz(entry.legacyUzOptions[index]))return modernUz(entry.uzOptionsUpdated[index])
  return current
}
const specs:Record<string,{name:string,description:string}>={
  'bank-inspector':{name:'Banking inspector',description:'Explore banking transactions, documents and basic financial controls.'},
  'digital-data':{name:'Digital information processing specialist',description:'Work with digital documents, spreadsheets and structured data.'},
  'it-networks':{name:'Computer networks and IT service',description:'Configure networks, connect devices and assist computer users.'},
  'graphic-design':{name:'Graphic and design technology',description:'Create digital graphics, layouts and visual communication materials.'},
  'taxation':{name:'Taxation and tax administration',description:'Explore tax records, reporting and financial calculations.'},
  'logistics':{name:'Logistics',description:'Plan routes, deliveries, orders and warehouse processes.'},
  'cybersecurity':{name:'Information security',description:'Learn access protection, safe accounts and data security.'},
  'telecom':{name:'Telecommunications technology',description:'Explore communication networks, signals and telecommunications equipment.'},
  accounting:{name:'Accounting',description:'Working with financial documents and accurate calculations.'},
  finance:{name:'Finance and economic analysis',description:'Analyzing financial data and planning budgets.'},
  business:{name:'Management and entrepreneurship',description:'Coordinating projects, teams and business processes.'},
  software:{name:'Software development',description:'Building websites, applications and digital services.'},
  design:{name:'Digital design',description:'Creating visual solutions, interfaces and user experiences.'},
  marketing:{name:'Marketing and communications',description:'Understanding audiences, communication and promotion.'},
  'it-support':{name:'Computer systems and IT support',description:'Setting up devices, solving technical problems and supporting users.'},
  tourism:{name:'Hospitality and tourism',description:'Working with guests and organizing quality services.'},
  data:{name:'Data analytics',description:'Processing information and finding patterns in data.'}
}
const institutions:Record<string,{name:string,description:string}>={
  'Buxoro Soliq Texnikumi':{name:'Buxoro Soliq Texnikumi',description:'Bukhara Tax Technical College. The programs shown in this demo must be verified by the administration.'},
  'Namuna kasb-hunar texnikumi':{name:'Sample vocational college',description:'Fictional educational institution for interface demonstration.'},
  'Namuna universitet':{name:'Sample university',description:'Fictional university for exploring education paths after grade 11.'}
}
export function programName(program:any,lang:AppLanguage):string {
  if(lang==='en')return specs[program?.specialty?.slug]?.name || program?.nameUz || ''
  if(lang==='ru')return program?.nameRu||''
  return modernUz(program?.nameUz||'')
}
export function specialtyDescription(specialty:any,lang:AppLanguage):string {
  if(lang==='en')return specs[specialty?.slug]?.description || specialty?.descriptionUz || ''
  if(lang==='ru')return specialty?.descriptionRu||''
  return modernUz(specialty?.descriptionUz||'')
}
export function institutionName(inst:any,lang:AppLanguage):string {
  if(lang==='en')return institutions[inst?.nameUz]?.name || inst?.nameUz || ''
  if(lang==='ru')return inst?.nameRu||''
  return modernUz(inst?.nameUz||'')
}
export function institutionDescription(inst:any,lang:AppLanguage):string {
  if(lang==='en')return institutions[inst?.nameUz]?.description || inst?.descriptionUz || ''
  if(lang==='ru')return inst?.descriptionRu||''
  return modernUz(inst?.descriptionUz||'')
}
export function durationLabel(value:string|undefined|null,lang:AppLanguage):string {
  if(!value)return lang==='en'?'Not specified':lang==='ru'?'Не указано':'Körsatilmagan'
  return lang==='en'?value.replace(/(\d+)\s+(?:yil|года?)/g,'$1 years'):lang==='ru'?value.replace(/(\d+)\s*yil/g,'$1 года'):modernUz(value)
}
export function sectionLabel(section:string,lang:AppLanguage):string {
 const sections:Record<string,{uz:string,en:string,ru:string}>={
  interests:{uz:'Qiziqişlaringiz',en:'Your interests',ru:'Ваши интересы'},
  skills:{uz:'Muammolarni yeçiş',en:'Problem-solving',ru:'Решение задач'},
  scenarios:{uz:'Hayotiy vaziyatlar',en:'Real-life situations',ru:'Жизненные ситуации'},
  preferences:{uz:'Afzalliklaringiz',en:'Your preferences',ru:'Ваши предпочтения'},
  plans:{uz:'Kelajak rejalaringiz',en:'Your plans',ru:'Планы на будущее'}
 }
 return sections[section]?.[lang]||section
}

export function cityLabel(city:string|undefined|null,lang:AppLanguage):string {
  const value=city||''
  if(lang==='uz')return modernUz(value)
  if(lang==='ru')return ({Buxoro:'Бухара',Toşkent:'Ташкент',Toshkent:'Ташкент',Samarqand:'Самарканд',Navoiy:'Навои'} as Record<string,string>)[value]||value
  const known:Record<string,string>={Buxoro:'Bukhara',Toşkent:'Tashkent',Toshkent:'Tashkent',Samarqand:'Samarkand',Navoiy:'Navoi'}
  return known[value]||value
}

/** mode=day for all BST programs; dual is a parallel work-study format. */
export function programFormat(program:any,lang:AppLanguage):string {
 const dual=String(program?.admissionDetails||'').toLowerCase().includes('dual') ||
   (program?.groups||[]).some((g:any)=>String(g?.schedule||'').toLowerCase().includes('dual'))
 if(lang==='en')return dual?'Daytime · Dual work-study':'Daytime'
 if(lang==='ru')return dual?'Дневная · Дуальное обучение':'Дневная'
 return dual?'Kunduzgi · Dual ta’lim':'Kunduzgi'
}
