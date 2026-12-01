<template>
  <div class="stub">
    <div class="box">
      <h2>{{ name }}</h2>
      <p>{{ desc }}</p>
      <div class="tip">该功能已列入调研提纲，待后续排期设计。</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { SUBMENUS } from '@/config/menu'

const route = useRoute()
const mod = computed(() => route.meta.mod || route.params.mod || 'zp')
const sub = computed(() => route.params.sub || route.meta.sub || '')
const name = computed(() => {
  const it = (SUBMENUS[mod.value] || []).find((x) => x.k === sub.value)
  return it ? it.n : (route.meta.title || '功能')
})
const desc = computed(() => {
  const it = (SUBMENUS[mod.value] || []).find((x) => x.k === sub.value)
  return it ? it.s : ''
})
</script>
