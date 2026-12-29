<template>
  <div class="wqgis" :class="{ 'side-open': panelOpen }">
    <div class="mapwrap" ref="mapWrap">
      <svg
        ref="mapRef"
        :viewBox="vb"
        preserveAspectRatio="xMidYMid meet"
        :style="{ cursor: dragging ? 'grabbing' : 'grab' }"
        @wheel.prevent="onWheel"
        @mousedown.prevent="onDown"
        @dblclick="resetView"
      >
        <defs>
          <radialGradient id="wqGlow">
            <stop offset="0%" stop-color="#3ba4f2" stop-opacity=".42" />
            <stop offset="45%" stop-color="#3ba4f2" stop-opacity=".14" />
            <stop offset="100%" stop-color="#3ba4f2" stop-opacity="0" />
          </radialGradient>
          <!-- 立体球形渐变：每类一个（左上高光 → 本色 → 边缘加深） -->
          <radialGradient v-for="s in SPH" :id="'wqSph' + s.k" :key="s.k" cx="34%" cy="28%" r="78%">
            <stop offset="0%" :stop-color="s.light" />
            <stop offset="52%" :stop-color="s.color" />
            <stop offset="100%" :stop-color="s.dark" />
          </radialGradient>
          <radialGradient id="wqSphOff" cx="34%" cy="28%" r="78%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="52%" stop-color="#d7dce3" />
            <stop offset="100%" stop-color="#a8b1bc" />
          </radialGradient>
        </defs>

        <rect :width="MW" :height="MH" fill="#e9eef4" />
        <image
          v-for="t in tiles"
          :key="t.k"
          :href="t.url"
          :x="t.x" :y="t.y" :width="t.w" :height="t.h"
          preserveAspectRatio="none"
          @load="onTileLoad"
          @error="onTileError"
        />

        <!-- 河道分断面着色：用 SHSWZZModeRiver2000.json 的真实河道段多边形，按该河最近断面类别色填充 -->
        <g v-if="riverPolys.length" class="river-layer" pointer-events="none">
          <path
            v-for="p in riverPolys"
            :key="p.key"
            :d="p.d"
            :fill="p.color"
            fill-opacity=".62"
            :stroke="p.color"
            stroke-opacity=".85"
            :stroke-width="0.6 * uK"
            stroke-linejoin="round"
          />
        </g>

        <!-- 兜底：没有真实矢量数据的河道用示意线 -->
        <g v-if="riverSegs.length" class="river-layer" pointer-events="none">
          <path
            v-for="p in riverSegs"
            :key="p.color"
            :d="p.d"
            fill="none"
            :stroke="p.color"
            :stroke-width="2.4 * uK"
            stroke-linecap="round"
            stroke-linejoin="round"
            opacity=".8"
          />
        </g>

        <!-- 全部站点直接上图（不做聚合） -->
        <g
          v-for="(d, i) in dots"
          :key="d.st.code"
          :transform="`translate(${d.x.toFixed(1)} ${d.y.toFixed(1)})`"
          style="cursor:pointer"
          @mouseenter="showTip(d.st, $event)"
          @mouseleave="hideTip"
          @click.stop="openPop(d.st)"
        >
          <circle :r="(d.r + 6) * uK" fill="transparent" />
          <circle
            v-if="d.st.code === popCode"
            :r="(d.r * 2.6) * uK"
            fill="url(#wqGlow)"
            :style="{ animationDelay: ((i % 9) * 0.32).toFixed(2) + 's' }"
            class="st-glow"
            pointer-events="none"
          />

          <!-- 热力晕染：类别色扩散（开关） -->
          <circle
            v-if="heatmapOn"
            :r="(d.r * 2.8) * uK"
            :fill="heatFill(d.st)"
            opacity=".2"
            pointer-events="none"
          />

          <!-- 投影：让徽标“浮”在地图上 -->
          <ellipse
            :cx="0.55 * uK"
            :cy="(d.r * 0.62) * uK"
            :rx="(d.r * 0.92) * uK"
            :ry="(d.r * 0.34) * uK"
            fill="rgba(18,45,70,.20)"
            pointer-events="none"
          />

          <!-- 自动站（在线监测站）：圆形球 -->
          <circle
            v-if="d.st.type === '在线监测站'"
            :r="d.r * uK"
            :fill="sphereFill(d.st)"
            :stroke="online(d.st) ? '#fff' : '#94a0ad'"
            :stroke-width="(online(d.st) ? 1.5 : 1.4) * uK"
            :stroke-dasharray="online(d.st) ? '' : `${2 * uK} ${1.6 * uK}`"
          />
          <!-- 人工站（人工断面）：圆角方形 -->
          <rect
            v-else
            :x="(-d.r * 0.88) * uK"
            :y="(-d.r * 0.88) * uK"
            :width="(d.r * 1.76) * uK"
            :height="(d.r * 1.76) * uK"
            :rx="(d.r * 0.34) * uK"
            :fill="sphereFill(d.st)"
            :stroke="online(d.st) ? '#fff' : '#94a0ad'"
            :stroke-width="(online(d.st) ? 1.5 : 1.4) * uK"
            :stroke-dasharray="online(d.st) ? '' : `${2 * uK} ${1.6 * uK}`"
          />
          <!-- 左上高光 -->
          <ellipse
            :cx="(-d.r * 0.32) * uK"
            :cy="(-d.r * 0.4) * uK"
            :rx="(d.r * 0.46) * uK"
            :ry="(d.r * 0.28) * uK"
            fill="rgba(255,255,255,.5)"
            pointer-events="none"
          />
          <!-- 罗马数字类别；故障站不标类别，用 × 表示 -->
          <text
            v-if="online(d.st)"
            text-anchor="middle"
            :y="(d.r * 0.36) * uK"
            :font-size="(d.cls >= 6 ? d.r * 0.82 : d.r * 1.2) * uK"
            :fill="wqTextColor(d.cls)"
            font-weight="700"
            :style="{ letterSpacing: d.cls >= 6 ? '-.5px' : '0' }"
            pointer-events="none"
          >{{ romanOf(d.st) }}</text>
          <text
            v-else
            text-anchor="middle"
            :y="(d.r * 0.38) * uK"
            :font-size="(d.r * 1.25) * uK"
            fill="#7a8794"
            font-weight="700"
            pointer-events="none"
          >×</text>

          <circle
            v-if="d.st.code === popCode"
            :r="(d.r + 3.5) * uK"
            fill="none"
            stroke="#017de4"
            :stroke-width="1.4 * uK"
          />

          <g v-if="showLabels && d.label" pointer-events="none">
            <rect
              :x="(12 * uK).toFixed(2)"
              :y="(-6 * uK).toFixed(2)"
              :width="d.w.toFixed(2)"
              :height="(12 * uK).toFixed(2)"
              rx="2"
              fill="rgba(255,255,255,.92)"
              stroke="rgba(1,125,228,.24)"
              :stroke-width="0.7 * uK"
            />
            <text
              :x="(14.5 * uK).toFixed(2)"
              :y="(2.6 * uK).toFixed(2)"
              :font-size="8.4 * uK"
              fill="#17324a"
            >{{ d.st.nm }}</text>
          </g>
        </g>
      </svg>

      <!-- 工具按钮（2026-11-25 用户要求先隐藏：热力晕染 / 导出专题图，需要时把 MAP_TOOLS_ON 改回 true） -->
      <div v-if="MAP_TOOLS_ON" class="wq-tools" @click.stop>
        <button class="btn-ghost" type="button" :class="{ on: heatmapOn }" @click="heatmapOn = !heatmapOn">热力晕染</button>
        <button class="btn-exp" type="button" @click="openExport">导出专题图</button>
      </div>

      <!-- 图例：可折叠（点击标题展开/收起），颜色 + 罗马数字 = 水质类别 -->
      <div class="wq-legend" :class="{ open: legendOpen }" @click.stop="legendOpen = !legendOpen">
        <div class="wq-legend-hd">图例 <span class="ar">{{ legendOpen ? '▾' : '▸' }}</span></div>
        <div v-show="legendOpen" class="wq-legend-body">
          <div class="gl-grp">水质类别</div>
          <div v-for="(c, i) in WQ_CLASSES" :key="c.k" class="gl-row">
            <i class="s-sph" :style="{ ...sphStyle(c.color), color: wqTextColor(c.k) }">{{ ROMAN[i] }}</i>
            <span class="gl-nm">{{ c.n }}</span>
            <span class="gl-cnt" :style="{ color: clsNumColor(c.k) }">{{ clsCounts[c.k] || 0 }}</span>
          </div>
          <div class="gl-grp">站类</div>
          <div class="gl-row"><i class="s-auto"></i><span class="gl-nm">自动</span><span class="gl-cnt" style="color:#0f9d95">{{ clsTypeCounts.auto }}</span></div>
          <div class="gl-row"><i class="s-manual"></i><span class="gl-nm">人工</span><span class="gl-cnt" style="color:#017de4">{{ clsTypeCounts.manual }}</span></div>
          <div class="gl-row"><i class="s-fault">×</i><span class="gl-nm">故障</span><span class="gl-cnt" style="color:#909399">{{ clsTypeCounts.fault }}</span></div>
          <div class="gl-grp">河道</div>
          <div class="gl-row"><i class="s-river"></i><span class="gl-nm">按关联断面类别着色</span></div>
        </div>
      </div>

      <div class="map-north" title="正北"><i></i><span>N</span></div>
      <div v-if="scaleBar" class="map-scale"><span class="num">{{ scaleBar.label }}</span><i :style="{ width: scaleBar.w + 'px' }"></i></div>

      <!-- 悬停提示 -->
      <div v-if="tip.show" class="map-tip wq-tip" :style="{ left: tip.left + 'px', top: tip.top + 'px' }">
        <b>{{ tip.st.nm }}</b> <span style="opacity:.65">{{ tip.st.code }}</span><br />
        <span class="tt-tag">{{ tip.st.type }}</span>
        <span class="tt-tag">{{ tip.st.body }}</span><br />
        {{ tip.st.riv }} · {{ tip.st.dist }}<br />
        当前综合评价：<b :style="{ color: curClsColor(tip.st) }">{{ curClsName(tip.st) }}</b>
      </div>

      <!-- 点站弹窗：水质 / 水位 / 流量 / 雨量 / 河道沿线（与查询页共用组件） -->
      <StationPopup
        :model-value="pop.open"
        :station="popSt"
        absolute
        @update:model-value="pop.open = $event"
        @close="closePop"
      />

      <button
        class="side-tab"
        type="button"
        :title="panelOpen ? '收起断面明细' : '展开断面明细'"
        @click.stop="panelOpen = !panelOpen"
      >
        <span class="ico">{{ panelOpen ? '›' : '‹' }}</span>
        <span class="lb">{{ panelOpen ? '收起' : '明细' }}</span>
      </button>
    </div>

    <!-- ============ 右侧断面明细（筛选在此） ============ -->
    <aside v-show="panelOpen" class="gis-side">
      <div class="side-hd">
        <b>断面明细</b>
        <span class="hd-ops"><ExportButton @export="exportList" /></span>
      </div>

      <div class="side-overview">
        <div class="so-hd" @click="summaryOpen = !summaryOpen">
          <span class="so-ico">≈</span>
          <span class="so-t">综合情况</span>
          <span class="so-ar" :class="{ open: summaryOpen }"></span>
        </div>
        <div v-show="summaryOpen">
          <p class="sum-lead">
            全市
            <button type="button" class="sum-num" @click="openSummary('all')">{{ summary.total }}</button>个水质站，
            <button type="button" class="sum-num" @click="openSummary('auto')">{{ summary.auto }}</button>个自动站，
            <button type="button" class="sum-num" @click="openSummary('manual')">{{ summary.manual }}</button>个人工站，
            超Ⅲ类水质
            <button type="button" class="sum-num" @click="openSummary('over')">{{ summary.over }}</button>个，
            低于等于Ⅲ类
            <button type="button" class="sum-num" @click="openSummary('good')">{{ summary.good }}</button>个。
          </p>
        </div>
      </div>

      <div class="side-filters">
        <div class="filter-head">
          <span class="ft">筛选条件</span>
          <span class="fr" @click="resetFilters">重置</span>
          <span class="fr fold" @click="filterOpen = !filterOpen">{{ filterOpen ? '收起 ▴' : '展开 ▾' }}</span>
        </div>

        <div v-show="filterOpen">
          <!-- 场景：一级 -->
          <div class="f-row">
            <span class="f-lb">场景</span>
            <div class="f-opts">
              <span class="opt all" :class="{ on: !filters.scene }" @click="setScene('')">全部</span>
              <span
                v-for="sc in WQ_SCENES"
                :key="sc.k"
                class="opt"
                :class="{ on: filters.scene === sc.k }"
                @click="setScene(sc.k)"
              >{{ sc.n }}</span>
            </div>
          </div>
          <!-- 场景：二级（选中带子项的场景才出现） -->
          <div v-if="curSubs.length" class="f-row f-row--sub">
            <span class="f-lb">↳</span>
            <div class="f-opts">
              <span class="opt all" :class="{ on: !filters.sub }" @click="filters.sub = ''">全部</span>
              <span
                v-for="sb in curSubs"
                :key="sb.k"
                class="opt"
                :class="{ on: filters.sub === sb.k }"
                @click="filters.sub = sb.k"
              >{{ sb.n }}</span>
            </div>
          </div>

          <div v-for="f in FILTERS" :key="f.k" class="f-row">
            <span class="f-lb">{{ f.n }}</span>
            <div class="f-opts">
              <span class="opt all" :class="{ on: !filters[f.k] }" @click="filters[f.k] = ''">全部</span>
              <span
                v-for="o in f.opts"
                :key="o.v"
                class="opt"
                :class="{ on: filters[f.k] === o.v }"
                @click="filters[f.k] = o.v"
              >{{ o.n }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="side-table">
        <table class="dt">
          <thead>
            <tr>
              <th style="width:52px">序号</th>
              <th>站名</th>
              <th style="width:88px">综合评价</th>
              <th style="width:150px">影响指标</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(s, i) in filtered"
              :key="s.code"
              :class="{ sel: s.code === popCode }"
              @click="openPop(s)"
            >
              <td class="muted">{{ i + 1 }}</td>
              <td class="nm"><b>{{ s.nm }}</b></td>
              <td><span class="wq-badge sm" :class="'c' + curCls(s)">{{ curClsName(s) }}</span></td>
              <td class="impact" :title="impactOf(s)">{{ impactOf(s) }}</td>
            </tr>
            <tr v-if="!filtered.length">
              <td colspan="4" class="empty">无符合条件的站点</td>
            </tr>
          </tbody>
        </table>
      </div>
    </aside>

    <!-- 专题图导出 -->
    <el-dialog v-model="ex.open" title="导出专题图" width="860px" append-to-body>
      <div class="ex-wrap">
        <div class="ex-form">
          <label class="ex-f"><span>图名</span><input v-model="ex.title" type="text" /></label>
          <div class="ex-f"><span>图面要素</span>
            <div class="ex-checks">
              <label><input v-model="ex.showName" type="checkbox" />站名</label>
              <label><input v-model="ex.showLegend" type="checkbox" />图例</label>
              <label><input v-model="ex.showScale" type="checkbox" />比例尺</label>
            </div>
          </div>
          <div class="ex-info">按当前筛选结果出图，共 {{ filtered.length }} 个站点 · 矢量高分辨率</div>
          <div class="ex-btns">
            <button class="btn-exp" type="button" @click="exportPng">导出 PNG</button>
            <button class="btn-exp" type="button" @click="exportSvgFile">导出 SVG</button>
          </div>
        </div>
        <div class="ex-prev" v-html="previewSvg"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import { MW, MH, XS, YS, X0, Y0, proj, tileUrl, fallbackUrl, nextTileBase, WORLD, WORLD_HALF, cjLon, cjLat, cjX, cjY } from '@/utils/mapProj'
import { svgToPng, downloadBlob, downloadSvg } from '@/utils/exportImage'
import StationPopup from './components/StationPopup.vue'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import {
  WQ_STATIONS, WQ_PARAMS, WQ_CLASSES, WQ_CLASS_MAP, WQ_SCENES, DISTRICTS,
  sceneStations, valueOf, classify, wqTextColor, shade
} from '@/data/waterQuality'
import { RIVER_LINES } from '@/data/riverLines'

const EVAL = { y: 2026, m: 10 }

/* ================= 地图 ================= */
const mapRef = ref(null)
const mapWrap = ref(null)
const px = reactive({ w: 0, h: 0 })
const view = reactive({ x: 0, y: 0, w: MW, h: MH })
const vb = computed(() => `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`)
const dragging = ref(false)
const drag = { sx: 0, sy: 0, vx: 0, vy: 0, moved: false }
let fitted = false

function measure() {
  const el = mapRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  px.w = r.width; px.h = r.height
  if (!fitted && px.w && px.h) { fitted = true; fitView() } else if (fitted) setAspect()
}
const viewAR = () => (px.w && px.h ? px.w / px.h : MW / MH)
function fitView() {
  const ar = viewAR()
  let w = MW * 0.94; let h = w / ar
  if (h < MH * 0.94) { h = MH * 0.94; w = h * ar }
  view.w = w; view.h = h
  view.x = (MW - w) / 6; view.y = (MH - h) / 2
}
function setAspect() {
  const ar = viewAR()
  const cx = view.x + view.w / 2, cy = view.y + view.h / 2
  view.h = view.w / ar
  view.x = cx - view.w / 2; view.y = cy - view.h / 2
  clampView()
}
function fitScale() { return px.w && px.h ? Math.min(px.w / view.w, px.h / view.h) : 1 }
function clampAxis(v, size, box) { return size <= box ? Math.min(Math.max(0, v), box - size) : Math.min(Math.max(box - size, v), 0) }
function clampView() { view.x = clampAxis(view.x, view.w, MW); view.y = clampAxis(view.y, view.h, MH) }
function onWheel(e) {
  const el = mapRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const s = fitScale()
  const ox = (r.width - view.w * s) / 2, oy = (r.height - view.h * s) / 2
  const cx = view.x + (e.clientX - r.left - ox) / s, cy = view.y + (e.clientY - r.top - oy) / s
  const ar = viewAR()
  const wmax = Math.max(MW, MH * ar)
  const nw = Math.min(wmax, Math.max(MW * 0.045, view.w * (e.deltaY < 0 ? 0.82 : 1.22)))
  const f = nw / view.w
  view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f
  view.w = nw; view.h = nw / ar
  clampView()
}
function onDown(e) {
  if (e.button !== 0) return
  dragging.value = true
  drag.sx = e.clientX; drag.sy = e.clientY; drag.vx = view.x; drag.vy = view.y; drag.moved = false
}
function onMove(e) {
  if (!dragging.value) return
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy
  if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return
  drag.moved = true
  const s = fitScale()
  view.x = drag.vx - dx / s; view.y = drag.vy - dy / s
  clampView()
}
let suppressClick = false
function onUp() {
  dragging.value = false
  if (drag.moved) { suppressClick = true; setTimeout(() => { suppressClick = false }, 0) }
}
function resetView() { fitView() }

const scaleBar = computed(() => {
  if (!px.w || !view.w) return null
  const mPerPx = ((XS / MW) * view.w) / px.w
  const target = 90, raw = mPerPx * target
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const steps = [1, 2, 5, 10]
  let m = pow
  for (const s of steps) if (s * pow <= raw) m = s * pow
  return { label: m >= 1000 ? `${(m / 1000).toFixed(m % 1000 ? 1 : 0)} km` : `${m} m`, w: m / mPerPx }
})

/* 底图瓦片 */
const tileErr = ref(0), tileOk = ref(false)
const useFallback = computed(() => !tileOk.value && tileErr.value >= 3)
/** 瓦片连续失败：先尝试切换到下一个瓦片源（同源反代 → 直连），全部失败才退到备用底图 */
function onTileError() {
  if (tileOk.value) return
  tileErr.value += 1
  if (tileErr.value >= 3 && nextTileBase()) tileErr.value = 0
}
function onTileLoad() { tileOk.value = true }
const tileZ = computed(() => {
  const v = Math.log2(((fitScale() * MW) / XS) * (WORLD / 256))
  return Math.max(3, Math.min(17, Math.ceil(v)))
})
function viewBoxCJ() {
  return {
    gx0: X0 + (view.x / MW) * XS, gx1: X0 + ((view.x + view.w) / MW) * XS,
    gy1: Y0 - (view.y / MH) * YS, gy0: Y0 - ((view.y + view.h) / MH) * YS
  }
}
const tiles = computed(() => {
  const z = tileZ.value, n = 2 ** z
  const out = []
  const { gx0, gx1, gy0, gy1 } = viewBoxCJ()
  if (useFallback.value) {
    const toLon = (c) => (c / n) * 360 - 180
    const toLat = (r) => { const m = 0.5 - r / n; return (Math.atan(Math.sinh(m * 2 * Math.PI)) * 180) / Math.PI }
    const mX = (lon) => (lon + 180) / 360
    const mY = (lat) => { const s = Math.sin((lat * Math.PI) / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }
    const lonW = cjLon(gx0, (gy0 + gy1) / 2), lonE = cjLon(gx1, (gy0 + gy1) / 2)
    const latN = cjLat((gx0 + gx1) / 2, gy1), latS = cjLat((gx0 + gx1) / 2, gy0)
    const tx0 = Math.floor(mX(lonW) * n), tx1 = Math.floor(mX(lonE) * n)
    const ty0 = Math.floor(mY(latN) * n), ty1 = Math.floor(mY(latS) * n)
    for (let ty = Math.max(0, ty0); ty <= Math.min(n - 1, ty1); ty++) {
      for (let tx = Math.max(0, tx0); tx <= Math.min(n - 1, tx1); tx++) {
        const lonL = toLon(tx), lonR = toLon(tx + 1), latT = toLat(ty), latB = toLat(ty + 1)
        const mLon = (lonL + lonR) / 2, mLat = (latT + latB) / 2
        const xL = cjX(lonL, mLat), xR = cjX(lonR, mLat), yT = cjY(mLon, latT), yB = cjY(mLon, latB)
        out.push({ k: `f${z}/${tx}/${ty}`, url: fallbackUrl(z, tx, ty), x: ((xL - X0) / XS) * MW, y: ((Y0 - yT) / YS) * MH, w: ((xR - xL) / XS) * MW + 0.4, h: ((yT - yB) / YS) * MH + 0.4 })
      }
    }
    return out
  }
  const t = WORLD / n
  const c0 = Math.floor((gx0 + WORLD_HALF) / t), c1 = Math.floor((gx1 + WORLD_HALF) / t)
  const r0 = Math.floor((WORLD_HALF - gy1) / t), r1 = Math.floor((WORLD_HALF - gy0) / t)
  const bw = (t / XS) * MW, bh = (t / YS) * MH
  for (let cr = Math.max(0, r0); cr <= Math.min(n - 1, r1); cr++) {
    for (let cc = Math.max(0, c0); cc <= Math.min(n - 1, c1); cc++) {
      out.push({ k: `${z}/${cr}/${cc}`, url: tileUrl(z, cr, cc), x: (((cc * t - WORLD_HALF) - X0) / XS) * MW, y: ((Y0 - (WORLD_HALF - cr * t)) / YS) * MH, w: bw + 0.4, h: bh + 0.4 })
    }
  }
  return out
})

/* ================= 筛选（右侧明细表内） ================= */
/** 地图右上工具（热力晕染 / 导出专题图）开关，暂时隐藏 */
const MAP_TOOLS_ON = false
const panelOpen = ref(true)
const heatmapOn = ref(false)
/** 图例默认展开，可点击收起 */
const legendOpen = ref(true)

const filters = reactive({ scene: '', sub: '', cls: '', dist: '' })
/** 水质类别过滤（综合情况下钻）：'' / 'over'(超Ⅲ) / 'good'(≤Ⅲ) */
const qualityFilter = ref('')

/** 站类：自动在前、人工在后 */
const STATION_CLASSES = [
  { v: 'auto', n: '自动', type: '在线监测站' },
  { v: 'manual', n: '人工', type: '人工断面' }
]

const FILTERS = [
  { k: 'cls', n: '站类', opts: STATION_CLASSES.map((c) => ({ v: c.v, n: c.n })) },
  { k: 'dist', n: '行政区', opts: DISTRICTS.map((d) => ({ v: d, n: d })) }
]

/** 当前场景下的子场景 */
const curSubs = computed(() => {
  const sc = WQ_SCENES.find((s) => s.k === filters.scene)
  return sc ? sc.subs : []
})

function setScene(k) {
  if (filters.scene === k) return
  filters.scene = k
  filters.sub = ''
}

function resetFilters() {
  filters.scene = ''
  filters.sub = ''
  filters.cls = ''
  filters.dist = ''
  qualityFilter.value = ''
}

const filtered = computed(() => {
  const clsType = (STATION_CLASSES.find((c) => c.v === filters.cls) || {}).type
  return sceneStations(filters.scene, filters.sub).filter((s) => {
    if (clsType && s.type !== clsType) return false
    if (filters.dist && s.dist !== filters.dist) return false
    if (qualityFilter.value === 'over' && curCls(s) <= 3) return false
    if (qualityFilter.value === 'good' && curCls(s) > 3) return false
    return true
  })
})

/* ================= 综合情况（水情综述式） ================= */
const summaryOpen = ref(true)
/** 筛选条件默认收起（与站网一张图一致） */
const filterOpen = ref(false)
const summary = computed(() => {
  const all = WQ_STATIONS
  const auto = all.filter((s) => s.type === '在线监测站')
  const manual = all.filter((s) => s.type !== '在线监测站')
  const over = all.filter((s) => curCls(s) > 3)
  const good = all.filter((s) => curCls(s) <= 3)
  return {
    total: all.length,
    auto: auto.length,
    manual: manual.length,
    over: over.length,
    good: good.length
  }
})

/** 综合情况数字下钻：点击后筛选右侧明细表 */
function openSummary(k) {
  if (k === 'auto') { filters.cls = 'auto'; qualityFilter.value = '' }
  else if (k === 'manual') { filters.cls = 'manual'; qualityFilter.value = '' }
  else if (k === 'over') { qualityFilter.value = 'over' }
  else if (k === 'good') { qualityFilter.value = 'good' }
  else { resetFilters(); qualityFilter.value = '' }
}

const XY = new Map(WQ_STATIONS.map((s) => [s.code, proj(s.lon, s.lat)]))
const uK = computed(() => (px.w ? view.w / px.w : 1))

function curCls(st) {
  return Math.max(...WQ_PARAMS.map((p) => classify(p.k, valueOf(st, p.k, EVAL.y, EVAL.m), st.body)))
}
function curClsName(st) { return WQ_CLASS_MAP[curCls(st)].n }
function curClsColor(st) { return WQ_CLASS_MAP[curCls(st)].color }
function heatFill(st) { return WQ_CLASS_MAP[curCls(st)].color }
const online = (st) => st.status === '在线'

/**
 * 河道着色：
 * 1) 优先使用 public/data/SHSWZZModeRiver2000.json —— 上海主干河道分断面多边形（城建坐标），
 *    每个要素 properties.名称（如「淀浦河[上段]」）+ properties.secName（断面名）、起始断面序；
 *    按该河最近的水质断面类别色填充。
 * 2) 该文件里没有的河道，回退到 riverLines.js 的示意线（GeoJSON 线 / 手描折线）。
 */
const RIV_NAMES = new Set(WQ_STATIONS.map((s) => s.riv))
const riverGeo2000 = ref(null) // SHSWZZModeRiver2000.json features
const riverGeo = ref(null) // riverbuffer.json features（示意线来源，缺省不加载）

/** 去掉名称里的「[上段]」「[下段]」等后缀 */
function normRiv(n) {
  return String(n || '').replace(/\[[^\]]*\]/g, '').trim()
}

/** 城建坐标(米) → 视口坐标 */
function cityToSvg(x, y) {
  return [((x - X0) / XS) * MW, ((Y0 - y) / YS) * MH]
}

/** 已知有真实矢量数据的河道名（用于判断示意线兜底） */
const riverCoveredRivs = computed(() => {
  const s = new Set()
  ;(riverGeo2000.value || []).forEach((f) => {
    const nm = normRiv(f.properties && (f.properties['名称'] || f.properties.name))
    if (nm && RIV_NAMES.has(nm)) s.add(nm)
  })
  return s
})

/** 真实河道段多边形：每段按最近的水质断面类别色着色 */
const riverPolys = computed(() => {
  const list = riverGeo2000.value || []
  const out = []
  list.forEach((f, idx) => {
    const nm = normRiv(f.properties && (f.properties['名称'] || f.properties.name))
    if (!nm || !RIV_NAMES.has(nm)) return
    const g = f.geometry
    if (!g) return
    const sts = WQ_STATIONS.filter((s) => s.riv === nm)
    if (!sts.length) return

    const rings = []
    if (g.type === 'Polygon') rings.push(g.coordinates[0])
    else if (g.type === 'MultiPolygon') g.coordinates.forEach((p) => rings.push(p[0]))
    else if (g.type === 'LineString') rings.push(g.coordinates)
    else if (g.type === 'MultiLineString') g.coordinates.forEach((r) => rings.push(r))

    let d = ''
    let sx = 0
    let sy = 0
    let cnt = 0
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    rings.forEach((ring) => {
      ring.forEach(([x, y], i) => {
        const p = cityToSvg(x, y)
        d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)
        sx += p[0]
        sy += p[1]
        cnt += 1
        if (p[0] < minX) minX = p[0]
        if (p[0] > maxX) maxX = p[0]
        if (p[1] < minY) minY = p[1]
        if (p[1] > maxY) maxY = p[1]
      })
      d += 'Z'
    })
    if (!cnt) return
    const mx = sx / cnt
    const my = sy / cnt
    let best = sts[0]
    let bd = Infinity
    sts.forEach((s) => {
      const p = XY.get(s.code)
      const dd = (p[0] - mx) ** 2 + (p[1] - my) ** 2
      if (dd < bd) { bd = dd; best = s }
    })
    out.push({
      key: `${idx}-${nm}`,
      d,
      color: curClsColor(best),
      // 位置极端时跳过（如线要素在地图外）
      bbox: [minX, minY, maxX, maxY]
    })
  })
  return out
})

