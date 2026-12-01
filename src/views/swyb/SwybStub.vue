<template>
  <div class="sw-page">
    <div class="sw-stub">
      <div class="ico">☁</div>
      <h3>{{ title }}</h3>
      <p>菜单已预留，功能页面待后续建设。</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(() => route.meta.title || '功能')
</script>

<style scoped>
.sw-stub {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: #fff; border: 1px solid var(--bnd); border-radius: 4px; color: var(--txt3);
}
.sw-stub .ico { font-size: 34px; color: #b9cfe6; margin-bottom: 8px; }
.sw-stub h3 { font-size: 18px; color: var(--txt); margin-bottom: 6px; }
.sw-stub p { font-size: 14px; }
</style>
