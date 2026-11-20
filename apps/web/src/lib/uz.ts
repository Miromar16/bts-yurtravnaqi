/** 2026-yil 21-oktabrda qabul qilingan yangilangan o‘zbek lotin yozuvi.
 * Oldin kiritilgan o‘, g‘, sh, ch shakllari va avvalgi yozuvdagi matnlar uchun.
 * 2027-yil 22-apreldan kuchga kiradi; foydalanuvchi kontentini o‘zgartirmaydi.
 */
export function modernUz(value: string): string {
  return value
    .replace(/O[‘’ʻ\u02bb']/g, 'Ö').replace(/o[‘’ʻ\u02bb']/g, 'ö')
    .replace(/G[‘’ʻ\u02bb']/g, 'Ğ').replace(/g[‘’ʻ\u02bb']/g, 'ğ')
    .replace(/SH/g, 'Ş').replace(/Sh/g, 'Ş').replace(/sh/g, 'ş')
    .replace(/CH/g, 'Ç').replace(/Ch/g, 'Ç').replace(/ch/g, 'ç')
}

/** Normalize only text meant for display, NEVER identifiers, URLs or user input. */
export function normalizeCatalogText(data: any): any {
  if (Array.isArray(data)) return data.map(normalizeCatalogText)
  if (!data || typeof data !== 'object') return data
  const output: any = {...data}
  const visibleUz = new Set(['nameUz','descriptionUz','promptUz','textUz','requirementUz','titleUz'])
  for (const [key, value] of Object.entries(output)) {
    if (typeof value === 'string' && visibleUz.has(key)) output[key] = modernUz(value)
    else if (key === 'city' && typeof value === 'string') {
      const cities:Record<string,string>={'Бухара':'Buxoro','Ташкент':'Toşkent','Самарканд':'Samarqand','Навои':'Navoiy','Тошкент':'Toşkent','Toshkent':'Toşkent'}
      output[key] = cities[value] || modernUz(value)
    } else if (key === 'duration' && typeof value === 'string') output[key] = value.replace(/(\d+)\s+года?/g,'$1 yil')
    else if (value && typeof value === 'object') output[key] = normalizeCatalogText(value)
  }
  return output
}