/** 兜底：真实矢量里没有的河道，用 riverbuffer.json 线 / riverLines.js 示意线着色 */
const riverSegs = computed(() => {
  const covered = riverCoveredRivs.value
  const groups = new Map()
  const addSeg = (color, a, b) => {
    let arr = groups.get(color)
    if (!arr) { arr = []; groups.set(color, arr) }
    arr.push(`M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`)
  }
  const colorAt = (sts, mx, my) => {
    let best = sts[0]
    let bd = Infinity
    sts.forEach((s) => {
      const p = XY.get(s.code)
      const d = (p[0] - mx) ** 2 + (p[1] - my) ** 2
      if (d < bd) { bd = d; best = s }
    })
    return curClsColor(best)
  }
  const drawLine = (riv, ring) => {
    const sts = WQ_STATIONS.filter((s) => s.riv === riv)
    if (!sts.length) return
    const xy = ring.map(([lon, lat]) => proj(lon, lat))
    for (let i = 0; i < xy.length - 1; i++) {
      const a = xy[i]
      const b = xy[i + 1]
      addSeg(colorAt(sts, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), a, b)
    }
  }
  ;(riverGeo.value || []).forEach((f) => {
    const nm = f.properties && f.properties.name
    if (!nm || !RIV_NAMES.has(nm) || covered.has(nm) || !f.geometry) return
    const g = f.geometry
    if (g.type === 'LineString') drawLine(nm, g.coordinates)
    else if (g.type === 'MultiLineString') g.coordinates.forEach((ring) => drawLine(nm, ring))
  })
  Object.entries(RIVER_LINES).forEach(([riv, pts]) => {
    if (!covered.has(riv)) drawLine(riv, pts)
  })
  return [...groups.entries()].map(([color, d]) => ({ color, d: d.join('') }))
})
function impactOf(st) {
  const cls = curCls(st)
  if (cls <= 3) return '—'
  return WQ_PARAMS
    .filter((p) => classify(p.k, valueOf(st, p.k, EVAL.y, EVAL.m), st.body) === cls)
    .map((p) => p.n)
    .join('、')
}

