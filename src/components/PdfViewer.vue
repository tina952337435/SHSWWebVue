<template>
  <div class="pv">
    <!-- 工具条 -->
    <div class="pv-bar">
      <button type="button" :disabled="page <= 1" @click="go(page - 1)">‹</button>
      <span class="pg">{{ page }} / {{ total || '—' }}</span>
      <button type="button" :disabled="page >= total" @click="go(page + 1)">›</button>
      <span class="sp"></span>
      <button type="button" :disabled="zoom <= 60" @click="setZoom(zoom - 20)">−</button>
      <span class="zoom">{{ zoom }}%</span>
      <button type="button" :disabled="zoom >= 200" @click="setZoom(zoom + 20)">+</button>
    </div>

    <div class="pv-body">
      <!-- 左侧缩略图 -->
      <div class="thumbs">
        <div
          v-for="p in total" :key="p"
          class="thumb" :class="{ on: p === page }"
          @click="go(p)"
        >
          <canvas :ref="(el) => setThumbEl(p, el)"></canvas>
          <span>{{ p }}</span>
        </div>
      </div>

      <!-- 正文：所有页竖排连续滚动 -->
      <div ref="stageEl" class="stage" @scroll="onScroll">
        <div
          v-for="p in total" :key="p"
          :ref="(el) => setPageEl(p, el)"
          class="page"
        >
          <canvas :ref="(el) => setPageCanvas(p, el)"></canvas>
          <div class="pnum">{{ p }}</div>
        </div>
        <div v-if="loading" class="ph">正在加载 PDF…</div>
        <div v-else-if="err" class="ph">PDF 加载失败</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'

const props = defineProps({
  src: { type: String, required: true }
})
const emit = defineEmits(['fallback'])

const page = ref(1)
const total = ref(0)
const zoom = ref(100)
const loading = ref(true)
const err = ref(false)

const stageEl = ref(null)
const pageEls = new Map()
const pageCanvases = new Map()
const thumbRefs = new Map()

let pdfDoc = null
let ro = null
let disposed = false
const renderTasks = new Map()

function setThumbEl(p, el) {
  if (el) thumbRefs.set(p, el)
  else thumbRefs.delete(p)
}
function setPageEl(p, el) {
  if (el) pageEls.set(p, el)
  else pageEls.delete(p)
}
function setPageCanvas(p, el) {
  if (el) pageCanvases.set(p, el)
  else pageCanvases.delete(p)
}

async function load() {
  loading.value = true
  err.value = false
  try {
    const pdfjs = await import('pdfjs-dist')
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    pdfDoc = await pdfjs.getDocument(props.src).promise
    total.value = pdfDoc.numPages
    page.value = 1
    loading.value = false
    await nextTick()
    renderThumbs()
    renderAll()
  } catch (e) {
    loading.value = false
    err.value = true
    emit('fallback')
  }
}

/* 渲染串行化：避免缩放 / 窗口变化时多轮渲染并发写同一 canvas，导致页面倒置或错乱 */
let mainRendering = false
let mainPending = false

async function renderAll() {
  if (mainRendering) { mainPending = true; return }
  mainRendering = true
  try {
    await renderAllOnce()
  } finally {
    mainRendering = false
    if (mainPending && !disposed) {
      mainPending = false
      renderAll()
    }
  }
}

async function renderAllOnce() {
  if (!pdfDoc || disposed) return
  const stage = stageEl.value
  const width = stage ? Math.max(200, stage.clientWidth - 48) : 800
  const dpr = window.devicePixelRatio || 1
  for (let i = 1; i <= total.value; i++) {
    if (disposed) return
    const canvas = pageCanvases.get(i)
    if (!canvas) continue
    try {
      const pg = await pdfDoc.getPage(i)
      const base = pg.getViewport({ scale: 1 })
      const scale = (width / base.width) * (zoom.value / 100)
      const vp = pg.getViewport({ scale })
      canvas.width = Math.floor(vp.width * dpr)
      canvas.height = Math.floor(vp.height * dpr)
      canvas.style.width = `${Math.floor(vp.width)}px`
      canvas.style.height = `${Math.floor(vp.height)}px`
      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // 同一页上一轮渲染还没结束的先取消，避免并发写同一 canvas
      const prev = renderTasks.get(i)
      if (prev) { try { prev.cancel() } catch (e) { /* 忽略 */ } }
      const task = pg.render({ canvasContext: ctx, viewport: vp })
      renderTasks.set(i, task)
      await task.promise
    } catch (e) { /* 取消 / 单页失败跳过 */ }
  }
}

