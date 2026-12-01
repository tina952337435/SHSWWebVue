<template>
  <div class="view-seg" role="group" aria-label="显示方式">
    <span class="seg-slider" :class="modelValue === 'table' ? 'to-right' : 'to-left'" aria-hidden="true"></span>
    <button
      type="button"
      class="vs-btn"
      :class="{ on: modelValue === 'chart' }"
      :aria-pressed="modelValue === 'chart'"
      title="曲线"
      @click="$emit('update:modelValue', 'chart')"
    >
      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
        <path d="M3 16.4h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        <path d="M3.6 13.1 7.7 8.9l2.8 2.6 4.5-5.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M12.9 5.3h3.4v3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
    <button
      type="button"
      class="vs-btn"
      :class="{ on: modelValue === 'table' }"
      :aria-pressed="modelValue === 'table'"
      title="表格"
      @click="$emit('update:modelValue', 'table')"
    >
      <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
        <rect x="3.2" y="4.4" width="13.6" height="11.2" rx="1.6" stroke="currentColor" stroke-width="1.6" />
        <path d="M3.2 8.2h13.6M3.2 11.9h13.6M8 8.2v7.4M12.4 8.2v7.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
      </svg>
    </button>
  </div>
</template>

<script setup>
defineProps({ modelValue: { type: String, default: 'chart' } })
defineEmits(['update:modelValue'])
</script>

<style scoped>
.view-seg {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 0;
  padding: 3px;
  border-radius: 9px;
  background: #fff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 2px rgba(20, 45, 70, .06);
}
/* 蓝色滑块：在两项之间平滑移动 */
.seg-slider {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 38px;
  height: 28px;
  border-radius: 7px;
  background: linear-gradient(180deg, #2f92f0, #017de4);
  box-shadow: 0 2px 6px rgba(1, 125, 228, .35);
  transition: transform .22s cubic-bezier(.4, 0, .2, 1);
  pointer-events: none;
}
.seg-slider.to-left { transform: translateX(0); }
.seg-slider.to-right { transform: translateX(38px); }

.vs-btn {
  position: relative;
  z-index: 1;
  width: 38px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #90a0b2;
  cursor: pointer;
  transition: color .18s ease, transform .18s ease;
}
.vs-btn:hover { color: #017de4; }
.vs-btn:active { transform: scale(.94); }
.vs-btn.on { color: #fff; }
.vs-btn.on:hover { color: #fff; }
</style>