/* ---- 立体球形徽标 ---- */
const ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', '劣Ⅴ']

const SPH = WQ_CLASSES.map((c) => ({
  k: c.k, color: c.color, light: shade(c.color, 0.52), dark: shade(c.color, -0.3)
}))

/** 球体填充：在线站按类别取渐变，离线站灰色球 */
const sphereFill = (st) => (online(st) ? `url(#wqSph${curCls(st)})` : 'url(#wqSphOff)')
const romanOf = (st) => ROMAN[curCls(st) - 1]

/** 图例里各类别的站点数（当前筛选范围） */
const clsCounts = computed(() => {
  const m = {}
  filtered.value.forEach((s) => { const k = curCls(s); m[k] = (m[k] || 0) + 1 })
  return m
})
/** 图例里站类（自动/人工/故障）站点数 */
const clsTypeCounts = computed(() => ({
  auto: filtered.value.filter((s) => s.type === '在线监测站').length,
  manual: filtered.value.filter((s) => s.type === '人工断面').length,
  fault: filtered.value.filter((s) => !online(s)).length
}))
/** 类别数字颜色：类别色加深（浅色类别白底上可读） */
const clsNumColor = (k) => shade(WQ_CLASS_MAP[k].color, -0.35)
/** 图例小球的 CSS 渐变 */
const sphStyle = (color) => ({
  background: `radial-gradient(circle at 34% 28%, ${shade(color, 0.55)}, ${color} 55%, ${shade(color, -0.3)})`
})

