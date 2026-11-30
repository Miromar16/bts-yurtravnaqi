<script setup lang="ts">
import { useApp } from '../stores/app'
import { modernUz } from '../lib/uz'
import { Phone, Mail, MapPin, Globe, Clock, Send, Instagram, ArrowUpRight } from 'lucide-vue-next'

const store = useApp()
const t = (ru: string, uz: string, en: string) => store.lang === 'ru' ? ru : store.lang === 'en' ? en : modernUz(uz)
const telegramUrl = 'https://t.me/bux_soliqtexnikum'
const mapUrl = 'https://yandex.uz/maps/org/120973612275/'
const mapWidget = 'https://yandex.ru/map-widget/v1/?z=16&ol=biz&oid=120973612275'
const instagramUrl = (() => {
  try {
    const url = new URL(import.meta.env.VITE_INSTAGRAM_URL || '')
    return url.protocol === 'https:' && ['instagram.com', 'www.instagram.com'].includes(url.hostname) && url.pathname !== '/' ? url.href : ''
  } catch { return '' }
})()
</script>

<template>
  <footer class="footer">
    <div class="container footer-grid bst-footer-grid">
      <div class="bst-footer-intro">
        <RouterLink class="footer-brand" to="/">
          <img src="/bst-logo.jpg" alt="BST" />BST YURT RAVNAQI
        </RouterLink>
        <p>{{ t('Открывайте образовательные возможности и выбирайте свой путь осознанно.', 'Ta’lim imkoniyatlarini kashf eting va o‘z yo‘lingizni ongli tanlang.', 'Explore education opportunities and choose your next step with confidence.') }}</p>
      </div>
      <div class="bst-footer-nav">
        <h4>{{ t('Навигация', 'Navigatsiya', 'Navigation') }}</h4>
        <RouterLink :to="{ path: '/', hash: '#directions' }">{{ t('Направления', 'Yo‘nalishlar', 'Programs') }}</RouterLink>
        <RouterLink :to="{ path: '/', hash: '#graduates' }">{{ t('Выпускники', 'Bitiruvchilar', 'Graduates') }}</RouterLink>
        <RouterLink to="/opportunities">{{ t('Возможности', 'Imkoniyatlar', 'Opportunities') }}</RouterLink>
        <RouterLink to="/test">{{ t('Пройти тест', 'Testdan o‘tish', 'Take the test') }}</RouterLink>
        <RouterLink to="/dashboard">{{ t('Личный кабинет', 'Shaxsiy kabinet', 'Dashboard') }}</RouterLink>
      </div>
      <div class="bst-footer-contact">
        <h4>{{ t('Контактная информация', 'Bog‘lanish uchun', 'Contact information') }}</h4>
        <div class="bst-institution">
          <img src="/bst-logo.jpg" alt="" width="60" height="60" loading="lazy" />
          <div><strong>{{ t('Бухарский налоговый техникум', 'Buxoro soliq texnikumi', 'Bukhara Tax Technical College') }}</strong>
            <span>{{ t('Образовательное учреждение', 'Ta’lim muassasasi', 'Educational institution') }}</span></div>
        </div>
        <address class="bst-contact-list">
          <a class="bst-contact-row" href="tel:+998652202255"><span class="bst-contact-icon"><Phone :size="19" aria-hidden="true" /></span><span>+998 65 220 22 55</span></a>
          <a class="bst-contact-row" href="mailto:buxsoliq@inbox.uz"><span class="bst-contact-icon"><Mail :size="19" aria-hidden="true" /></span><span>buxsoliq@inbox.uz</span></a>
          <a class="bst-contact-row" :href="mapUrl" target="_blank" rel="noopener noreferrer"><span class="bst-contact-icon"><MapPin :size="19" aria-hidden="true" /></span><span>{{ t('Бухара, ул. Пири Дастгир, 20', 'Buxoro shahri, Piri Dastgir ko‘chasi, 20-uy', '20 Piri Dastgir Street, Bukhara') }}</span></a>
          <a class="bst-contact-row" href="https://soliqtexnikum.uz/"><span class="bst-contact-icon"><Globe :size="19" aria-hidden="true" /></span><span>soliqtexnikum.uz</span></a>
          <div class="bst-contact-row"><span class="bst-contact-icon"><Clock :size="19" aria-hidden="true" /></span><span>{{ t('Пн–Пт: 08:00–17:00', 'Dushanba–Juma: 08:00–17:00', 'Mon–Fri: 08:00–17:00') }}</span></div>
        </address>
      </div>
      <section class="bst-footer-location" aria-labelledby="bst-footer-map-title">
        <div class="bst-map-heading">
          <div>
            <h4 id="bst-footer-map-title">{{ t('Мы на карте', 'Biz xaritada', 'Find us on the map') }}</h4>
            <p>{{ t('Бухара, ул. Пири Дастгир, 20', 'Buxoro shahri, Piri Dastgir ko‘chasi, 20-uy', '20 Piri Dastgir Street, Bukhara') }}</p>
          </div>
          <a class="bst-map-link" :href="mapUrl" target="_blank" rel="noopener noreferrer">{{ t('Открыть в Яндекс Картах', 'Yandex Xaritalarda ochish', 'Open in Yandex Maps') }}<ArrowUpRight :size="17" aria-hidden="true" /></a>
        </div>
        <div class="bst-map-frame">
          <iframe :src="mapWidget" :title="t('Бухарский налоговый техникум на Яндекс Картах', 'Buxoro soliq texnikumi Yandex Xaritalarda', 'Bukhara Tax Technical College on Yandex Maps')" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
        </div>
      </section>
      <section class="bst-footer-social" aria-labelledby="bst-footer-social-title">
        <a class="bst-qr-link" :href="telegramUrl" target="_blank" rel="noopener noreferrer" :aria-label="t('Открыть официальный Telegram-канал', 'Rasmiy Telegram kanalini ochish', 'Open the official Telegram channel')">
          <img src="/bst-telegram-qr.png" width="144" height="144" loading="lazy" :alt="t('QR-код Telegram-канала техникума', 'Texnikum Telegram kanalining QR kodi', 'QR code for the college Telegram channel')" />
        </a>
        <div class="bst-social-copy">
          <h4 id="bst-footer-social-title">{{ t('Социальные сети', 'Ijtimoiy tarmoqlar', 'Social media') }}</h4>
          <p>{{ t('Следите за новостями и событиями техникума в нашем официальном Telegram-канале.', 'Texnikum yangiliklari va tadbirlarini rasmiy Telegram kanalimizda kuzatib boring.', 'Follow college news and events on our official Telegram channel.') }}</p>
          <div class="bst-contact-socials">
            <a :href="telegramUrl" target="_blank" rel="noopener noreferrer"><Send :size="16" aria-hidden="true" /> @bux_soliqtexnikum <ArrowUpRight :size="15" aria-hidden="true" /></a>
            <a v-if="instagramUrl" :href="instagramUrl" target="_blank" rel="noopener noreferrer"><Instagram :size="16" aria-hidden="true" /> Instagram</a>
          </div>
        </div>
      </section>
    </div>
    <div class="container footer-bottom"><span>© {{ new Date().getFullYear() }} BST YURT RAVNAQI</span><span>BST YURT RAVNAQI · Buxoro Soliq Texnikumi</span></div>
  </footer>
