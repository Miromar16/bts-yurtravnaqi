<script setup lang="ts">
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'

const store = useApp()
const tr = (ru:string,uz:string,en:string) => store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)

// Confirmed graduate details.
const graduate = {
  name: 'Soxibov Ulugbek',
  year: '2026',
  // Campus WebP assets already bypass the Cloudflare Worker.
  photo: '/campus/alumni-2026.webp',
}
const displayName = () => graduate.name
</script>

<template>
  <section id="graduates" class="bst-showcase bst-showcase-single" :aria-label="tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')">
    <div class="container bst-showcase-heading">
      <h2>{{tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')}}</h2>
      <p>{{tr('Знакомьтесь с выпускниками Бухарского налогового техникума.','Buxoro soliq texnikumi bitiruvchilari bilan tanishing.','Meet the graduates of Bukhara Tax Technical College.')}}</p>
    </div>
    <div class="bst-showcase-gallery">
      <div class="bst-showcase-rail">
        <div class="bst-showcase-track">
          <div class="bst-showcase-group">
            <article class="bst-showcase-item">
              <div class="bst-showcase-poster">
                <img class="bst-showcase-portrait" :src="graduate.photo" :alt="`${displayName()} — ${graduate.year}`" width="900" height="1200" loading="lazy" decoding="async" draggable="false" />
                <div class="bst-showcase-poster-lines" aria-hidden="true"></div>
                <div class="bst-showcase-poster-shade" aria-hidden="true"></div>
                <div class="bst-showcase-poster-logo"><span>BST</span><span>NAVIGATOR</span></div>
                <div class="bst-showcase-poster-number">{{graduate.year}}</div>
                <div class="bst-showcase-poster-bottom">
                  <span class="bst-showcase-poster-kicker">{{tr('ИСТОРИЯ ВЫПУСКНИКА','BITIRUVCHI HIKOYASI','GRADUATE STORY')}}</span>
                  <h3>{{displayName()}}</h3>
                  <strong>{{tr('Программист','Dasturchi','Programmer')}}</strong>
                  <p>{{tr('Окончил Бухарский налоговый техникум в 2026 году. В настоящее время работает программистом.','2026-yilda Buxoro soliq texnikumini bitirgan. Hozirda dasturchi bo‘lib ishlaydi.','Graduated from Bukhara Tax Technical College in 2026. Currently works as a programmer.')}}</p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.bst-showcase-single { scroll-margin-top: 92px; }
.bst-showcase-single .bst-showcase-track { width: min(100%, var(--showcase-card-width)); }
.bst-showcase-single .bst-showcase-poster { margin-top: 0; }
/* Keep the year directly above the caption, as in the original poster design. */
.bst-showcase-single .bst-showcase-poster-bottom { min-height: 127px; justify-content: flex-start; }
@media (max-width: 650px) {
  .bst-showcase-single .bst-showcase-track { width: min(100%, 305px); }
}
</style>
