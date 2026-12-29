<template>
  <div class="pm" ref="wrapRef">
    <div class="pm-title">水文站网规划布局图</div>
    <svg
      ref="svgRef"
      :viewBox="vb"
      preserveAspectRatio="xMidYMid meet"
      :style="{ cursor: dragging ? 'grabbing' : 'grab' }"
      @wheel.prevent="onWheel"
      @mousedown.prevent="onDown"
    >
      <defs>
        <pattern id="pmGrid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#e8eef5" stroke-width="1" />
        </pattern>
      </defs>
      <rect :width="MW" :height="MH" fill="#e9eef4" />

      <!-- 底图瓦片 -->
      <image
        v-for="t in tiles"
        :key="t.k"
        v-memo="[t.k, t.url, t.x, t.y, t.w, t.h]"
        :href="t.url"
        :x="t.x"
        :y="t.y"
        :width="t.w"
        :height="t.h"
        preserveAspectRatio="none"
      />

      <!-- 水利片区边界 -->
      <g v-if="SLP2000.length">
        <path
          v-for="(d, i) in slpPaths"
          :key="'s' + i"
          :d="d"
          fill="rgba(1,125,228,.035)"
          fill-rule="evenodd"
          stroke="rgba(1,125,228,.28)"
          stroke-width="1"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
        />
      </g>
      <!-- 行政区边界 -->
      <g v-if="XZQ2000.length">
        <path
          v-for="(d, i) in distPaths"
          :key="'d' + i"
          :d="d"
          fill="none"
          fill-rule="evenodd"
          stroke="rgba(70,100,135,.3)"
          stroke-width="1"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
        />
      </g>

      <!-- 规划站点 -->
      <g
        v-for="d in dots"
        :key="d.s.code"
        v-memo="[d.s.code, d.x, d.y, d.r, d.s.action, d.s.type, selectedCode === d.s.code, showLabels, uK]"
        :transform="`translate(${d.x.toFixed(1)} ${d.y.toFixed(1)})`"
        style="cursor: pointer"
        @mouseenter="showTip(d.s, $event)"
        @mouseleave="hideTip"
        @click.stop="pick(d.s)"
      >
        <circle :r="(d.r + 5) * uK" fill="transparent" />
        <!-- 水位站（待升级）等带点标记外圈先画白底 -->
        <!-- 水文站：实心倒三角 -->
        <polygon
          v-if="d.s.type === '水文站'"
          :points="triDown(d.r)"
          :fill="colorOf(d.s)"
          stroke="#fff"
          :stroke-width="1.1 * uK"
        />
        <!-- 水位站：空心倒三角 -->
        <polygon
          v-else-if="d.s.type === '水位站'"
          :points="triDown(d.r)"
          fill="#fff"
          :stroke="colorOf(d.s)"
          :stroke-width="1.8 * uK"
          stroke-linejoin="round"
        />
        <!-- 水位站（待升级）：空心倒三角 + 内点 -->
        <g v-else-if="d.s.type === '水位站（待升级）'">
          <polygon
            :points="triDown(d.r)"
            fill="#fff"
            :stroke="colorOf(d.s)"
            :stroke-width="1.7 * uK"
            stroke-linejoin="round"
            :stroke-dasharray="`${2.6 * uK} ${1.6 * uK}`"
          />
          <circle :r="1.1 * uK" :fill="colorOf(d.s)" />
        </g>
        <!-- 雨量站：实心圆 -->
        <circle
          v-else-if="d.s.type === '雨量站'"
          :r="d.r * 0.9 * uK"
          :fill="colorOf(d.s)"
          stroke="#fff"
          :stroke-width="1.1 * uK"
        />
        <!-- 水位站（水情）：空心倒三角 + 内三角 -->
        <g v-else-if="d.s.type === '水位站（水情）'">
          <polygon
            :points="triDown(d.r)"
            fill="#fff"
            :stroke="colorOf(d.s)"
            :stroke-width="1.7 * uK"
            stroke-linejoin="round"
          />
          <polygon
            :points="triDown(d.r * 0.45)"
            :fill="colorOf(d.s)"
          />
        </g>
        <!-- 雨量站（水情）：空心圆 -->
        <circle
          v-else
          :r="d.r * 0.9 * uK"
          fill="#fff"
          :stroke="colorOf(d.s)"
          :stroke-width="1.8 * uK"
        />

        <circle
          v-if="selectedCode === d.s.code"
          :r="(d.r + 4) * uK"
          fill="none"
          stroke="#017de4"
          :stroke-width="1.5 * uK"
        />
        <circle
          v-if="selectedCode === d.s.code"
          class="pulse-ring"
          :r="(d.r + 3) * uK"
          fill="none"
          :stroke="colorOf(d.s)"
          :stroke-width="2.2 * uK"
        />
        <g v-if="showLabels || selectedCode === d.s.code" pointer-events="none">
          <text
            text-anchor="middle"
            :y="-(d.r + 6) * uK"
            :font-size="8.2 * uK"
            fill="#17324a"
            font-weight="600"
            :stroke-width="2.2 * uK"
            style="paint-order: stroke; stroke: #fff"
          >{{ d.s.name }}</text>
        </g>
      </g>
    </svg>

    <!-- 图例 -->
    <div class="pm-legend">
      <div class="lg-hd">图例</div>
      <div class="lg-sec">规划类型</div>
      <div v-for="a in PLAN_ACTIONS" :key="a.k" class="lg-row">
        <i class="dot" :style="{ background: a.color }"></i>{{ a.k }}
      </div>
      <div class="lg-sec">站点类型</div>
      <div class="lg-row">
        <svg width="12" height="12" viewBox="0 0 12 12"><polygon points="6,10.4 1.3,2.4 10.7,2.4" fill="#35506a" /></svg>水文站
      </div>
      <div class="lg-row">
        <svg width="12" height="12" viewBox="0 0 12 12"><polygon points="6,10.4 1.3,2.4 10.7,2.4" fill="#fff" stroke="#35506a" stroke-width="1.6" /></svg>水位站
      </div>
      <div class="lg-row">
        <svg width="12" height="12" viewBox="0 0 12 12"><polygon points="6,10.4 1.3,2.4 10.7,2.4" fill="#fff" stroke="#35506a" stroke-width="1.5" stroke-dasharray="2.6 1.6" /><circle cx="6" cy="5.6" r="1.1" fill="#35506a" /></svg>水位站（待升级）
      </div>
      <div class="lg-row">
        <svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.4" fill="#35506a" /></svg>雨量站
      </div>
      <div class="lg-row">
        <svg width="12" height="12" viewBox="0 0 12 12"><polygon points="6,10.4 1.3,2.4 10.7,2.4" fill="#fff" stroke="#35506a" stroke-width="1.5" /><polygon points="6,8 3.6,4.4 8.4,4.4" fill="#35506a" /></svg>水位站（水情）
      </div>
      <div class="lg-row">
        <svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4.4" fill="#fff" stroke="#35506a" stroke-width="1.6" /></svg>雨量站（水情）
      </div>
    </div>

    <!-- 悬浮提示 -->
    <div v-if="tip.show" class="pm-tip" :style="{ left: tip.left + 'px', top: tip.top + 'px' }">
      <b>{{ tip.s.name }}</b><span class="tag" :style="{ background: colorOf(tip.s) }">{{ tip.s.action }}</span><br />
      <span>{{ tip.s.type }}</span> · <span>{{ tip.s.dist }}</span><br />
      <span>{{ tip.s.slp }} · {{ tip.s.stage }} · 建设进度：{{ tip.s.progress }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, reactive, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { MW, MH, XS, YS, X0, Y0, proj, tileUrl, nextTileBase, WORLD, WORLD_HALF } from '@/utils/mapProj'
import { PLAN_ACTIONS, actionColor } from '@/data/planNetwork'

const props = defineProps({
  stations: { type: Array, default: () => [] },
  selectedCode: { type: String, default: '' }
})
const emit = defineEmits(['select'])

const wrapRef = ref(null)
const svgRef = ref(null)
const px = reactive({ w: 0, h: 0 })
const view = reactive({ x: 0, y: 0, w: MW, h: MH })
const vb = computed(() => `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`)
const SLP2000 = shallowRef([])
const XZQ2000 = shallowRef([])
const BASE_URL = import.meta.env.BASE_URL

const colorOf = (s) => actionColor(s.action)
const viewAR = () => (px.w && px.h ? px.w / px.h : MW / MH)
const uK = computed(() => (px.w ? view.w / px.w : 1))
const fitScale = () => (px.w && px.h ? Math.min(px.w / view.w, px.h / view.h) : 1)

function clampAxis(v, size, box) {
  const min = -size * 0.4
  const max = box - size * 0.6
  return Math.min(Math.max(min, v), max)
}
function clampView() {
  view.x = clampAxis(view.x, view.w, MW)
  view.y = clampAxis(view.y, view.h, MH)
}
function fitCity() {
  const ar = viewAR()
  let w = MW * 0.94
  let h = w / ar
  if (h < MH * 0.94) { h = MH * 0.94; w = h * ar }
  view.w = Math.min(w, Math.max(MW, MH * ar))
  view.h = view.w / ar
  view.x = (MW - view.w) / 2
  view.y = (MH - view.h) / 2
  clampView()
}
function fitStations() {
  if (!props.stations.length || !px.w) { if (px.w) fitCity(); return }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const s of props.stations) {
    const [x, y] = proj(s.lon, s.lat)
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  const ar = viewAR()
  const bw = Math.max(x1 - x0, 40)
  const bh = Math.max(y1 - y0, 40)
  let w = Math.max(bw * 1.5, bh * 1.5 * ar, 160)
  w = Math.min(w, Math.max(MW, MH * ar))
  view.w = w
  view.h = w / ar
  view.x = (x0 + x1) / 2 - view.w / 2
  view.y = (y0 + y1) / 2 - view.h / 2
  clampView()
}

function measure() {
  const el = svgRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const oldW = px.w, oldH = px.h
  px.w = r.width
  px.h = r.height
  if (!oldW && px.w) fitCity()
  else if (oldW && px.w && (oldW !== px.w || oldH !== px.h)) fitCity()
}

/* 瓦片 */
function toSvg(x, y) { return [((x - X0) / XS) * MW, ((Y0 - y) / YS) * MH] }
function ringsOf(geometry) {
  const rings = []
  const walk = (node) => {
    if (!Array.isArray(node) || !node.length) return
    if (typeof node[0] === 'number') return
    if (typeof node[0][0] === 'number') { rings.push(node); return }
    node.forEach(walk)
  }
  if (geometry && geometry.coordinates) walk(geometry.coordinates)
  return rings
}
function geoPath(geometry) {
  let d = ''
  for (const ring of ringsOf(geometry)) {
    if (ring.length < 3) continue
    ring.forEach((pt, i) => {
      const [sx, sy] = toSvg(pt[0], pt[1])
      d += (i ? 'L' : 'M') + sx.toFixed(1) + ',' + sy.toFixed(1)
    })
    d += 'Z'
  }
  return d
}
const slpPaths = computed(() => SLP2000.value.map((f) => geoPath(f.geometry)).filter(Boolean))
const distPaths = computed(() => XZQ2000.value.map((f) => geoPath(f.geometry)).filter(Boolean))

const tileZ = computed(() => {
  const v = Math.log2(((fitScale() * MW) / XS) * (WORLD / 256))
  return Math.max(3, Math.min(17, Math.ceil(v)))
})
const tiles = computed(() => {
  const z = tileZ.value
  const n = 2 ** z
  const out = []
  const gx0 = X0 + (view.x / MW) * XS
  const gx1 = X0 + ((view.x + view.w) / MW) * XS
  const gy1 = Y0 - (view.y / MH) * YS
  const gy0 = Y0 - ((view.y + view.h) / MH) * YS
  const t = WORLD / n
  const c0 = Math.floor((gx0 + WORLD_HALF) / t)
  const c1 = Math.floor((gx1 + WORLD_HALF) / t)
  const r0 = Math.floor((WORLD_HALF - gy1) / t)
  const r1 = Math.floor((WORLD_HALF - gy0) / t)
  const bw = (t / XS) * MW
  const bh = (t / YS) * MH
  for (let cr = Math.max(0, r0); cr <= Math.min(n - 1, r1); cr++) {
    for (let cc = Math.max(0, c0); cc <= Math.min(n - 1, c1); cc++) {
      out.push({
        k: `${z}/${cr}/${cc}`,
        url: tileUrl(z, cr, cc),
        x: (((cc * t - WORLD_HALF) - X0) / XS) * MW,
        y: ((Y0 - (WORLD_HALF - cr * t)) / YS) * MH,
        w: bw + 0.4,
        h: bh + 0.4
      })
    }
  }
  return out
})

/* 站点 */
const showLabels = computed(() => view.w <= MW * 0.5)
const dots = computed(() => {
  const minX = view.x - 60 * uK.value
  const maxX = view.x + view.w + 60 * uK.value
  const minY = view.y - 60 * uK.value
  const maxY = view.y + view.h + 60 * uK.value
  return props.stations.map((s) => {
    const [x, y] = proj(s.lon, s.lat)
    return { s, x, y, r: 6.2 }
  }).filter((d) => d.x >= minX && d.x <= maxX && d.y >= minY && d.y <= maxY)
})

const triDown = (r) => {
  const a = r * 1.35 * uK.value
  return `0,${a} ${a * 0.95},${-a * 0.8} ${-a * 0.95},${-a * 0.8}`
}

/* 交互 */
const dragging = ref(false)
const drag = { sx: 0, sy: 0, vx: 0, vy: 0, moved: false }
let moveEvt = null, moveRaf = 0, suppressClick = false
function onDown(e) {
  if (e.button !== 0) return
  dragging.value = true
  drag.sx = e.clientX; drag.sy = e.clientY
  drag.vx = view.x; drag.vy = view.y
  drag.moved = false
  hideTip()
}
function applyMove() {
  moveRaf = 0
  if (!dragging.value || !moveEvt) return
  const dx = moveEvt.clientX - drag.sx
  const dy = moveEvt.clientY - drag.sy
  if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 3) return
  drag.moved = true
  const s = fitScale()
  view.x = drag.vx - dx / s
  view.y = drag.vy - dy / s
  clampView()
}
function onMove(e) {
  if (!dragging.value) return
  moveEvt = e
  if (!moveRaf) moveRaf = requestAnimationFrame(applyMove)
}
function onUp() {
  dragging.value = false
  if (drag.moved) {
    suppressClick = true
    setTimeout(() => { suppressClick = false }, 0)
  }
}
function onWheel(e) {
  const el = svgRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const s = fitScale()
  const ox = (r.width - view.w * s) / 2
  const oy = (r.height - view.h * s) / 2
  const cx = view.x + (e.clientX - r.left - ox) / s
  const cy = view.y + (e.clientY - r.top - oy) / s
  const ar = viewAR()
  const wmax = Math.max(MW, MH * ar)
  const nw = Math.min(wmax, Math.max(MW * 0.05, view.w * (e.deltaY < 0 ? 0.84 : 1.19)))
  const f = nw / view.w
  view.x = cx - (cx - view.x) * f
  view.y = cy - (cy - view.y) * f
  view.w = nw
  view.h = nw / ar
  clampView()
}

