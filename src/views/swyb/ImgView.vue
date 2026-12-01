<template>
  <div class="img-view">
    <img v-if="ok" :src="src" :alt="imgName" @error="ok = false" />
    <div v-else class="img-miss">
      <div class="im-ico">🖼</div>
      <div>未找到图片</div>
      <div class="im-name">public/images/{{ imgName }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'

const props = defineProps({
  // 图片文件名（不含 images/ 前缀），如 'sq.png'
  img: { type: String, default: '' }
})

const route = useRoute()

// 作为路由页面时从 meta.img 取；作为普通组件时用 props.img
const imgName = computed(() => props.img || route.meta.img || '')
const src = computed(() => `${import.meta.env.BASE_URL}images/${imgName.value}`)

const ok = ref(true)
watch(src, () => { ok.value = true })
</script>

<style scoped>
/* 图片铺满整个内容区、拉伸填满，不留空隙 */
.img-view {
  position: absolute; inset: 0;
  overflow: hidden; background: #eef1f5;
}
.img-view img {
  width: 100%; height: 100%;
  object-fit: fill; display: block;
}
.img-miss {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; color: var(--txt3);
}
.img-miss .im-ico { font-size: 44px; margin-bottom: 8px; }
.img-miss .im-name { font-size: 12px; color: #b0b6bf; margin-top: 8px; }
</style>