let thumbsRendering = false
async function renderThumbs() {
  if (!pdfDoc || disposed || thumbsRendering) return
  thumbsRendering = true
  const dpr = window.devicePixelRatio || 1
  for (let i = 1; i <= total.value; i++) {
    const c = thumbRefs.get(i)
    if (!c) continue
    try {
      const pg = await pdfDoc.getPage(i)
      const base = pg.getViewport({ scale: 1 })
      const vp = pg.getViewport({ scale: 120 / base.width })
      c.width = Math.floor(vp.width * dpr)
      c.height = Math.floor(vp.height * dpr)
      c.style.width = `${Math.floor(vp.width)}px`
      c.style.height = `${Math.floor(vp.height)}px`
      const ctx = c.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      await pg.render({ canvasContext: ctx, viewport: vp }).promise
    } catch (e) { /* 单页失败跳过 */ }
  }
  thumbsRendering = false
}

/** 滚动到第 p 页（把该页顶端对齐到视口顶部） */
function go(p) {
  if (!total.value || !stageEl.value) return
  const n = Math.min(Math.max(1, p), total.value)
  const el = pageEls.get(n)
  if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
  page.value = n
}

function setZoom(z) {
  const n = Math.min(200, Math.max(60, z))
  if (n === zoom.value) return
  zoom.value = n
  renderAll()
}

/** 滚动时根据视口顶部所处页面更新页码 */
function onScroll() {
  if (!stageEl.value || !total.value) return
  const stage = stageEl.value
  const top = stage.scrollTop + 8
  let cur = 1
  for (let i = 1; i <= total.value; i++) {
    const el = pageEls.get(i)
    if (!el) continue
    if (el.offsetTop <= top) cur = i
    else break
  }
  page.value = cur
}

let t = null
function onResize() {
  clearTimeout(t)
  t = setTimeout(() => renderAll(), 150)
}

onMounted(() => {
  load()
  if (typeof ResizeObserver !== 'undefined' && stageEl.value) {
    ro = new ResizeObserver(onResize)
    ro.observe(stageEl.value)
  }
})

onBeforeUnmount(() => {
  disposed = true
  clearTimeout(t)
  if (ro) { ro.disconnect(); ro = null }
  renderTasks.forEach((task) => { try { task.cancel() } catch (e) { /* 忽略 */ } })
  renderTasks.clear()
  if (pdfDoc) { try { pdfDoc.destroy() } catch (e) { /* 忽略 */ } }
})
</script>

<style scoped>
.pv { display: flex; flex-direction: column; height: 100%; background: #fff; }

.pv-bar {
  flex: none; display: flex; align-items: center; gap: 6px; height: 42px; padding: 0 10px;
  background: #fff; border-bottom: 1px solid #ebeef5;
}
.pv-bar button {
  height: 28px; min-width: 30px; padding: 0 8px; border: 1px solid #dcdfe6; border-radius: 4px;
  background: #fff; color: #5b6b7b; font-size: 14px; line-height: 1; cursor: pointer;
}
.pv-bar button:hover:not(:disabled) { border-color: #017de4; color: #017de4; }
.pv-bar button:disabled { opacity: .4; cursor: default; }
.pv-bar .pg { font-size: 13px; color: #5b6b7b; font-variant-numeric: tabular-nums; min-width: 56px; text-align: center; }
.pv-bar .sp { flex: 1; }
.pv-bar .zoom { font-size: 13px; color: #5b6b7b; min-width: 48px; text-align: center; font-variant-numeric: tabular-nums; }

.pv-body { flex: 1; min-height: 0; display: flex; }

.thumbs {
  width: 148px; flex: none; overflow: auto; padding: 10px 10px 2px;
  background: #fafbfc; border-right: 1px solid #ebeef5;
}
.thumb { margin-bottom: 12px; text-align: center; cursor: pointer; }
.thumb canvas {
  display: block; margin: 0 auto; background: #fff;
  border: 1px solid #e4e7ed; box-shadow: 0 1px 3px rgba(20, 50, 80, .08);
}
.thumb.on canvas { border-color: #017de4; box-shadow: 0 0 0 2px rgba(1, 125, 228, .22); }
.thumb span { display: block; margin-top: 3px; font-size: 12px; color: #7d8b9a; }
.thumb.on span { color: #017de4; font-weight: 600; }

.stage {
  position: relative;
  flex: 1; min-width: 0; overflow: auto; padding: 16px; background: #fff;
}
.page {
  display: flex; flex-direction: column; align-items: center;
  margin: 0 auto 16px; max-width: 100%;
}
.page canvas {
  display: block; max-width: 100%; background: #fff;
  box-shadow: 0 2px 12px rgba(20, 50, 80, .16);
}
.page .pnum {
  margin-top: 6px; font-size: 11px; color: #b0bcc9; font-variant-numeric: tabular-nums;
}
.stage .ph {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  font-size: 13px; color: #8a94a3;
}
</style>
