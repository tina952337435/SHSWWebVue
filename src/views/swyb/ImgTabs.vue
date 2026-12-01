<template>
  <div class="img-tabs">
    <div class="it-tabs">
      <span
        v-for="(t, i) in tabs"
        :key="i"
        :class="{ on: i === cur }"
        @click="cur = i"
      >
        {{ t.label }}
      </span>
    </div>
    <div class="it-body">
      <ImgView v-if="tabs[cur]" :img="tabs[cur].img" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import ImgView from './ImgView.vue'

const props = defineProps({
  tabs: { type: Array, default: () => [] }
})

const route = useRoute()

// 作为路由页面时从 meta.tabs 取；作为普通组件时用 props.tabs
const tabs = computed(() => (props.tabs.length ? props.tabs : route.meta.tabs || []))
const cur = ref(0)

watch(tabs, () => { cur.value = 0 })
</script>

<style scoped>
.img-tabs {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; background: #eef1f5;
}
.it-tabs {
  flex: none; display: flex; align-items: center; padding: 0 16px;
  background: #fff; border-bottom: 1px solid var(--bnd);
}
.it-tabs span {
  padding: 12px 22px; font-size: 15px; font-weight: 700; color: var(--txt2);
  cursor: pointer; user-select: none; border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.it-tabs span.on { color: var(--nav); border-bottom-color: var(--nav); }
.it-body { flex: 1; position: relative; min-height: 0; }
</style>
