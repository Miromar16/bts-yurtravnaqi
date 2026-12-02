<script setup lang="ts">
import { ArrowUpRight, ArrowDown, BookOpen, Landmark, UserRound } from 'lucide-vue-next'
import { useApp } from '../stores/app'
import { modernUz } from '../lib/uz'

type LocalText = { ru: string; uz: string; en: string }
type Director = { id: number; name: LocalText; period: LocalText; current?: boolean; photo?: string; era: string }
const store = useApp()
const t = (ru: string, uz: string, en: string) =>
  store.lang === 'ru' ? ru : store.lang === 'en' ? en : modernUz(uz)
const local = (value: LocalText) => t(value.ru, value.uz, value.en)
// Names are kept separate from the display-text normalizer. Latin spellings
// are transliterations of the supplied Cyrillic names; confirm against personnel records.
const directors: Director[] = [
  { id: 1, era: '2000 — 2001', name: { ru: 'Бобохуджаев Амрулло Абдуллоевич', uz: 'Boboxo‘jayev Amrullo Abdulloyevich', en: 'Bobokhudjaev Amrullo Abdulloevich' }, period: { ru: 'Май 2000 — июнь 2001', uz: '2000-yil may — 2001-yil iyun', en: 'May 2000 — June 2001' } },
  { id: 2, era: '2001 — 2004', name: { ru: 'Раупов Уткир Муродович', uz: 'Raupov O‘tkir Murodovich', en: 'Raupov Utkir Murodovich' }, period: { ru: 'Июнь 2001 — июль 2004', uz: '2001-yil iyun — 2004-yil iyul', en: 'June 2001 — July 2004' } },
  { id: 3, era: '—', name: { ru: 'Шарипов Бахтиер Тошмуродович', uz: 'Sharipov Baxtiyor Toshmurodovich', en: 'Sharipov Bakhtier Toshmurodovich' }, period: { ru: 'Период руководства уточняется', uz: 'Rahbarlik davri aniqlashtirilmoqda', en: 'Term of office to be confirmed' } },
  { id: 4, era: '2008 — 2012', name: { ru: 'Зайнуддинов Бахриддин Садриддинович', uz: 'Zaynuddinov Bahriddin Sadriddinovich', en: 'Zaynuddinov Bakhriddin Sadriddinovich' }, period: { ru: 'Февраль 2008 — март 2012', uz: '2008-yil fevral — 2012-yil mart', en: 'February 2008 — March 2012' } },
  { id: 5, era: '2012 —', name: { ru: 'Иззатов Шухрат Шомуродович', uz: 'Izzatov Shuhrat Shomurodovich', en: 'Izzatov Shukhrat Shomurodovich' }, period: { ru: '2012 — настоящее время', uz: '2012-yildan hozirgi kungacha', en: '2012 — present' }, current: true, photo: '/campus/history-current-director.webp' },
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
      <div class="container hero-layout">
        <div class="hero-story">
          <div class="archive-eyebrow"><Landmark :size="17" :stroke-width="1.5" aria-hidden="true" /> {{ t('Бухарский налоговый техникум', 'Buxoro soliq texnikumi', 'Bukhara Tax Technical College') }}</div>
          <div class="hero-rule" aria-hidden="true"><span></span><i>◆</i><span></span></div>
          <h1 id="history-title">{{ t('История', 'Texnikum', 'Our') }}<br><em>{{ t('техникума', 'tarixi', 'history') }}</em></h1>
          <p>{{ t('От основания Бухарского налогового колледжа до сегодняшнего дня. История учебного заведения, его руководителей и преемственности поколений.', 'Buxoro soliq kolleji tashkil etilgan davrdan bugungi kungacha. Ta’lim muassasasi, uning rahbarlari va avlodlar davomiyligi tarixi.', 'From the founding of Bukhara Tax College to the present day. The story of an institution, its directors and generations.') }}</p>
          <a class="hero-link" href="#directors-title">{{ t('Галерея руководителей', 'Rahbarlar galereyasi', 'Gallery of directors') }} <ArrowDown :size="19" :stroke-width="1.5" aria-hidden="true" /></a>
        </div>
        <figure class="hero-archive">
          <div class="archive-photo"><img src="/campus/campus-entrance.webp" :alt="t('Здание Бухарского налогового техникума', 'Buxoro soliq texnikumi binosi', 'Bukhara Tax Technical College building')" fetchpriority="high" /></div>
          <figcaption><span>{{ t('Здание техникума', 'Texnikum binosi', 'The college building') }}</span><span>BST / BUXORO</span></figcaption>
          <div class="archive-stamp"><span>{{ t('Год основания', 'Tashkil etilgan yil', 'Founded') }}</span><strong>2000</strong><small>{{ t('4 мая', '4-may', '4 May') }}</small></div>
        </figure>
      </div>
      <div class="container hero-footer"><span>BST / {{ t('Наследие', 'Meros', 'Heritage') }}</span><span>2000 — {{ t('настоящее время', 'bugungi kun', 'present') }}</span></div>
    </section>

    <section class="history-directors" aria-labelledby="directors-title">
      <div class="container">
        <header class="history-heading">
          <div><span class="history-kicker">01 / {{ t('Преемственность поколений', 'Avlodlar davomiyligi', 'Continuity of leadership') }}</span><h2 id="directors-title">{{ t('Галерея руководителей', 'Rahbarlar galereyasi', 'Gallery of directors') }}</h2></div>
          <p>{{ t('Руководители техникума в хронологическом порядке — от основания до наших дней.', 'Texnikum rahbarlari xronologik tartibda — tashkil etilgan davrdan bugungi kungacha.', 'The college’s directors in chronological order, from its foundation to the present.') }}</p>
        </header>
        <ol class="director-gallery">
          <li v-for="director in directors" :key="director.id" class="director-item" :class="{ 'director-current': director.current }">
            <article class="director-card">
              <div class="portrait-frame">
                <img v-if="director.photo" :src="director.photo" :alt="director.name[store.lang]" width="853" height="1280" loading="lazy" decoding="async" />
                <div v-else class="portrait-placeholder">
                  <div class="placeholder-emblem"><UserRound :size="76" :stroke-width=".9" aria-hidden="true" /></div>
                  <span>{{ t('Фотография уточняется', 'Surat aniqlashtirilmoqda', 'Photograph pending') }}</span>
                </div>
                <span class="portrait-number" aria-hidden="true">{{ String(director.id).padStart(2, '0') }}</span>
              </div>
              <div class="director-copy">
                <span class="director-role">{{ director.current ? t('Действующий директор', 'Amaldagi direktor', 'Current director') : t('Директор техникума', 'Texnikum direktori', 'Director of the college') }}</span>
                <span class="director-era" aria-hidden="true">{{ director.era }}</span>
                <h3>{{ director.name[store.lang] }}</h3>
                <div class="director-rule" aria-hidden="true"><i></i></div>
                <p class="director-period">{{ local(director.period) }}</p>
                <div v-if="director.current" class="current-caption"><span></span>{{ t('Руководит техникумом с 2012 года', '2012-yildan buyon texnikumga rahbarlik qilmoqda', 'Leading the college since 2012') }}</div>
              </div>
            </article>
          </li>
        </ol>
        <p class="history-archive-note">{{ t('Исторические сведения и фотографии будут дополняться по мере изучения архивных материалов.', 'Arxiv materiallari o‘rganilishi davomida tarixiy ma’lumotlar va suratlar to‘ldirib boriladi.', 'Historical information and photographs will be added as archival materials are reviewed.') }}</p>
      </div>
    </section>

    <section class="history-milestones" aria-labelledby="milestones-title">
      <div class="container">
        <header class="history-heading"><div><span class="history-kicker">02 / {{ t('Исторические документы', 'Tarixiy hujjatlar', 'Historical documents') }}</span><h2 id="milestones-title">{{ t('Страницы истории', 'Tarix sahifalari', 'Milestones in our history') }}</h2></div><p>{{ t('Ключевые даты, отражённые в исторических документах.', 'Tarixiy hujjatlarda aks etgan muhim sanalar.', 'Key dates recorded in historical documents.') }}</p></header>
        <ol class="milestone-list">
          <li v-for="(item, index) in milestones" :key="index" class="milestone-row">
            <div class="milestone-date"><strong>{{ item.year }}</strong><span>{{ local(item.date) }}</span></div>
            <div class="milestone-body"><h3>{{ local(item.title) }}</h3><p>{{ local(item.description) }}</p><a :href="item.url" target="_blank" rel="noopener noreferrer" class="history-source"><BookOpen :size="16" :stroke-width="1.5" aria-hidden="true" /> {{ local(item.label) }} · LexUZ <ArrowUpRight :size="16" aria-hidden="true" /></a></div>
          </li>
        </ol>
        <p class="history-archive-note">{{ t('Постановление № 178 приводится как исторический документ; оно утратило силу в 2022 году.', '178-son qaror tarixiy hujjat sifatida keltirilgan; u 2022-yilda o‘z kuchini yo‘qotgan.', 'Resolution No. 178 is cited as a historical document; it ceased to be in force in 2022.') }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.bst-history { --history-navy: #111a35; --history-gold: #b99856; --history-paper: #f5f1e8; --history-serif: Georgia, 'Times New Roman', serif; background: var(--history-paper); color: #222a38; }
.bst-history .container { width: min(1280px, calc(100% - 96px)); margin-inline: auto; }
.bst-history h1, .bst-history h2, .bst-history h3 { font-family: var(--history-serif); font-weight: 500; letter-spacing: -.035em; }
.history-hero { position: relative; isolation: isolate; overflow: hidden; color: #faf4e5; background: radial-gradient(ellipse at 82% 20%, #33405a, transparent 60%), #111a35; }
.history-hero::before { content: ''; position: absolute; inset: 19px; border: 1px solid #c8aa6a2b; pointer-events: none; z-index: -1; }
.hero-layout { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,.93fr); align-items: center; gap: clamp(44px,6vw,100px); padding-top: clamp(70px,8vw,126px); padding-bottom: 88px; }
.archive-eyebrow, .history-kicker { display: flex; align-items: center; gap: 10px; color: #d9bd7f; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .17em; line-height: 1.7; }
.hero-rule { display: flex; align-items: center; gap: 9px; margin: 26px 0; width: 112px; color: #c7a867; }
.hero-rule span { height: 1px; flex: 1; background: currentColor; }
.hero-rule i { font-style: normal; font-size: 10px; }
.hero-story h1 { font-size: clamp(58px,7vw,106px); line-height: .99; color: #faf4e5; margin: 0 0 28px; }
.hero-story h1 em { color: #dfc38a; font-style: italic; font-weight: 400; }
.hero-story p { max-width: 570px; font-size: clamp(16px,1.5vw,20px); color: #d5d8df; line-height: 1.85; margin: 0 0 33px; }
.hero-link { display: inline-flex; align-items: center; gap: 24px; padding: 15px 19px; border: 1px solid #c9aa69; font-size: 14px; color: #f0d9a6; font-weight: 700; transition: background .2s,color .2s; }
.hero-link:hover { background: #dec389; color: #172039; }
.hero-archive { position: relative; margin: 0 18px 0 0; border: 1px solid #c5a76b80; padding: 12px; }
.archive-photo { overflow: hidden; background: #6d6c61; }
.archive-photo img { width: 100%; height: auto; aspect-ratio: 1.05; object-fit: cover; object-position: center; filter: saturate(.74) sepia(.13); }
.hero-archive figcaption { display: flex; justify-content: space-between; gap: 12px; padding: 15px 4px 3px; font-size: 11px; color: #d7c6a4; letter-spacing: .07em; }
.archive-stamp { position: absolute; right: -21px; bottom: 54px; min-width: 158px; padding: 16px 19px; background: #e9d7ad; color: #20273a; outline: 1px solid #9b814e; outline-offset: -6px; text-align: center; box-shadow: 0 14px 30px #0004; }
.archive-stamp span,.archive-stamp small { display: block; font-size: 11px; font-weight: 700; letter-spacing: .08em; }
.archive-stamp strong { display: block; font: 500 56px/.98 var(--history-serif); margin: 7px 0; }
.hero-footer { border-top: 1px solid #c8aa6a40; padding: 20px 0 33px; display: flex; justify-content: space-between; gap: 12px; color: #cdbd9f; text-transform: uppercase; font-size: 11px; letter-spacing: .13em; }
.history-directors, .history-milestones { padding: clamp(68px,8vw,112px) 0; }
.history-heading { display: grid; grid-template-columns: minmax(0,1.5fr) minmax(0,.7fr); gap: 36px; align-items: end; padding-bottom: 30px; border-bottom: 1px solid #c7b58f; margin-bottom: 42px; }
.history-kicker { color: #82652f; margin: 0 0 15px; }
.history-heading h2 { font-size: clamp(38px,5vw,65px); line-height: 1.06; margin: 0; color: #18223a; scroll-margin-top: 100px; }
.history-heading p { color: #5b5b5b; font-size: 16px; line-height: 1.75; margin: 0; max-width: 410px; }
.director-gallery { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 26px; margin: 0; padding: 0; list-style: none; }
.director-item { min-width: 0; }
.director-card { display: grid; grid-template-columns: minmax(0,.83fr) minmax(0,1fr); height: 100%; padding: 14px; border: 1px solid #d7c9ad; background: #fffcf5; position: relative; transition: border-color .2s, box-shadow .2s; }
.director-card:hover { border-color: #b99856; box-shadow: 0 12px 32px #3932220a; }
.portrait-frame { position: relative; min-width: 0; min-height: 300px; overflow: hidden; border: 1px solid #cdbb96; background: #e9e0cd; }
.portrait-frame img { width: 100%; height: 100%; object-fit: cover; object-position: center 64%; }
.portrait-placeholder { min-height: 300px; height: 100%; padding: 38px 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 26px; text-align: center; color: #796747; background: radial-gradient(ellipse at 50% 45%,#faf3e2,#e8dfcc 80%); outline: 1px solid #b6a37b85; outline-offset: -9px; }
.placeholder-emblem { display: grid; place-items: center; width: 126px; height: 156px; border: 1px solid #ab946d; border-radius: 50%; }
.portrait-placeholder > span { max-width: 160px; font: italic 15px/1.45 var(--history-serif); }
.portrait-number { position: absolute; top: 10px; left: 10px; width: 40px; height: 40px; display: grid; place-items: center; background: #19233a; color: #f5e7c8; font: 500 19px/1 var(--history-serif); }
.director-copy { display: flex; flex-direction: column; justify-content: center; padding: 22px 22px 22px 26px; min-width: 0; }
.director-role { color: #80602b; font-size: 11px; line-height: 1.5; font-weight: 800; text-transform: uppercase; letter-spacing: .10em; }
.director-era { display: block; color: #997943; font: 500 clamp(24px,2.4vw,34px)/1.1 var(--history-serif); margin: 15px 0; font-variant-numeric: lining-nums; white-space: nowrap; }
.director-copy h3 { color: #18223a; font-size: clamp(25px,2.55vw,37px); line-height: 1.12; margin: 0; overflow-wrap: break-word; }
.director-rule { height: 1px; background: #d3c29d; margin: 22px 0 16px; width: 72px; position: relative; }
.director-rule i { position: absolute; width: 5px; height: 5px; transform: rotate(45deg); background: #ae8a49; right: 0; top: -2px; }
.director-period { color: #54534f; font-size: 16px; font-weight: 500; line-height: 1.6; margin: 0; }
.director-current { grid-column: 1 / -1; }
.director-current .director-card { grid-template-columns: minmax(0,.9fr) minmax(0,1.1fr); gap: 18px; background: #111a35; color: #fff; border-color: #b99856; padding: 18px; }
.director-current .portrait-frame { height: clamp(480px,49vw,645px); border-color: #b99856; }
.director-current .director-copy { padding: clamp(32px,5vw,75px); }
.director-current .director-role { color: #e5c687; font-size: 12px; }
.director-current .director-era { color: #d8b977; font-size: clamp(40px,5vw,72px); margin: 25px 0; }
.director-current h3 { color: #fff7e9; font-size: clamp(39px,5vw,69px); line-height: 1.08; }
.director-current .director-period { color: #efe0bd; font-size: clamp(18px,2vw,23px); }
.director-current .director-rule { background: #b9985680; width: 100px; margin: 30px 0 22px; }
.current-caption { display: flex; align-items: center; gap: 12px; color: #c6cbd5; font-size: 15px; line-height: 1.5; margin-top: 25px; }
.current-caption span { width: 7px; height: 7px; background: #d5b879; transform: rotate(45deg); flex-shrink: 0; }
.history-archive-note { font: italic 16px/1.7 var(--history-serif); color: #635b50; margin: 25px 0 0; }
.history-milestones { background: #fffdf8; border-top: 1px solid #ded2b9; }
.milestone-list { margin: 0; padding: 0; list-style: none; }
.milestone-row { display: grid; grid-template-columns: minmax(120px,.35fr) minmax(0,1fr); gap: clamp(24px,5vw,76px); padding: 35px 0; border-bottom: 1px solid #ded2b9; }
.milestone-date { display: flex; flex-direction: column; gap: 7px; color: #876a36; }
.milestone-date strong { font: 500 clamp(46px,6vw,84px)/1 var(--history-serif); letter-spacing: -.05em; }
.milestone-date span { font-size: 15px; font-weight: 700; }
.milestone-body h3 { font-size: clamp(27px,3.2vw,42px); line-height: 1.18; color: #18223a; margin: 0 0 12px; }
.milestone-body p { font-size: 17px; line-height: 1.8; color: #51545b; margin: 0 0 19px; max-width: 800px; }
.history-source { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 8px; color: #755921; font-size: 14px; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
.hero-link:focus-visible,.history-source:focus-visible { outline: 2px solid #b99856; outline-offset: 5px; }
@media (max-width: 1150px) { .director-card { grid-template-columns: minmax(0,.75fr) minmax(0,1fr); } .director-copy { padding: 17px; } .portrait-frame,.portrait-placeholder { min-height: 275px; } .placeholder-emblem { width: 100px; height: 128px; } }
@media (max-width: 900px) { .bst-history .container { width: calc(100% - 48px); } .hero-layout { gap: 36px; } .hero-story h1 { font-size: clamp(47px,8vw,75px); } .director-gallery { grid-template-columns: 1fr; } .director-card { grid-template-columns: minmax(0,.65fr) minmax(0,1fr); } .director-copy { padding: 28px; } .director-copy h3 { font-size: 36px; } .portrait-frame,.portrait-placeholder { min-height: 320px; } .director-current .portrait-frame { height: 480px; } .director-current .director-copy { padding: 25px; } .director-current h3 { font-size: 43px; } }
@media (max-width: 650px) { .bst-history .container { width: calc(100% - 36px); } .history-hero::before { inset: 8px; } .hero-layout { grid-template-columns: 1fr; padding: 50px 0 46px; gap: 36px; } .archive-eyebrow { font-size: 10px; } .hero-story h1 { font-size: clamp(53px,11vw,76px); } .hero-story p { font-size: 16px; } .hero-archive { margin-right: 12px; padding: 8px; } .archive-photo img { aspect-ratio: 1.3; } .archive-stamp { right: -13px; bottom: 45px; min-width: 125px; padding: 13px; } .archive-stamp strong { font-size: 43px; } .hero-archive figcaption,.hero-footer { font-size: 9px; letter-spacing: .06em; } .history-heading { grid-template-columns: 1fr; gap: 14px; padding-bottom: 23px; margin-bottom: 26px; } .history-heading h2 { font-size: 42px; } .history-heading p { font-size: 15px; } .director-gallery { gap: 18px; } .director-card { grid-template-columns: 1fr; padding: 10px; } .portrait-frame { min-height: 0; } .portrait-placeholder { min-height: 270px; } .director-copy { padding: 25px 19px 28px; } .director-copy h3 { font-size: 33px; } .director-era { font-size: 30px; } .director-current .director-card { grid-template-columns: 1fr; padding: 12px; gap: 0; } .director-current .portrait-frame { height: auto; aspect-ratio: .77; } .director-current .director-copy { padding: 28px 18px; } .director-current h3 { font-size: clamp(37px,9vw,48px); } .director-current .director-era { font-size: 48px; margin: 17px 0; } .milestone-row { grid-template-columns: 1fr; gap: 15px; padding: 26px 0; } .milestone-date strong { font-size: 58px; } .milestone-body h3 { font-size: 29px; } .milestone-body p { font-size: 16px; } }
@media (prefers-reduced-motion: reduce) { .hero-link,.director-card { transition: none; } }
</style>