const tip = reactive({ show: false, left: 0, top: 0, s: null })
function showTip(s, e) {
  if (dragging.value) return
  const box = wrapRef.value ? wrapRef.value.getBoundingClientRect() : { left: 0, top: 0 }
  tip.s = s
  tip.show = true
  tip.left = e.clientX - box.left + 14
  tip.top = e.clientY - box.top + 14
}
function hideTip() { tip.show = false }
function pick(s) {
  if (suppressClick) return
  emit('select', s)
  fitToStation(s)
}

/** 点击站点后：地图放大并居中到该站点（定位更明显） */
function fitToStation(s) {
  if (!s || !px.w) return
  const [x, y] = proj(s.lon, s.lat)
  const ar = viewAR()
  const targetW = Math.max(MW * 0.06, Math.min(view.w, MW * 0.12))
  view.w = targetW
  view.h = targetW / ar
  view.x = x - view.w / 2
  view.y = y - view.h / 2
  clampView()
}

let ro = null
onMounted(() => {
  measure()
  ro = new ResizeObserver(() => measure())
  if (wrapRef.value) ro.observe(wrapRef.value)
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  fetch(BASE_URL + 'data/slp2000.json').then((r) => r.json()).then((d) => { SLP2000.value = d.features || [] }).catch(() => {})
  fetch(BASE_URL + 'data/xzq2000.json').then((r) => r.json()).then((d) => { XZQ2000.value = d.features || [] }).catch(() => {})
  if (props.stations.length) fitStations()
})
onBeforeUnmount(() => {
  if (ro) ro.disconnect()
  if (moveRaf) cancelAnimationFrame(moveRaf)
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
})
watch(() => props.stations, () => { hideTip(); fitStations() }, { flush: 'post' })
// 明细表点击选中站点时，地图也放大定位到该站（地图上点击已走 pick 的 fitToStation）
watch(() => props.selectedCode, (code) => {
  if (!code) return
  const s = props.stations.find((x) => x.code === code)
  if (s) nextTick(() => fitToStation(s))
})
</script>

