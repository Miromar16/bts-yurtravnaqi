<script setup lang="ts">
import { ArrowUpRight, BookOpen, CalendarDays, Landmark, UserRound } from 'lucide-vue-next'
import { useApp } from '../stores/app'
import { modernUz } from '../lib/uz'

type LocalText = { ru: string; uz: string; en: string }
type Director = { id: number; name: LocalText; period: LocalText; current?: boolean }
const store = useApp()
const t = (ru: string, uz: string, en: string) =>
  store.lang === 'ru' ? ru : store.lang === 'en' ? en : modernUz(uz)
const local = (value: LocalText) => t(value.ru, value.uz, value.en)
// Names are kept separate from the display-text normalizer. Latin spellings
// are transliterations of the supplied Cyrillic names; confirm against personnel records.
const directors: Director[] = [
  { id: 1, name: { ru: 'Бобохуджаев Амрулло Абдуллоевич', uz: 'Boboxo‘jayev Amrullo Abdulloyevich', en: 'Bobokhudjaev Amrullo Abdulloevich' }, period: { ru: 'Май 2000 — июнь 2001', uz: '2000-yil may — 2001-yil iyun', en: 'May 2000 — June 2001' } },
  { id: 2, name: { ru: 'Раупов Уткир Муродович', uz: 'Raupov O‘tkir Murodovich', en: 'Raupov Utkir Murodovich' }, period: { ru: 'Июнь 2001 — июль 2004', uz: '2001-yil iyun — 2004-yil iyul', en: 'June 2001 — July 2004' } },
  { id: 3, name: { ru: 'Шарипов Бахтиер Тошмуродович', uz: 'Sharipov Baxtiyor Toshmurodovich', en: 'Sharipov Bakhtier Toshmurodovich' }, period: { ru: 'Период руководства уточняется', uz: 'Rahbarlik davri aniqlashtirilmoqda', en: 'Term of office to be confirmed' } },
  { id: 4, name: { ru: 'Зайнуддинов Бахриддин Садриддинович', uz: 'Zaynuddinov Bahriddin Sadriddinovich', en: 'Zaynuddinov Bakhriddin Sadriddinovich' }, period: { ru: 'Февраль 2008 — март 2012', uz: '2008-yil fevral — 2012-yil mart', en: 'February 2008 — March 2012' } },
  { id: 5, name: { ru: 'Иззатов Шухрат Шомуродович', uz: 'Izzatov Shuhrat Shomurodovich', en: 'Izzatov Shukhrat Shomurodovich' }, period: { ru: '2012 — настоящее время', uz: '2012-yildan hozirgi kungacha', en: '2012 — present' }, current: true },
]
const milestones = [
  {
    year: '2000',
    date: { ru: '4 мая', uz: '4-may', en: '4 May' },
    title: { ru: 'Основание колледжа', uz: 'Kollejning tashkil etilishi', en: 'Establishment of the college' },
    description: {
      ru: 'Кабинет Министров Республики Узбекистан принял постановление № 178 о создании налоговых колледжей Государственного налогового комитета в Бухаре и Фергане.',
      uz: 'O‘zbekiston Respublikasi Vazirlar Mahkamasining 178-son qarori bilan Buxoro va Farg‘ona shaharlarida Davlat soliq qo‘mitasining soliq kollejlarini tashkil etish belgilandi.',
      en: 'Resolution No. 178 of the Cabinet of Ministers of Uzbekistan established tax colleges of the State Tax Committee in Bukhara and Fergana.'
    },
    url: 'https://lex.uz/uz/mact/312414?ONDATE=04.05.2000+00',
    label: { ru: 'Постановление № 178', uz: '178-son qaror', en: 'Resolution No. 178' }
  },
  {
    year: '2000',
    date: { ru: '1 сентября', uz: '1-sentabr', en: '1 September' },
    title: { ru: 'Начало учебного пути', uz: 'Ta’lim yo‘lining boshlanishi', en: 'Beginning of the academic journey' },
    description: {
      ru: 'Тем же постановлением было предусмотрено начало занятий с 1 сентября 2000 года и проведение отбора учащихся по результатам тестовых испытаний.',
      uz: 'Mazkur qarorda mashg‘ulotlarni 2000-yil 1-sentabrdan boshlash va o‘quvchilarni test sinovlari natijalari asosida saralash belgilangan.',
      en: 'The same resolution scheduled classes to begin on 1 September 2000 and provided for student selection based on entrance test results.'
    },
    url: 'https://lex.uz/uz/mact/312414?ONDATE=04.05.2000+00',
    label: { ru: 'Пункт 4 постановления', uz: 'Qarorning 4-bandi', en: 'Section 4 of the resolution' }
  },
  {
    year: '2003',
    date: { ru: '22 мая', uz: '22-may', en: '22 May' },
    title: { ru: 'Изменения в организации образования', uz: 'Ta’limni tashkil etishdagi o‘zgarishlar', en: 'Changes in educational administration' },
    description: {
      ru: 'Постановлением № 229 были внесены изменения в нормативные документы, регулирующие деятельность налоговых колледжей, в том числе в постановление об их создании в Бухаре и Фергане.',
      uz: '229-son qaror bilan soliq kollejlari faoliyatini tartibga soluvchi hujjatlarga, jumladan Buxoro va Farg‘onadagi kollejlarni tashkil etish haqidagi qarorga o‘zgartirishlar kiritildi.',
      en: 'Resolution No. 229 amended regulations governing tax colleges, including the resolution establishing the colleges in Bukhara and Fergana.'
    },
    url: 'https://lex.uz/uz/mact/-244761?ONDATE=22.05.2003+00',
    label: { ru: 'Постановление № 229', uz: '229-son qaror', en: 'Resolution No. 229' }
  }
]
</script>