const showLabels = computed(() => view.w <= MW * 0.20)
const dots = computed(() => {
  const list = filtered.value
  const labelSet = new Set()
  if (showLabels.value) list.slice(0, 60).forEach((s) => labelSet.add(s.code))
  return list.map((s) => {
    const [x, y] = XY.get(s.code)
    return {
      st: s, x, y,
      r: 9,
      cls: curCls(s),
      label: labelSet.has(s.code),
      w: (s.nm.length * 8.4 + 4) * uK.value
    }
  }).filter((d) => {
    const m = 40 * uK.value
    return d.x > view.x - m && d.x < view.x + view.w + m && d.y > view.y - m && d.y < view.y + view.h + m
  })
})

/** 导出当前筛选的断面明细 */
function exportList() {
  const head = ['序号', '站名', '综合评价', '影响指标']
  const lines = filtered.value.map((s, i) => [i + 1, s.nm, curClsName(s), impactOf(s)])
  downloadCsv('水质断面明细.csv', head, lines)
}

/* ================= 交互 ================= */
const tip = reactive({ show: false, left: 0, top: 0, st: null })
function showTip(st, e) {
  const box = mapWrap.value ? mapWrap.value.getBoundingClientRect() : { left: 0, top: 0 }
  tip.st = st; tip.show = true; tip.left = e.clientX - box.left + 14; tip.top = e.clientY - box.top + 14
}
function hideTip() { tip.show = false }

