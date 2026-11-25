/** Bukhara CITY educational establishments.
 * Source: EduStats catalog (68 entries; community-reviewed, not an official government register)
 * https://edustats.uz/maktablar/buxoro/buxoro-shahri/ (checked 2026-11-20).
 * Numbered and specialist listings can overlap; listed verbatim as distinguishable choices.
 * "Boshqa maktab" permits applicants from other cities without free-text invention.
 */
export const BUKHARA_SCHOOLS = [
 ...Array.from({length:45},(_,i)=>`${i+1}-sonli umumiy o‘rta ta’lim maktabi`),
 '123-sonli umumiy o‘rta ta’lim maktabi',
 '2-IDUM (ixtisoslashtirilgan maktab-internat)',
 'Abdurauf Fitrat nomidagi Buxoro maqom san’atiga ixtisoslashtirilgan maktab-internati',
 'Abu Ali ibn Sino nomidagi ixtisoslashtirilgan maktabning Buxoro filiali',
 'Abu Hafs International School (Farjak)',
 'Al Buxoriy Avlodlari nodavlat ta’lim muassasasi',
 'Buxoro Innovatsion Ta’lim va Tibbiyot Universiteti xususiy maktabi',
 'Buxoro ixtisoslashtirilgan san’at maktab-internati',
 'Buxoro ixtisoslashtirilgan san’at maktabi',
 'Buxoro shahar 24-son “Nurli maskan” ixtisoslashtirilgan maktab-internati',
 'Buxoro shahar 27-son ixtisoslashtirilgan maktab-internati',
 'Buxoro shahar 123-son ixtisoslashtirilgan maktab-internati',
 'Buxoro shahar olimpiya va milliy sport turlari davlat ixtisoslashtirilgan maktab-internati',
 'Buxoro shahridagi Prezident maktabi',
 'Farobiy International School',
 'Muhammad al-Xorazmiy nomidagi ixtisoslashtirilgan maktab (Buxoro filiali)',
 'Muxtor Ashrafiy nomidagi ijod maktabi',
 'Naqshband xususiy maktabi',
 'New Star School Plus xususiy maktabi',
 'Odnoklassniki xususiy maktabi',
 'Oxford Academy of Bukhara',
 'Prezident maktabi (Buxoro)',
 'The Knowledge Academy xususiy maktabi',
] as const
export const OTHER_SCHOOL='Boshqa maktab (ro‘yxatda yo‘q)'
export const SCHOOL_OPTIONS:readonly string[]=[...BUKHARA_SCHOOLS,OTHER_SCHOOL]
export function isKnownSchool(s:string):boolean{return SCHOOL_OPTIONS.includes(s)}


/** Display-only translations. Form values remain the canonical Uzbek school names
 * so existing applications and server-side isKnownSchool() validation keep working.
 */
