<template>
  <div class="embed">
    <iframe
      v-if="src"
      :src="src"
      class="embed-frame"
      frameborder="0"
      title="老系统页面"
    />
    <div v-else class="embed-empty">
      <div class="t1">未配置嵌入地址</div>
      <div class="t2">请在路由 meta 中配置 embedUrl</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const src = computed(() => route.meta.embedUrl || '')
</script>

<style scoped>
.embed {
  position: relative;
  width: 100%;
  height: 100%;
  background: #f2f4f7;
}
.embed-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: none;
}
.embed-empty {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #909399;
}
.embed-empty .t1 { font-size: 15px; font-weight: 700; color: #5b6b7b; }
.embed-empty .t2 { font-size: 12.5px; }
</style>