<style scoped>
.pm { position: relative; width: 100%; height: 100%; background: #e9eef4; overflow: hidden; }
.pm > svg { width: 100%; height: 100%; display: block; }
.pm-title {
  position: absolute;
  left: 50%;
  top: 12px;
  transform: translateX(-50%);
  z-index: 5;
  pointer-events: none;
  background: rgba(255, 255, 255, .97);
  border: 1px solid rgba(1, 125, 228, .3);
  border-radius: 18px;
  padding: 7px 22px;
  font-size: 15px;
  font-weight: 700;
  color: #17324a;
  box-shadow: 0 4px 14px rgba(23, 50, 74, .14);
  white-space: nowrap;
}
.pm-legend {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 5;
  background: rgba(255, 255, 255, .95);
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 8px 12px 9px;
  font-size: 12px;
  color: #35506a;
  line-height: 1.75;
  max-width: 170px;
}
.pm-legend .lg-hd { font-weight: 700; color: #17324a; margin-bottom: 3px; }
.pm-legend .lg-sec { font-size: 11px; color: #93a4b5; margin: 3px 0 1px; }
.pm-legend .lg-row { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.pm-legend .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; flex: none; }
.pm-tip {
  position: absolute;
  z-index: 10;
  pointer-events: none;
  background: rgba(255, 255, 255, .97);
  border: 1px solid #cfe0f2;
  border-radius: 4px;
  padding: 7px 10px;
  font-size: 12px;
  color: #35506a;
  line-height: 1.7;
  box-shadow: 0 4px 14px rgba(23, 50, 74, .18);
  max-width: 260px;
}
.pm-tip b { color: #17324a; font-size: 13px; margin-right: 6px; }
.pm-tip .tag { color: #fff; font-size: 11px; border-radius: 2px; padding: 1px 6px; }

/* 选中站点：脉冲闪动环（扩散 + 淡出） */
.pulse-ring {
  transform-box: fill-box;
  transform-origin: center;
  animation: pulseRing 1.4s ease-out infinite;
}
@keyframes pulseRing {
  0% { transform: scale(1); opacity: .9; }
  70%, 100% { transform: scale(2.8); opacity: 0; }
}
</style>