</template>

<style scoped>
.footer .bst-footer-grid { grid-template-columns: minmax(0,1fr) minmax(0,.65fr) minmax(0,1.35fr); gap: 34px 42px; }
.bst-footer-grid > * { min-width: 0; }
.bst-footer-grid h4 { font-size: 13px; font-weight: 750; letter-spacing: .045em; text-transform: uppercase; margin: 0 0 16px; }
.bst-footer-grid .bst-footer-contact h4, .bst-footer-grid .bst-footer-location h4, .bst-footer-grid .bst-footer-social h4 { color: #f1cf70 !important; }
.bst-institution { display: flex; align-items: center; gap: 13px; margin-bottom: 20px; }
.bst-institution img { flex: 0 0 60px; width: 60px; height: 60px; object-fit: contain; border-radius: 12px; background: #fff; }
.bst-institution strong { display: block; font-size: 17px; line-height: 1.35; color: #fff; }
.bst-institution span { display: block; margin-top: 4px; color: #b7b8d1; font-size: 12px; }
.bst-contact-list { display: grid; gap: 9px; font-style: normal; }
.footer-grid .bst-contact-list .bst-contact-row { display: flex; align-items: center; gap: 11px; font-size: 14px; line-height: 1.4; color: #e6e7f3 !important; text-decoration: none; margin: 0; min-height: 44px; overflow-wrap: anywhere; }
.bst-contact-icon { display: grid; place-items: center; flex: 0 0 40px; width: 40px; height: 40px; color: #e8c65e; background: #e8c65e12; border: 1px solid #e8c65e24; border-radius: 12px; }
.footer-grid .bst-contact-list a:hover { color: #f1cf70 !important; }
.bst-footer-location, .bst-footer-social { grid-column: 1 / -1; }
.bst-map-heading { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
.bst-map-heading h4, .bst-footer-social h4 { margin-bottom: 6px; }
.footer-grid .bst-map-heading p, .footer-grid .bst-social-copy p { max-width: none; margin: 0; font-size: 14px; line-height: 1.6; }
.footer-grid .bst-map-link { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 8px 13px; margin: 0; border: 1px solid #e8c65e50; border-radius: 10px; color: #f1cf70 !important; font-size: 13px; text-decoration: none; }
.bst-map-frame { height: clamp(260px, 32vw, 380px); overflow: hidden; border: 1px solid #ffffff26; border-radius: 18px; background: #e7e9ed; }
.bst-map-frame iframe { display: block; width: 100%; height: 100%; border: 0; }
.bst-footer-social { display: flex; align-items: center; gap: 22px; padding: 22px 0 0; border-top: 1px solid #ffffff20; }
.footer-grid .bst-qr-link { display: block; flex: 0 0 auto; margin: 0; padding: 5px; background: #fff; border-radius: 15px; line-height: 0; }
.bst-qr-link img { display: block; width: 144px; height: 144px; object-fit: contain; }
.bst-social-copy { min-width: 0; }
.bst-contact-socials { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 13px; }
.footer-grid .bst-contact-socials a { display: inline-flex; align-items: center; gap: 7px; border: 1px solid #ffffff35; border-radius: 10px; padding: 10px 12px; min-height: 44px; font-size: 13px; line-height: 1.3; margin: 0; text-decoration: none; overflow-wrap: anywhere; }
.footer-grid .bst-contact-socials a:hover, .footer-grid .bst-map-link:hover { color: #080930 !important; background: #e0bb53; border-color: #e0bb53; }
.footer-grid a:focus-visible { outline: 2px solid #e0bb53; outline-offset: 3px; }
@media (max-width: 900px) {
  .footer .bst-footer-grid { grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 30px; }
  .footer .bst-footer-grid > .bst-footer-intro { grid-column: auto; }
  .bst-footer-contact { grid-column: 1 / -1; }
}
@media (max-width: 540px) {
  .footer .bst-footer-grid { grid-template-columns: minmax(0,1fr); gap: 26px; }
  .footer .bst-footer-grid > * { grid-column: 1 / -1; }
  .bst-footer-social { align-items: flex-start; gap: 14px; }
  .bst-qr-link img { width: 106px; height: 106px; }
  .footer-grid .bst-contact-socials a { font-size: 12px; padding: 9px; max-width: 100%; }
  .bst-map-heading { align-items: flex-start; }
}
@media (max-width: 360px) { .bst-footer-social { flex-direction: column; } }
</style>