const translatedSchools: Record<string, {ru:string; en:string}> = {
 '2-IDUM (ixtisoslashtirilgan maktab-internat)': {
  ru:'Специализированная школа-интернат № 2 (IDUM)', en:'Specialized Boarding School No. 2 (IDUM)'},
 'Abdurauf Fitrat nomidagi Buxoro maqom san’atiga ixtisoslashtirilgan maktab-internati': {
  ru:'Специализированная школа-интернат искусства макома имени Абдурауфа Фитрата', en:'Abdurauf Fitrat Specialized Maqom Arts Boarding School'},
 'Abu Ali ibn Sino nomidagi ixtisoslashtirilgan maktabning Buxoro filiali': {
  ru:'Бухарский филиал специализированной школы имени Абу Али ибн Сино', en:'Bukhara branch of the Abu Ali ibn Sino Specialized School'},
 'Abu Hafs International School (Farjak)': {
  ru:'Abu Hafs International School (Фарджак)', en:'Abu Hafs International School (Farjak)'},
 'Al Buxoriy Avlodlari nodavlat ta’lim muassasasi': {
  ru:'Частная школа «Al Buxoriy Avlodlari»', en:'Al Buxoriy Avlodlari Private School'},
 'Buxoro Innovatsion Ta’lim va Tibbiyot Universiteti xususiy maktabi': {
  ru:'Частная школа Бухарского университета инновационного образования и медицины', en:'Bukhara Innovation Education and Medical University Private School'},
 'Buxoro ixtisoslashtirilgan san’at maktab-internati': {
  ru:'Бухарская специализированная школа-интернат искусств', en:'Bukhara Specialized Arts Boarding School'},
 'Buxoro ixtisoslashtirilgan san’at maktabi': {
  ru:'Бухарская специализированная школа искусств', en:'Bukhara Specialized Arts School'},
 'Buxoro shahar 24-son “Nurli maskan” ixtisoslashtirilgan maktab-internati': {
  ru:'Специализированная школа-интернат № 24 «Nurli maskan» (Бухара)', en:'Nurli Maskan Specialized Boarding School No. 24, Bukhara'},
 'Buxoro shahar 27-son ixtisoslashtirilgan maktab-internati': {
  ru:'Специализированная школа-интернат № 27 (Бухара)', en:'Specialized Boarding School No. 27, Bukhara'},
 'Buxoro shahar 123-son ixtisoslashtirilgan maktab-internati': {
  ru:'Специализированная школа-интернат № 123 (Бухара)', en:'Specialized Boarding School No. 123, Bukhara'},
 'Buxoro shahar olimpiya va milliy sport turlari davlat ixtisoslashtirilgan maktab-internati': {
  ru:'Бухарская государственная школа-интернат олимпийских и национальных видов спорта', en:'Bukhara State Olympic and National Sports Boarding School'},
 'Buxoro shahridagi Prezident maktabi': {
  ru:'Президентская школа в Бухаре', en:'Presidential School in Bukhara'},
 'Farobiy International School': {
  ru:'Farobiy International School', en:'Farobiy International School'},
 'Muhammad al-Xorazmiy nomidagi ixtisoslashtirilgan maktab (Buxoro filiali)': {
  ru:'Бухарский филиал специализированной школы имени Мухаммада аль-Хорезми', en:'Bukhara branch of the Muhammad al-Khwarizmi Specialized School'},
 'Muxtor Ashrafiy nomidagi ijod maktabi': {
  ru:'Школа творчества имени Мухтара Ашрафи', en:'Mukhtar Ashrafi Creative School'},
 'Naqshband xususiy maktabi': {
  ru:'Частная школа «Naqshband»', en:'Naqshband Private School'},
 'New Star School Plus xususiy maktabi': {
  ru:'Частная школа «New Star School Plus»', en:'New Star School Plus Private School'},
 'Odnoklassniki xususiy maktabi': {
  ru:'Частная школа «Odnoklassniki»', en:'Odnoklassniki Private School'},
 'Oxford Academy of Bukhara': {
  ru:'Oxford Academy of Bukhara', en:'Oxford Academy of Bukhara'},
 'Prezident maktabi (Buxoro)': {
  ru:'Президентская школа (Бухара)', en:'Presidential School (Bukhara)'},
 'The Knowledge Academy xususiy maktabi': {
  ru:'Частная школа «The Knowledge Academy»', en:'The Knowledge Academy Private School'}
}

export function schoolLabel(school:string,lang:'ru'|'uz'|'en'):string{
 if(lang==='uz')return school
 if(school===OTHER_SCHOOL)return lang==='ru'?'Другая школа (нет в списке)':'Other school (not listed)'
 const numbered=/^(\d+)-sonli umumiy o‘rta ta’lim maktabi$/.exec(school)
 if(numbered)return lang==='ru'?`Общеобразовательная школа № ${numbered[1]}`:`Public School No. ${numbered[1]}`
 return translatedSchools[school]?.[lang]||school
}
