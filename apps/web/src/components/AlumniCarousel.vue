<script setup lang="ts">
import {useApp} from '../stores/app'
import {modernUz} from '../lib/uz'
const store = useApp()
const tr = (ru:string,uz:string,en:string) => store.lang==='ru'?ru:store.lang==='en'?en:modernUz(uz)
</script>

<template>
  <section id="graduates" class="bst-showcase bst-alumni-coming-soon" :aria-label="tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')">
    <div class="container bst-showcase-heading">
      <div class="bst-showcase-eyebrow"><span class="bst-showcase-dot"></span> BST YURT RAVNAQI / ALUMNI</div>
      <h2>{{tr('Наши выпускники','Bitiruvchilarimiz','Our graduates')}}</h2>
      <p role="status">{{tr('Профили выпускников появятся в скором времени.','Bitiruvchilarning profillari tez orada e’lon qilinadi.','Alumni profiles will be available soon.')}}</p>
    </div>
  </section>
</template>

<style scoped>
.bst-alumni-coming-soon .bst-showcase-heading { margin-bottom: 0; }
.bst-alumni-coming-soon { scroll-margin-top: 92px; }
</style>
