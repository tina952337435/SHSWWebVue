<template>
  <div class="sm">
    <div class="sm-body">
      <keep-alive>
        <component :is="view" />
      </keep-alive>
    </div>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ShipLedger from './components/ShipLedger.vue'
import ShipApply from './components/ShipApply.vue'
import ShipCrew from './components/ShipCrew.vue'
import ShipRepair from './components/ShipRepair.vue'
import ShipFuel from './components/ShipFuel.vue'
import ShipStats from './components/ShipStats.vue'

/* 船舶管理的子菜单在左侧菜单中展示，路由 /zw/cb/<key> */
const TABS = [
  { k: 'ledger', n: '船舶台账', c: ShipLedger },
  { k: 'apply', n: '用船登记', c: ShipApply },
  { k: 'repair', n: '维修台账', c: ShipRepair },
  { k: 'fuel', n: '用油台账', c: ShipFuel },
  { k: 'stats', n: '统计分析', c: ShipStats },
  { k: 'crew', n: '船员管理', c: ShipCrew }
]
const route = useRoute()
const router = useRouter()
const cur = computed(() => {
  const k = route.params.tab
  return TABS.some((t) => t.k === k) ? k : 'ledger'
})
watch(
  () => route.path,
  () => {
    if (route.path === '/zw/cb') router.replace('/zw/cb/ledger')
  },
  { immediate: true }
)
const view = computed(() => (TABS.find((t) => t.k === cur.value) || TABS[0]).c)
</script>

<style scoped>
.sm { height: 100%; display: flex; flex-direction: column; background: #f5f7fa; }
.sm-body { flex: 1; min-height: 0; overflow: hidden; padding: 10px; }
.sm-body > :deep(*) { height: 100%; }
</style>
