<script setup lang="ts">
import {
  GraduationCap,
  Compass,
  BrainCircuit,
  ArrowUpRight,
} from "lucide-vue-next";
import { useApp } from "../stores/app";
const store = useApp();
</script>
<template>
  <div class="subpage-scene" aria-hidden="true">
    <div class="sub-scene-orbit ring-one"></div>
    <div class="sub-scene-orbit ring-two"></div>
    <div class="sub-scene-core">
      <div><Compass :size="55" :stroke-width="1" /><b>BST</b></div>
    </div>
    <div class="sub-scene-float f-one"><GraduationCap :size="24" /></div>
    <div class="sub-scene-float f-two"><BrainCircuit :size="22" /></div>
    <div class="sub-scene-star">✳</div>
    <span class="sub-scene-note">EXPLORE / DISCOVER / DECIDE</span>
  </div>
</template>
