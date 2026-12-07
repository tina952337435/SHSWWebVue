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

/** 在模块菜单（含子级）里找当前项 */
function findNode(list, key) {
  for (const n of list || []) {
    if (n.k === key) return n
    if (n.children && n.children.length) {
      const hit = findNode(n.children, key)
      if (hit) return hit
    }
  }
  return null
}

const node = computed(() => findNode(SUBMENUS[mod.value] || [], sub.value))
const name = computed(() => (node.value ? node.value.n : (route.meta.title || '功能')))
const desc = computed(() => (node.value ? node.value.s : ''))
</script>