const pop = reactive({ open: false })
const popCode = ref('')
const popSt = computed(() => WQ_STATIONS.find((s) => s.code === popCode.value) || null)

function openPop(st) {
  if (suppressClick) return
  popCode.value = st.code; pop.open = true; hideTip()
}
function closePop() { pop.open = false; popCode.value = '' }

/* ================= 专题图导出 ================= */
const ex = reactive({ open: false, title: '上海市地表水水质类别分布图', showName: true, showLegend: true, showScale: true })
function openExport() { ex.open = true }

const EX_W = 1120, EX_H = 792, EX_PAD = 38, EX_HEAD = 76, EX_FOOT = 46
function xml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') }

function buildSvg() {
  const cw = EX_W - EX_PAD * 2, ch = EX_H - EX_HEAD - EX_FOOT
  const s = Math.min(cw / MW, ch / MH)
  const tx = EX_PAD + (cw - MW * s) / 2, ty = EX_HEAD + (ch - MH * s) / 2
  const X = (x) => tx + x * s, Y = (y) => ty + y * s
  const FONT = 'Microsoft YaHei, Source Han Sans SC, sans-serif'
  const list = filtered.value

  let g = ''
  for (const st of list) {
    const [x, y] = XY.get(st.code)
    const cx = X(x), cy = Y(y)
    const on = online(st)
    const cls = curCls(st)
    const fill = on ? `url(#wqSph${cls})` : 'url(#wqSphOff)'
    const r = 4.6
    const dash = on ? '' : ' stroke-dasharray=".9 .7"'
    const stroke = on ? '#ffffff' : '#94a0ad'
    const glyph = on ? ROMAN[cls - 1] : '×'
    const glyphFill = on ? wqTextColor(cls) : '#6b7783'
    const glyphSize = (cls >= 6 ? r * 0.82 : r * 1.2).toFixed(1)
    g += `<ellipse cx="${(cx + 0.3).toFixed(1)}" cy="${(cy + r * 0.72).toFixed(1)}" rx="${(r * 0.92).toFixed(1)}" ry="${(r * 0.34).toFixed(1)}" fill="rgba(18,45,70,.18)"/>`
    if (st.type === '在线监测站') {
      g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width=".7"${dash}/>`
      g += `<text x="${cx.toFixed(1)}" y="${(cy + r * 0.34).toFixed(1)}" text-anchor="middle" font-size="${glyphSize}" font-weight="700" fill="${glyphFill}" font-family="${FONT}">${glyph}</text>`
    } else {
      const hw = r * 0.88, size = r * 1.76
      g += `<rect x="${(cx - hw).toFixed(1)}" y="${(cy - hw).toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="${(r * 0.34).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width=".7"${dash}/>`
      g += `<text x="${cx.toFixed(1)}" y="${(cy + r * 0.36).toFixed(1)}" text-anchor="middle" font-size="${glyphSize}" font-weight="700" fill="${glyphFill}" font-family="${FONT}">${glyph}</text>`
    }
    if (ex.showName) g += `<text x="${(cx + r + 2).toFixed(1)}" y="${(cy + 2.6).toFixed(1)}" font-size="7" fill="#17324a" font-family="${FONT}">${xml(st.nm)}</text>`
  }

  let lg = ''
  if (ex.showLegend) {
    const rows = [
      ...WQ_CLASSES.map((c) => ({ kind: 'sph', n: c.n, color: c.color, roman: ROMAN[c.k - 1] })),
      { kind: 'auto', n: '自动', color: '#8fa0b3' },
      { kind: 'manual', n: '人工', color: '#8fa0b3' },
      { kind: 'off', n: '故障', color: '#a8b1bc' }
    ]
    const lx = EX_PAD + 12, ly = EX_H - EX_FOOT - 12 - 24 - rows.length * 17
    lg += `<rect x="${lx}" y="${ly}" width="132" height="${rows.length * 17 + 34}" rx="3" fill="rgba(255,255,255,.94)" stroke="#c9d8e6"/>`
    lg += `<text x="${lx + 9}" y="${ly + 17}" font-size="11" font-weight="700" fill="#017de4" font-family="${FONT}">图例</text>`
    rows.forEach((r0, i) => {
      const yy = ly + 32 + i * 17
      const cxL = lx + 15, cyL = yy - 3.4
      if (r0.kind === 'manual') {
        lg += `<rect x="${(cxL - 4).toFixed(1)}" y="${(cyL - 4).toFixed(1)}" width="8" height="8" rx="1.6" fill="#c6d0db" stroke="#9aa7b6" stroke-width=".6"/>`
      } else if (r0.kind === 'off') {
        lg += `<circle cx="${cxL}" cy="${cyL}" r="4.2" fill="url(#wqSphOff)" stroke="#94a0ad" stroke-width=".6" stroke-dasharray=".9 .7"/><text x="${cxL}" y="${cyL + 1.6}" text-anchor="middle" font-size="4.6" font-weight="700" fill="#6b7783" font-family="${FONT}">×</text>`
      } else if (r0.kind === 'auto') {
        lg += `<circle cx="${cxL}" cy="${cyL}" r="4.2" fill="#c6d0db" stroke="#9aa7b6" stroke-width=".6"/>`
      } else {
        lg += `<circle cx="${cxL}" cy="${cyL}" r="4.2" fill="url(#wqSph${WQ_CLASSES.find((c) => c.color === r0.color)?.k || 1})"/>`
        if (r0.roman) lg += `<text x="${cxL}" y="${cyL + 1.6}" text-anchor="middle" font-size="3.8" font-weight="700" fill="#fff" font-family="${FONT}">${r0.roman}</text>`
      }
      lg += `<text x="${lx + 26}" y="${yy}" font-size="10" fill="#35506a" font-family="${FONT}">${r0.n}</text>`
    })
  }

  let sb = ''
  if (ex.showScale) {
    const mPerPx = XS / MW / s
    const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
    const targetM = mPerPx * 110
    let m = nice[0]
    for (const nn of nice) if (nn <= targetM) m = nn
    const pxLen = m / mPerPx
    const x2 = EX_W - EX_PAD - pxLen, y2 = EX_H - EX_FOOT - 18
    sb += `<line x1="${x2}" y1="${y2}" x2="${EX_W - EX_PAD}" y2="${y2}" stroke="#35506a" stroke-width="1.4"/>`
    sb += `<line x1="${x2}" y1="${y2 - 4}" x2="${x2}" y2="${y2 + 4}" stroke="#35506a"/>`
    sb += `<line x1="${EX_W - EX_PAD}" y1="${y2 - 4}" x2="${EX_W - EX_PAD}" y2="${y2 + 4}" stroke="#35506a"/>`
    sb += `<text x="${(x2 + pxLen / 2).toFixed(1)}" y="${y2 - 8}" text-anchor="middle" font-size="10" fill="#35506a" font-family="${FONT}">${m >= 1000 ? (m / 1000) + ' km' : m + ' m'}</text>`
  }

  const d = new Date()
  const dateText = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
  const sub = `上海市水文总站 · 共 ${list.length} 站`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${EX_W}" height="${EX_H}" viewBox="0 0 ${EX_W} ${EX_H}">
  <defs>
    ${WQ_CLASSES.map((c) => `<radialGradient id="wqSph${c.k}" cx="34%" cy="28%" r="78%"><stop offset="0%" stop-color="${shade(c.color, 0.52)}"/><stop offset="52%" stop-color="${c.color}"/><stop offset="100%" stop-color="${shade(c.color, -0.3)}"/></radialGradient>`).join('')}
    <radialGradient id="wqSphOff" cx="34%" cy="28%" r="78%"><stop offset="0%" stop-color="#ffffff"/><stop offset="52%" stop-color="#d7dce3"/><stop offset="100%" stop-color="#a8b1bc"/></radialGradient>
  </defs>
  <rect width="${EX_W}" height="${EX_H}" fill="#fff"/>
  ${g}
  <text x="${EX_W / 2}" y="40" text-anchor="middle" font-size="21" font-weight="700" fill="#17324a" font-family="${FONT}">${xml(ex.title)}</text>
  <text x="${EX_W / 2}" y="60" text-anchor="middle" font-size="11" fill="#7a8fa5" font-family="${FONT}">${xml(sub)}</text>
  ${lg}
  ${sb}
  <text x="${EX_W - EX_PAD}" y="${EX_H - 12}" text-anchor="end" font-size="10" fill="#8a9aab" font-family="${FONT}">制图日期：${dateText}</text>
</svg>`
}
const previewSvg = computed(() => buildSvg())

async function exportPng() {
  try {
    const blob = await svgToPng(previewSvg.value, EX_W, EX_H, 2.4)
    downloadBlob(blob, `${ex.title}_${new Date().toISOString().slice(0, 10)}.png`)
  } catch (e) { ElMessage.error('导出失败：' + e.message) }
}
function exportSvgFile() { downloadSvg(previewSvg.value, `${ex.title}_${new Date().toISOString().slice(0, 10)}.svg`) }

/* ================= 生命周期 ================= */
let ro = null
function onKey(e) {
  if (e.key === 'Escape') { if (ex.open) ex.open = false; else if (pop.open) closePop() }
}
onMounted(() => {
  measure()
  ro = new ResizeObserver(() => measure())
  if (mapWrap.value) ro.observe(mapWrap.value)
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  window.addEventListener('keydown', onKey)
  // 真实河道矢量：SHSWZZModeRiver2000.json（主干河道分断面多边形，城建坐标）
  fetch(import.meta.env.BASE_URL + 'data/SHSWZZModeRiver2000.json')
    .then((r) => r.json())
    .then((g) => { riverGeo2000.value = (g && g.features) || [] })
    .catch(() => { riverGeo2000.value = [] })
  // 辅助：riverbuffer.json 真实河道线（仅用于 SHSWZZModeRiver2000.json 未覆盖的河道兜底）
  fetch(import.meta.env.BASE_URL + 'data/riverbuffer.json')
    .then((r) => r.json())
    .then((g) => { riverGeo.value = (g && g.features) || [] })
    .catch(() => { riverGeo.value = [] })
})
onBeforeUnmount(() => {
  if (ro) ro.disconnect()
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
  window.removeEventListener('keydown', onKey)
})
</script>

<style scoped>
.wqgis { position: relative; height: 100%; padding: 10px; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr); }
.mapwrap { position: relative; background: #e9eef4; border: 1px solid var(--bnd); border-radius: 4px; overflow: hidden; min-height: 0; }
.mapwrap svg { width: 100%; height: 100%; display: block; }
.mapwrap image { filter: saturate(1.15) contrast(1.02) brightness(1.02); }
.st-glow { animation: wqGlow 3.2s ease-in-out infinite; }
@keyframes wqGlow { 0%, 100% { opacity: .25; } 50% { opacity: .8; } }

.wq-tools { position: absolute; right: 52px; top: 12px; z-index: 8; display: flex; align-items: center; gap: 8px; }
.btn-ghost { height: 30px; padding: 0 12px; border: 1px solid #017de4; border-radius: 3px; background: rgba(255,255,255,.96); color: #017de4; font-size: 13px; cursor: pointer; }
.btn-ghost:hover { background: #f2f8ff; }
.btn-ghost.on { background: #017de4; color: #fff; }
.wq-tools .btn-exp { background: rgba(255,255,255,.96); }
.wqgis.side-open .wq-tools { right: 540px; }

.wq-legend {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 7;
  background: rgba(255, 255, 255, .95);
  border: 1px solid rgba(1, 125, 228, .22);
  border-radius: 4px;
  padding: 6px 11px 8px;
  font-size: 12px;
  color: #35506a;
  line-height: 1.7;
  min-width: 132px;
  box-shadow: 0 2px 10px rgba(23, 50, 74, .1);
  cursor: pointer;
  user-select: none;
}
.wq-legend-hd {
  font-weight: 700;
  color: #017de4;
  font-size: 12.5px;
  display: flex;
  align-items: center;
  gap: 5px;
}
.wq-legend-hd .ar { font-size: 20px; font-weight: 400; color: #8296a8; }
.wq-legend-body { margin-top: 3px; }
.wq-legend .gl-grp { font-size: 11px; color: #93a4b5; margin: 5px 0 1px; }
.wq-legend .gl-row { display: flex; align-items: center; gap: 7px; line-height: 1.9; }
.wq-legend .gl-nm { white-space: nowrap; }
.wq-legend .gl-cnt {
  margin-left: auto;
  min-width: 20px;
  text-align: right;
  font-size: 11px;
  color: #8a9aab;
  font-variant-numeric: tabular-nums;
}
.wq-legend i { flex: none; display: inline-flex; align-items: center; justify-content: center; }
/* 立体球形徽标 */
.wq-legend .s-sph {
  width: 17px;
  height: 17px;
  border-radius: 50%;
  color: #fff;
  font-size: 9px;
  font-style: normal;
  font-weight: 700;
  line-height: 1;
  box-shadow: 0 1px 2px rgba(18, 45, 70, .32), inset 0 -1px 1px rgba(0, 0, 0, .12);
  text-shadow: 0 1px 1px rgba(0, 0, 0, .18);
}
/* 站类图标：统一 15px，圆 = 自动、三角 = 人工、灰圆× = 故障 */
.wq-legend .s-auto,
.wq-legend .s-manual,
.wq-legend .s-fault {
  width: 15px;
  height: 15px;
  flex: none;
  font-style: normal;
}
.wq-legend .s-auto {
  border-radius: 50%;
  background: radial-gradient(circle at 32% 28%, #fff, #c6d0db 55%, #9aa7b6);
  box-shadow: 0 1px 2px rgba(18, 45, 70, .3);
}
.wq-legend .s-manual {
  background: radial-gradient(circle at 32% 26%, #fff, #c6d0db 55%, #9aa7b6);
  border-radius: 4px;
  box-shadow: 0 1px 2px rgba(18, 45, 70, .3);
}
.wq-legend .s-fault {
  border-radius: 50%;
  background: radial-gradient(circle at 32% 28%, #fff, #d7dce3 52%, #a8b1bc);
  border: 1px dashed #94a0ad;
  box-sizing: border-box;
  color: #6b7783;
  font-size: 10px;
}
.wq-legend .s-river {
  width: 18px;
  height: 5px;
  border-radius: 3px;
  background: linear-gradient(90deg, #2E9BE8, #3ED06B, #F4D03F, #FB7D45, #E8402F);
}
.map-north, .map-scale { z-index: 7; }
.map-scale { right: 12px; bottom: 12px; }
.wqgis.side-open .map-scale { right: 550px; }
.wqgis.side-open .map-north { right: 542px; }

.wq-tip { max-width: 250px; line-height: 1.8; }
.wq-tip .tt-tag { display: inline-block; background: #eef6fe; color: #017de4; border-radius: 2px; padding: 0 4px; font-size: 11px; margin-right: 3px; }

/* 弹窗 */
.pop-mask { position: absolute; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(13,35,58,.26); }
/* 弹窗宽高固定，切换页签 / 曲线表格都不变形 */
.pop {
  width: 960px;
  height: 540px;
  max-width: 96%;
  max-height: 94%;
  background: #fff;
  border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13,35,58,.28);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.pop-hd { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 13px 18px 9px; }
.pop-title b { font-size: 17px; color: #17324a; }
.pop-title span { margin-left: 8px; font-size: 12px; color: #8296a8; }
.pop-tags { display: flex; align-items: center; gap: 6px; }
.pop-tags .cls, .pop-tags .dot { font-size: 11px; padding: 1px 6px; border-radius: 2px; }
.pop-tags .dot::before { content: '●'; margin-right: 3px; font-size: 8px; vertical-align: 1px; }
.c-online { background: #eaf6f5; color: #119a8f; }
.c-manual { background: #e8f3fd; color: #017de4; }
.dot.ok { color: #26a869; background: #eef8f2; }
.dot.off { color: #909399; background: #f4f5f7; }
.pop-x { border: none; background: none; font-size: 20px; line-height: 1; color: #8a9aab; cursor: pointer; padding: 0 2px; margin-left: 4px; }
.pop-x:hover { color: #017de4; }
.pop-tabs { display: flex; gap: 2px; padding: 0 18px; border-bottom: 1px solid #eef2f6; flex: none; }
.pop-tabs span { padding: 8px 14px 7px; font-size: 13px; color: #5b6b7b; cursor: pointer; border-bottom: 2px solid transparent; white-space: nowrap; }
.pop-tabs span:hover { color: #017de4; }
.pop-tabs span.on { color: #017de4; border-bottom-color: #017de4; font-weight: 700; }
.pop-body { flex: 1; min-height: 0; overflow: hidden; padding: 0; }
.pop-comp { height: 100%; padding: 12px 18px 16px; box-sizing: border-box; display: flex; flex-direction: column; }

/* 表格视图：与曲线同高，内部滚动 */
.pop-tb {
  height: 330px;
  flex: none;
  overflow: auto;
  border: 1px solid #eef2f6;
  border-radius: 4px;
  background: #fff;
}
.pop-tb .gs-tb { font-size: 12.5px; }
.pop-tb .gs-tb th { position: sticky; top: 0; z-index: 1; background: #fafcfe; }
.pop-tb .nm { font-weight: 700; color: #17324a; }
.pop-tb .empty { padding: 26px 0; color: #93a4b5; }

.gs-sec { font-size: 12.5px; font-weight: 700; color: #245c85; margin: 12px 0 6px; padding-left: 7px; border-left: 3px solid #017de4; }
.gs-sec:first-child { margin-top: 0; }
.gs-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.gs-tb th, .gs-tb td { border: 1px solid #edf1f6; padding: 5px 7px; }
.gs-tb th { background: #fafcfe; color: #7a8fa5; font-weight: 400; }
.gs-tb.center th, .gs-tb.center td { text-align: center; white-space: nowrap; }

/* 河道沿线 */
.wq-river-cond { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 14px; margin-bottom: 6px; }
.wr-f { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: #5b6b7b; }
.wr-f select, .wr-f input[type="date"] {
  height: 28px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  font-size: 12.5px;
  color: #35506a;
  background: #fff;
  padding: 0 6px;
  outline: none;
}
.wr-f select { min-width: 132px; }
.wr-f select:focus, .wr-f input[type="date"]:focus { border-color: #017de4; }
.wq-river-cond { min-height: 34px; }
.wq-proc-head { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; min-height: 34px; }
.wq-proc-head .wq-proc-sel { margin-bottom: 0; }
.wq-proc-head--right { justify-content: flex-end; }
.wq-proc-sel { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
.chip { font-size: 11.5px; line-height: 22px; padding: 0 10px; border: 1px solid #d6dfe9; border-radius: 11px; color: #5b6b7b; cursor: pointer; background: #fff; }
.chip:hover { border-color: #017de4; color: #017de4; }
.chip.on { background: #017de4; border-color: #017de4; color: #fff; }
.wq-note { margin-top: 8px; font-size: 11.5px; color: #93a4b5; }

.wq-badge { display: inline-block; min-width: 40px; text-align: center; font-size: 12px; line-height: 20px; padding: 0 8px; border-radius: 10px; color: #fff; }
.wq-badge.sm { min-width: 32px; font-size: 11px; line-height: 18px; padding: 0 6px; }
.wq-badge.c1 { background: #8AE6D2; color: #0F6E5C; }
.wq-badge.c2 { background: #3ED06B; }
.wq-badge.c3 { background: #2E9BE8; }
.wq-badge.c4 { background: #F4D03F; color: #6B5200; }
.wq-badge.c5 { background: #FB7D45; }
.wq-badge.c6 { background: #E8402F; }

/* 右侧明细（对齐站网一张图） */
.side-tab { z-index: 9; }
.wqgis.side-open .side-tab { right: 520px; }
.gis-side {
  position: absolute;
  top: 10px;
  right: 10px;
  bottom: 10px;
  width: 520px;
  z-index: 10;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 5px;
  box-shadow: -2px 0 14px rgba(20, 50, 80, .12);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.side-hd {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
  padding: 0 12px;
  background: #fafafa;
  border-bottom: 1px solid #ebeef5;
  border-left: 3px solid #017de4;
}
.side-hd b { font-size: 14px; font-weight: 700; color: #303133; }
.side-hd .cnt { margin-left: auto; font-size: 13px; color: #909399; font-weight: 400; }
.side-hd .hd-ops { margin-left: auto; display: flex; align-items: center; }
.side-hd .hd-ops :deep(.btn-exp) { height: 26px; padding: 0 10px; font-size: 12.5px; }

/* 综合情况（对齐水文一张图） */
.side-overview {
  flex: none; margin: 10px 12px 0; padding: 9px 12px 8px;
  background: linear-gradient(180deg, #f3f9ff 0%, #ffffff 100%);
  border: 1px solid #cfe3f8; border-radius: 5px;
}
.so-hd { display: flex; align-items: center; gap: 7px; margin-bottom: 5px; cursor: pointer; user-select: none; }
.so-ico {
  width: 22px; height: 22px; border-radius: 5px; background: #017de4; color: #fff;
  font-size: 12px; display: inline-flex; align-items: center; justify-content: center; flex: none;
}
.so-t { font-size: 13.5px; font-weight: 700; color: #17324a; }
.so-ar {
  margin-left: auto; width: 18px; height: 18px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 50%; background: #eaf1f9; transition: background .15s;
}
.so-hd:hover .so-ar { background: #dceafa; }
.so-ar::before {
  content: ''; width: 6px; height: 6px;
  border-right: 1.5px solid #4a6785; border-bottom: 1.5px solid #4a6785;
  transform: rotate(45deg) translate(-1px, -1px);
  transition: transform .2s;
}
.so-ar.open::before { transform: rotate(-135deg) translate(-1px, -1px); }
.sum-lead { font-size: 12.5px; line-height: 1.9; color: #35506a; text-align: justify; margin: 0; }
.sum-num {
  border: none; background: none; padding: 0 1px;
  font-family: inherit; font-size: inherit; font-weight: 700;
  color: #017de4; cursor: pointer; text-decoration: underline dotted; line-height: inherit;
}
.sum-num:hover { color: #015fb0; text-decoration: underline; }

.side-filters { flex: none; padding: 10px 14px 11px; border-bottom: 1px solid #ebeef5; background: #fff; }
.filter-head { display: flex; align-items: center; gap: 10px; padding-bottom: 8px; margin-bottom: 2px; border-bottom: 1px solid #f0f4f8; }
.filter-head .ft { font-size: 13px; font-weight: 700; color: #303133; }
.filter-head .fr { margin-left: auto; font-size: 12px; color: #017de4; cursor: pointer; }
.filter-head .fr.fold { margin-left: 0; }
.filter-head .fr:hover { text-decoration: underline; }

.f-row { display: flex; align-items: flex-start; gap: 8px; padding: 5px 0; }
.f-row + .f-row { border-top: 1px dashed #f3f6fa; }
/* 子场景行：不占虚线分隔，缩进提示从属关系 */
.f-row--sub { padding-top: 0; border-top: none; }
.f-row--sub .f-lb { color: #b3c0cd; font-size: 12px; }
.f-row--sub .opt { font-size: 12px; line-height: 24px; }
.f-lb { flex: none; width: 60px; font-size: 12.5px; color: #95a3b3; line-height: 26px; white-space: nowrap; }
.f-opts { display: flex; flex-wrap: wrap; gap: 2px 3px; min-width: 0; }
.opt { font-size: 12.5px; line-height: 26px; padding: 0 8px; border: 1px solid transparent; border-radius: 12px; color: #5b6b7b; cursor: pointer; background: transparent; white-space: nowrap; }
.opt:hover { background: #f2f8ff; color: #017de4; }
.opt.on { background: #017de4; color: #fff; font-weight: 500; }
.opt.all.on { background: #eaf0f6; color: #35506a; font-weight: 500; }

.side-toolbar { flex: none; display: flex; align-items: center; padding: 7px 12px; border-bottom: 1px solid #ebeef5; font-size: 13px; color: #606266; background: #fff; }
.tb-tip b { color: #017de4; font-weight: 700; }
.tb-ops { margin-left: auto; display: flex; align-items: center; gap: 12px; }

.side-table { flex: 1; min-height: 0; overflow: auto; }
.side-table table.dt { font-size: 14px; }
.side-table table.dt th { padding: 8px 6px; font-weight: 700; }
.side-table table.dt td { padding: 7px 6px; }
.side-table table.dt tbody tr { cursor: pointer; }
.side-table table.dt .nm b { font-weight: 700; }
.side-table table.dt td.impact {
  max-width: 150px;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.side-page { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 7px 12px; border-top: 1px solid #ebeef5; font-size: 13px; color: #909399; }
.pg { height: 24px; border: 1px solid #d6dfe9; background: #fff; border-radius: 3px; font-size: 11.5px; color: #5b6b7b; cursor: pointer; padding: 0 8px; }
.pg:hover:not(:disabled) { border-color: #017de4; color: #017de4; }
.pg:disabled { opacity: .45; cursor: default; }

/* 导出弹窗 */
.ex-wrap { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 16px; }
.ex-form { display: flex; flex-direction: column; gap: 12px; }
.ex-f { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; color: #5b6b7b; }
.ex-f input[type="text"] { height: 30px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 8px; font-size: 13px; outline: none; }
.ex-f input[type="text"]:focus { border-color: #017de4; }
.ex-checks { display: flex; flex-wrap: wrap; gap: 6px 12px; font-size: 12.5px; color: #35506a; }
.ex-checks label { display: inline-flex; align-items: center; gap: 4px; }
.ex-checks input { accent-color: #017de4; }
.ex-info { font-size: 11.5px; color: #93a4b5; line-height: 1.7; }
.ex-btns { display: flex; gap: 8px; margin-top: 4px; }
.ex-prev { border: 1px solid var(--bnd); border-radius: 3px; background: #f4f7fa; padding: 8px; overflow: hidden; }
.ex-prev :deep(svg) { width: 100%; height: auto; display: block; box-shadow: 0 1px 6px rgba(20,50,80,.12); }
</style>
