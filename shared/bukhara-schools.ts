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
export function isKnownSchool(s:string):boolean{return SCHOOL_OPTIONS.includes(s)||admissionSchoolValues.has(s)}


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
 const entry=admissionSchoolByValue.get(school)
 if(entry)return `${schoolAreaLabel(entry.area,lang)} — ${admissionSchoolName(entry,lang)}`
 if(lang==='uz')return school
 if(school===OTHER_SCHOOL)return lang==='ru'?'Другая школа (нет в списке)':'Other school (not listed)'
 const numbered=/^(\d+)-sonli umumiy o‘rta ta’lim maktabi$/.exec(school)
 if(numbered)return lang==='ru'?`Общеобразовательная школа № ${numbered[1]}`:`Public School No. ${numbered[1]}`
 return translatedSchools[school]?.[lang]||school
}

// Admission catalog from the supplied workbooks: Buxoro viloyati maktab.xlsx / Лист2
// and Хусусий мактаблар.xls / нодавлат ва бошқа вазирлик. Duplicate rows removed.
// The existing school column stores the district, name and type; no schema change.
export type AdmissionSchoolRegion='city'|'region'
export type AdmissionSchoolType='public'|'private'
type SchoolLang='uz'|'ru'|'en'
export type AdmissionSchool={area:string;name:string;type:AdmissionSchoolType;value:string;other?:boolean}
const areaLabels:Record<string,[string,string]> = {
 "Buxoro shahar": [
  "Бухара (город)",
  "Bukhara city"
 ],
 "Buxoro tumani": [
  "Бухарский район",
  "Bukhara district"
 ],
 "Kogon shahar": [
  "Каган (город)",
  "Kagan city"
 ],
 "Kogon tumani": [
  "Каганский район",
  "Kagan district"
 ],
 "G‘ijduvon tumani": [
  "Гиждуванский район",
  "Gijduvan district"
 ],
 "Jondor tumani": [
  "Жондорский район",
  "Jondor district"
 ],
 "Olot tumani": [
  "Алатский район",
  "Olot district"
 ],
 "Peshku tumani": [
  "Пешкунский район",
  "Peshku district"
 ],
 "Qorako‘l tumani": [
  "Каракульский район",
  "Karakul district"
 ],
 "Qorovulbozor tumani": [
  "Караулбазарский район",
  "Qorovulbozor district"
 ],
 "Romitan tumani": [
  "Ромитанский район",
  "Romitan district"
 ],
 "Shofirkon tumani": [
  "Шафирканский район",
  "Shofirkon district"
 ],
 "Vobkent tumani": [
  "Вабкентский район",
  "Vobkent district"
 ],
 "Buxoro viloyati": [
  "Бухарская область",
  "Bukhara region"
 ]
}
const publicSchools:Record<string,string[]> = {
 "Buxoro shahar": [
  "1-maktab",
  "2-maktab",
  "3-maktab",
  "4-IDUM",
  "5-maktab",
  "6-IDUM",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-IDUM",
  "13-maktab",
  "14-maktab",
  "15-IDUM",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-IDUM",
  "20-maktab",
  "21-maktab",
  "22-IDUM",
  "23-IDUM",
  "24-maktab",
  "25-maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-IDUM",
  "30-maktab",
  "31-maktab",
  "32-IDUM",
  "33-maktab",
  "34-maktab",
  "35-IDUM",
  "36-IDUM",
  "37-IDUM",
  "38-maktab",
  "39-IDUM",
  "40-maktab",
  "41-maktab",
  "42-IDUM",
  "43-maktab",
  "44-maktab",
  "45-maktab"
 ],
 "Kogon shahar": [
  "1-maktab",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-IDUM",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-IDUM",
  "11-maktab"
 ],
 "Buxoro tumani": [
  "1-IDUM",
  "2-maktab",
  "3-IDUM",
  "4-maktab",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-maktab",
  "14 Maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-maktab",
  "24-maktab",
  "25-maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "38-maktab",
  "39-maktab",
  "40-maktab",
  "41-maktab",
  "42-maktab",
  "43-maktab",
  "44-maktab",
  "45-maktab",
  "47-maktab",
  "48-maktab",
  "49-maktab",
  "50-maktab",
  "51-maktab",
  "52-maktab",
  "53-IDUMI"
 ],
 "Vobkent tumani": [
  "1-maktab",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-maktab",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-IDUM",
  "24-maktab",
  "25-maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "38-maktab",
  "39-maktab",
  "40-maktab",
  "41-maktab",
  "42-maktab"
 ],
 "Jondor tumani": [
  "1-maktab",
  "2-IDUM",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-maktab",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-maktab",
  "24-maktab",
  "25-IDUM",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "38-maktab",
  "39-maktab",
  "40-maktab",
  "41-maktab",
  "42-maktab",
  "43-maktab",
  "44-maktab",
  "45-maktab",
  "46-maktab",
  "47-maktab",
  "48-maktab",
  "50-maktab"
 ],
 "Kogon tumani": [
  "1-IDUM",
  "1-maktab",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-IDUM",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-maktab",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-IDUM",
  "22-maktab",
  "23-maktab",
  "24-maktab"
 ],
 "Olot tumani": [
  "1-IDUM",
  "2-IDUM",
  "3-maktab",
  "4-maktab",
  "5-Maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-Maktab",
  "10-Maktab",
  "11-Maktab",
  "12-maktab",
  "13-Maktab",
  "14-IDUMI",
  "14-Maktab",
  "15-Maktab",
  "16-maktab",
  "17-IDUM",
  "18-Maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22 maktab",
  "23-maktab",
  "24-maktab",
  "25-Maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab"
 ],
 "Peshku tumani": [
  "1-IDUM",
  "2-maktab",
  "3-maktab",
  "4-IDUM",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-IDUM",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-maktab",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-maktab",
  "24-maktab",
  "25-maktab",
  "26-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-IDUM",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "38-maktab",
  "39-maktab",
  "40-maktab",
  "41-IDUM",
  "42-maktab",
  "43-maktab",
  "44-maktab",
  "45-maktab",
  "46-maktab"
 ],
 "Romitan tumani": [
  "1-IDUM",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "11-son IDUMI",
  "12-maktab",
  "13-maktab",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-IDUM",
  "24-maktab",
  "25 maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "38-maktab",
  "39-maktab",
  "41-maktab",
  "42-maktab"
 ],
 "Shofirkon tumani": [
  "1-maktab",
  "2-maktab",
  "3-IDUM",
  "3-maktab",
  "4-maktab",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-IDUM",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-maktab",
  "24-maktab",
  "25-maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "38-IDUM",
  "40-maktab",
  "41-maktab",
  "42-maktab",
  "43-maktab",
  "44-maktab",
  "45-maktab",
  "46-maktab",
  "47-maktab",
  "48-maktab",
  "49-maktab",
  "50-maktab",
  "51-maktab",
  "52-maktab",
  "53-maktab",
  "54-maktab",
  "55-IDUM"
 ],
 "Qorako‘l tumani": [
  "1-maktab",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-maktab",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-maktab",
  "24-maktab",
  "25-maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "38-maktab",
  "39-maktab",
  "40-maktab",
  "41-maktab",
  "42-maktab",
  "43-maktab",
  "44-maktab",
  "45-maktab",
  "46-maktab",
  "47-maktab",
  "48-maktab",
  "49-maktab",
  "50-maktab",
  "51-maktab",
  "52-maktab",
  "53-maktab"
 ],
 "Qorovulbozor tumani": [
  "1-maktab",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-maktab",
  "6-maktab",
  "7-IDUM",
  "8-IDUM"
 ],
 "G‘ijduvon tumani": [
  "1-maktab",
  "2-maktab",
  "3-maktab",
  "4-maktab",
  "5-IDUM",
  "5-maktab",
  "6-maktab",
  "7-maktab",
  "8-maktab",
  "9-maktab",
  "10-maktab",
  "11-maktab",
  "12-maktab",
  "13-maktab",
  "14-maktab",
  "15-maktab",
  "16-maktab",
  "17-maktab",
  "18-maktab",
  "19-maktab",
  "20-maktab",
  "21-maktab",
  "22-maktab",
  "23-maktab",
  "24-maktab",
  "25-maktab",
  "26-maktab",
  "27-maktab",
  "28-maktab",
  "29-maktab",
  "30-maktab",
  "31-maktab",
  "32-maktab",
  "33-maktab",
  "34-maktab",
  "35-maktab",
  "36-maktab",
  "37-maktab",
  "39-maktab",
  "40-maktab",
  "41-maktab",
  "42-maktab",
  "43-maktab",
  "44-maktab",
  "45-maktab",
  "46-maktab",
  "47-maktab",
  "48-maktab",
  "49-maktab",
  "50-maktab",
  "51-maktab",
  "52-maktab",
  "53-maktab",
  "54-maktab",
  "55-maktab",
  "56-maktab",
  "57-maktab",
  "58-maktab",
  "59-maktab",
  "60-maktab",
  "61-maktab",
  "62-maktab",
  "63-maktab",
  "64-maktab",
  "65-maktab",
  "66-maktab",
  "67-maktab"
 ]
}
const privateSchools:Record<string,string[]> = {
 "Buxoro shahar": [
  "\"KO`KLAM-SAFAR-PARRANDA\" FX",
  "\"NEW STAR SCHOOL PLUS\" NTM",
  "\"THE BEST LOGIC\" NTM",
  "NTM \"AL BUXORIY AVLODLARI\"",
  "NTM \"FARJAK\"",
  "NTM \"ODNOKLASSNIKI\"",
  "NTM \"OXFORD ACADEMY OF BUKHARA\"",
  "MChJ \"THE KNOWLEDGE ACADEMY\""
 ],
 "Kogon shahar": [
  "Nurli kelajak NTM"
 ],
 "Buxoro tumani": [
  "Buxoro sharq milliy maktabi"
 ],
 "Jondor tumani": [
  "SCHOOL OF GENIUS"
 ],
 "Olot tumani": [
  "Fitrat academyi NTT"
 ],
 "Vobkent tumani": [
  "Samarali ta’lim",
  "Oliy tafakkur"
 ],
 "Romitan tumani": [
  "Farhod Farmon nodavlat ta’lim muassasasi"
 ],
 "Peshku tumani": [
  "\"Bilol fin education\" nodavlat ta’lim muassasasi"
 ],
 "Qorako‘l tumani": [
  "Fayzullo xo‘ja bobo",
  "Karakul international scool",
  "Xusenbobo"
 ],
 "Shofirkon tumani": [
  "Ma’rifat chashmasi",
  "Idrok EDU"
 ],
 "G‘ijduvon tumani": [
  "THE SCHOOL OF MATEHMATICAL ACADEMIY",
  "AKADEMIK INNOVATION SCHOOL NTT",
  "\"Sulaymonov Academy\"",
  "Avto seven xususiy maktabi",
  "NTM ELEMENTARY SCHOOL WONDER KIDS",
  "STUDY HOUSE SCHOOL NTM",
  "G'IJDUVON STEAM AKADEMIYA",
  "OLIY TAFAKKUR MAKTABI NTM"
 ],
 "Qorovulbozor tumani": [
  "BBS"
 ]
}
export function schoolAreaLabel(area:string,lang:SchoolLang):string{
 return lang==='uz'?area:areaLabels[area]?.[lang==='ru'?0:1]||area
}
const makeSchool=(area:string,name:string,type:AdmissionSchoolType,other=false):AdmissionSchool=>({area,name,type,other,value:`${area} — ${name} (${type==='public'?'davlat':'xususiy'})`})
export const ADMISSION_SCHOOLS:readonly AdmissionSchool[]=[
 ...Object.entries(publicSchools).flatMap(([area,names])=>names.map(name=>makeSchool(area,name,'public'))),
 ...Object.entries(privateSchools).flatMap(([area,names])=>names.map(name=>makeSchool(area,name,'private'))),
]
const otherSchools=(['city','region'] as const).flatMap(region=>(['public','private'] as const).map(type=>makeSchool(region==='city'?'Buxoro shahar':'Buxoro viloyati','Boshqa maktab',type,true)))
const admissionSchoolByValue=new Map([...ADMISSION_SCHOOLS,...otherSchools].map(s=>[s.value,s]))
const admissionSchoolValues=new Set(admissionSchoolByValue.keys())
export function admissionSchoolOptions(region:AdmissionSchoolRegion,type:AdmissionSchoolType):AdmissionSchool[]{
 return [...ADMISSION_SCHOOLS.filter(s=>s.type===type&&(region==='city'?s.area==='Buxoro shahar':s.area!=='Buxoro shahar')), ...otherSchools.filter(s=>s.type===type&&s.area===(region==='city'?'Buxoro shahar':'Buxoro viloyati'))]
}
export function admissionSchoolName(s:AdmissionSchool,lang:SchoolLang):string{
 if(s.other)return lang==='ru'?'Другая школа (нет в списке)':lang==='en'?'Other school (not listed)':'Boshqa maktab (ro‘yxatda yo‘q)'
 const m=/^(\d+)-maktab$/.exec(s.name)
 if(m&&lang!=='uz')return lang==='ru'?`Школа № ${m[1]}`:`School No. ${m[1]}`
 return s.name
}