<template>
  <div class="bst-history">
    <section class="history-hero" aria-labelledby="history-title">
      <div class="container history-hero-inner">
        <div class="history-hero-copy">
          <span class="history-eyebrow"><BookOpen :size="16" aria-hidden="true" /> {{ t('Наследие BST', 'BST merosi', 'BST heritage') }}</span>
          <h1 id="history-title">{{ t('История техникума', 'Texnikum tarixi', 'Our history') }}</h1>
          <p>{{ t('От основания Бухарского налогового колледжа в 2000 году до сегодняшнего дня — история становления учебного заведения и его руководителей.', '2000-yilda Buxoro soliq kolleji tashkil etilgan davrdan bugungi kungacha — ta’lim muassasasining shakllanish tarixi va uning rahbarlari.', 'From the establishment of Bukhara Tax College in 2000 to the present day — the story of the institution and its directors.') }}</p>
          <div class="history-hero-date"><CalendarDays :size="20" aria-hidden="true" /><span>{{ t('Основан 4 мая 2000 года', '2000-yil 4-mayda tashkil etilgan', 'Established on 4 May 2000') }}</span></div>
        </div>
        <div class="history-year" aria-hidden="true"><Landmark :size="38" :stroke-width="1.35"/><strong>2000</strong><span>{{ t('Начало истории', 'Tarixning boshlanishi', 'Where it began') }}</span></div>
      </div>
    </section>

    <section class="history-section container" aria-labelledby="milestones-title">
      <div class="history-heading">
        <span class="history-kicker">{{ t('Хронология', 'Xronologiya', 'Timeline') }}</span>
        <h2 id="milestones-title">{{ t('Страницы истории', 'Tarix sahifalari', 'Milestones in our history') }}</h2>
        <p>{{ t('Ключевые даты, отражённые в исторических документах.', 'Tarixiy hujjatlarda aks etgan muhim sanalar.', 'Key dates recorded in historical documents.') }}</p>
      </div>
      <div class="history-milestones">
        <article v-for="(item, index) in milestones" :key="index" class="history-milestone">
          <div class="milestone-date"><span>{{ local(item.date) }}</span><strong>{{ item.year }}</strong></div>
          <div class="milestone-body">
            <h3>{{ local(item.title) }}</h3>
            <p>{{ local(item.description) }}</p>
            <a :href="item.url" target="_blank" rel="noopener noreferrer" class="history-source">{{ local(item.label) }} · LexUZ <ArrowUpRight :size="15" aria-hidden="true" /></a>
          </div>
        </article>
      </div>
      <p class="history-archive-note">{{ t('Постановление № 178 приводится как исторический документ; оно утратило силу в 2022 году.', '178-son qaror tarixiy hujjat sifatida keltirilgan; u 2022-yilda o‘z kuchini yo‘qotgan.', 'Resolution No. 178 is cited as a historical document; it ceased to be in force in 2022.') }}</p>
    </section>

    <section class="history-directors" aria-labelledby="directors-title">
      <div class="container">
        <div class="history-heading">
          <span class="history-kicker">{{ t('Преемственность поколений', 'Avlodlar davomiyligi', 'Continuity of leadership') }}</span>
          <h2 id="directors-title">{{ t('Руководители техникума', 'Texnikum rahbarlari', 'Directors of the college') }}</h2>
          <p>{{ t('Хронология руководителей с момента основания учебного заведения.', 'Ta’lim muassasasi tashkil etilgan davrdan boshlab rahbarlar xronologiyasi.', 'A chronology of the institution’s directors since its establishment.') }}</p>
        </div>
        <ol class="director-timeline">
          <li v-for="director in directors" :key="director.id" class="director-item" :class="{ 'director-current': director.current }">
            <div class="director-marker" aria-hidden="true">{{ String(director.id).padStart(2, '0') }}</div>
            <article class="director-card">
              <div class="director-portrait" aria-hidden="true"><UserRound :size="37" :stroke-width="1.35" /></div>
              <div class="director-copy">
                <div class="director-period"><CalendarDays :size="15" aria-hidden="true" />{{ local(director.period) }}</div>
                <h3>{{ director.name[store.lang] }}</h3>
                <span v-if="director.current" class="director-status">{{ t('Действующий директор', 'Amaldagi direktor', 'Current director') }}</span>
              </div>
            </article>
          </li>
        </ol>
        <p class="history-archive-note">{{ t('Исторические сведения будут дополняться по мере изучения архивных материалов.', 'Arxiv materiallari o‘rganilishi davomida tarixiy ma’lumotlar to‘ldirib boriladi.', 'Historical information will be expanded as archival materials are reviewed.') }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.bst-history { background: #fff; color: var(--ink, #121747); }
.history-hero { position: relative; overflow: hidden; background: radial-gradient(ellipse at 90% 10%, #292c76 0, transparent 55%), linear-gradient(130deg, #080a35, #11134f); color: #fff; }
.history-hero-inner { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, .55fr); align-items: center; gap: clamp(28px, 6vw, 88px); padding-top: clamp(54px, 8vw, 102px); padding-bottom: clamp(54px, 8vw, 102px); }
.history-eyebrow { display: inline-flex; align-items: center; gap: 9px; color: #f1d88d; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: .13em; }
.history-hero h1 { margin: 19px 0 18px; color: #fff; font-size: clamp(36px, 5vw, 66px); line-height: 1.12; }
.history-hero-copy > p { color: #e1e3f2; max-width: 660px; font-size: clamp(15px, 1.5vw, 18px); margin-bottom: 26px; }
.history-hero-date { display: inline-flex; align-items: center; gap: 11px; font-size: 14px; font-weight: 700; color: #f1d88d; }
.history-year { display: grid; justify-items: center; gap: 8px; padding: 28px 18px; border: 1px solid #f1d88d45; border-radius: 20px; color: #f1d88d; background: #ffffff08; }
.history-year strong { font-family: Manrope, sans-serif; font-size: clamp(64px, 8vw, 110px); font-weight: 800; line-height: 1.05; letter-spacing: -.07em; }
.history-year span { color: #e3e5f4; font-size: 13px; }
.history-section { padding-top: clamp(48px, 6vw, 84px); padding-bottom: clamp(48px, 6vw, 84px); }
.history-heading { margin-bottom: 30px; }
.history-kicker { display: block; color: #8b6819; font-size: 11px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; margin-bottom: 10px; }
.history-heading h2 { font-size: clamp(28px, 3.5vw, 43px); line-height: 1.2; margin: 0 0 10px; }
.history-heading p { color: #616a83; font-size: 15px; margin: 0; }
.history-milestones { display: grid; gap: 14px; }
.history-milestone { display: grid; grid-template-columns: 142px minmax(0, 1fr); border: 1px solid var(--border, #e8eaf1); border-radius: 17px; overflow: hidden; background: #fff; }
.milestone-date { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 4px; padding: 20px 12px; background: #f7f8fc; border-right: 1px solid var(--border, #e8eaf1); }
.milestone-date span { font-size: 12px; font-weight: 700; color: #646c86; }
.milestone-date strong { color: var(--navy, #0b0b49); font-size: 34px; font-weight: 800; font-family: Manrope, sans-serif; line-height: 1.15; }
.milestone-body { padding: 23px 28px; }
.milestone-body h3 { font-size: 20px; line-height: 1.35; margin: 0 0 8px; }
.milestone-body p { font-size: 14px; color: #515a74; margin: 0 0 12px; }
.history-source { display: inline-flex; align-items: center; gap: 5px; color: #725614; font-size: 12px; font-weight: 800; text-decoration: underline; text-underline-offset: 3px; }
.history-source:focus-visible { outline: 2px solid var(--navy, #0b0b49); outline-offset: 4px; }
.history-archive-note { margin: 18px 0 0; font-size: 13px; color: #626b83; }
.history-directors { background: var(--bg, #f7f8fc); border-top: 1px solid var(--border, #e8eaf1); padding: clamp(48px, 6vw, 84px) 0; }
.director-timeline { list-style: none; padding: 0; margin: 0; display: grid; gap: 18px; position: relative; }
.director-timeline::before { content: ''; position: absolute; left: 20px; top: 28px; bottom: 28px; width: 2px; background: #d9c58d; }
.director-item { display: grid; grid-template-columns: 42px minmax(0, 1fr); gap: 20px; align-items: center; position: relative; }
.director-marker { display: grid; place-items: center; height: 42px; width: 42px; border-radius: 50%; border: 2px solid #d9c58d; background: #fff; color: #806017; font-size: 12px; font-weight: 800; position: relative; }
.director-card { display: flex; align-items: center; gap: 20px; min-width: 0; padding: 22px 26px; background: #fff; border: 1px solid var(--border, #e8eaf1); border-radius: 17px; }
.director-portrait { width: 72px; height: 82px; flex-shrink: 0; display: grid; place-items: center; background: #f1f2f8; color: #67708d; border-radius: 12px; }
.director-copy { min-width: 0; }
.director-period { display: flex; align-items: center; gap: 7px; color: #82621a; font-size: 13px; font-weight: 700; margin-bottom: 8px; }
.director-period svg { flex-shrink: 0; }
.director-copy h3 { margin: 0; font-size: clamp(17px, 2vw, 23px); line-height: 1.4; overflow-wrap: anywhere; letter-spacing: -.025em; }
.director-current .director-card { background: #fffdf7; border-color: #d9c58d; }
.director-current .director-marker { background: var(--navy, #0b0b49); border-color: var(--navy, #0b0b49); color: #f1d88d; }
.director-current .director-portrait { background: #f5ecd1; color: #806017; }
.director-status { display: inline-block; margin-top: 10px; font-size: 12px; font-weight: 700; color: #6d5213; }
@media (max-width: 700px) {
  .history-hero-inner { grid-template-columns: 1fr; gap: 26px; }
  .history-year { display: none; }
  .history-milestone { grid-template-columns: 1fr; }
  .milestone-date { flex-direction: row; justify-content: flex-start; gap: 10px; padding: 13px 18px; border-right: none; border-bottom: 1px solid var(--border, #e8eaf1); }
  .milestone-date strong { font-size: 23px; }
  .milestone-body { padding: 18px; }
  .director-timeline::before { left: 15px; }
  .director-item { grid-template-columns: 32px minmax(0, 1fr); gap: 10px; }
  .director-marker { width: 32px; height: 32px; font-size: 10px; }
  .director-card { gap: 12px; padding: 16px; align-items: flex-start; }
  .director-portrait { width: 43px; height: 52px; border-radius: 8px; }
  .director-portrait svg { width: 25px; height: 25px; }
  .director-period { font-size: 12px; align-items: flex-start; }
}
@media (max-width: 420px) {
  .bst-history .container { width: calc(100% - 30px); }
  .director-card { display: block; }
  .director-portrait { display: none; }
}
</style>
