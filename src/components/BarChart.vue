<template>
  <!-- height 传 0 表示跟随父容器（父级 flex 高度） -->
  <div ref="el" :style="{ width: '100%', height: height ? height + 'px' : '100%' }"></div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: Number, default: 300 }
})
const emit = defineEmits(['pick'])

const el = ref(null)
let chart = null
let ro = null

const boxReady = () => !!el.value && el.value.clientWidth > 0 && el.value.clientHeight > 0

function render() {
  if (!boxReady()) return // 容器被 v-show 隐藏时先不初始化，等可见后再画
  if (!chart) {
    chart = echarts.init(el.value)
    chart.on('click', onClick)
  }
  chart.setOption(props.option, true)
}
function resize() {
  if (!chart) { render(); return }
  if (!boxReady()) return
  chart.resize()
}
function onClick(p) { if (p && p.componentType === 'series') emit('pick', p) }

onMounted(() => {
  render()
  window.addEventListener('resize', resize)
  // 容器从隐藏切到可见（v-show / 页签切换）时尺寸变化，需要重算
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => { if (chart) resize(); else render() })
    ro.observe(el.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  if (ro) { ro.disconnect(); ro = null }
  if (chart) { chart.dispose(); chart = null }
})

watch(() => props.option, () => render(), { deep: true })
</script>
