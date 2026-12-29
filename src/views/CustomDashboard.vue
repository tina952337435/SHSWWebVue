<template>
  <div class="dash">
    <!-- 左侧：图表配置（参考三调数据的侧栏样式） -->
    <aside class="dash-side">
      <div class="side-hd"><span class="side-ico">▤</span>图表配置</div>

      <div class="side-blk">
        <div class="side-t">筛选条件</div>

        <div class="side-lb">统计时段</div>
        <input v-model="draft.ym" type="month" min="2024-01" max="2026-12" class="side-ctl" />

        <div class="side-lb">统计数据</div>
        <select v-model="draft.metric" class="side-ctl">
          <option v-for="m in DASH_METRICS" :key="m.k" :value="m.k">{{ m.n }}</option>
        </select>

        <template v-if="needDim(draft.metric)">
          <div class="side-lb">分类维度</div>
          <select v-model="draft.dim" class="side-ctl">
            <option v-for="d in DASH_DIMS" :key="d.k" :value="d.k">{{ d.n }}</option>
          </select>
        </template>

        <template v-if="needParam(draft.metric)">
          <div class="side-lb">监测指标</div>
          <select v-model="draft.param" class="side-ctl">
            <option v-for="p in DASH_PARAMS" :key="p.k" :value="p.k">{{ p.n }}</option>
          </select>
        </template>

        <div class="side-lb">图表类型</div>
        <select v-model="draft.type" class="side-ctl">
          <option v-for="t in TYPES" :key="t.k" :value="t.k">{{ t.n }}</option>
        </select>

        <div class="side-lb">配色</div>
        <select v-model="draft.palette" class="side-ctl" @change="onPreset">
          <option v-for="p in DASH_PALETTES" :key="p.k" :value="p.k">{{ p.n }}</option>
          <option value="custom">自定义</option>
        </select>
        <div class="sw-row">
          <label v-for="(c, i) in draft.colors" :key="i" class="sw-it" :style="{ background: draft.colors[i] }">
            <input type="color" :value="draft.colors[i]" @input="onPickColor(i, $event.target.value)" />
          </label>
        </div>

        <button class="add-btn" type="button" @click="addChart">＋ 添加图表</button>
      </div>

      <div class="side-blk">
        <div class="side-t">布局</div>
        <button class="side-btn" type="button" @click="saveLayout">保存布局</button>
        <button class="side-btn" type="button" @click="resetLayout">重置</button>
      </div>

      <div class="side-hint">拖卡片标题移动 · 拖右下角缩放 · ⚙ 单独配置</div>
    </aside>

    <!-- 画布 -->
    <div ref="canvasEl" class="dash-canvas">
      <div
        v-for="c in charts"
        :key="c.id"
        class="dash-item"
        :class="{ active: activeId === c.id, flash: newChartId === c.id }"
        :style="itemStyle(c)"
        @mousedown="activeId = c.id"
      >
        <div class="di-hd" @mousedown.prevent.stop="startDrag($event, c)">
          <span class="di-title">{{ c.title }}</span>
          <span class="di-ops" @mousedown.stop>
            <button type="button" title="配置" @click="openConfig(c)">⚙</button>
            <button type="button" title="删除" @click="removeChart(c.id)">×</button>
          </span>
        </div>

        <div class="di-body">
          <template v-if="c.type === 'table'">
            <table class="dt dash-tbl">
              <thead><tr><th v-for="col in dataOf(c).columns" :key="col">{{ col }}</th></tr></thead>
              <tbody>
                <tr v-for="(r, i) in dataOf(c).rows" :key="i">
                  <td v-for="col in dataOf(c).columns" :key="col">{{ r[col] }}</td>
                </tr>
              </tbody>
            </table>
          </template>
          <template v-else-if="c.type === 'card'">
            <div class="di-card">
              <div class="di-card-num" :style="{ color: paletteOf(c)[0] }">{{ cardValue(c).num }}</div>
              <div class="di-card-sub">{{ cardValue(c).sub }}</div>
            </div>
          </template>
          <template v-else>
            <BarChart v-if="buildOption(c)" :option="buildOption(c)" :height="chartH(c)" />
            <div v-else class="di-empty">请配置数据口径</div>
          </template>
        </div>

        <div class="di-resize" @mousedown.prevent.stop="startResize($event, c)"></div>
      </div>
    </div>

    <!-- 配置弹窗（同地图站点弹窗：蓝渐变标题 + 圆形×） -->
    <div v-if="cfg.open" class="pop-mask" @click.self="cfg.open = false">
      <div class="pop">
        <div class="pop-hd">
          <div class="pop-title"><b>图表配置</b></div>
          <button class="pop-x" type="button" title="关闭" @click="cfg.open = false">×</button>
        </div>
        <div class="pop-body">
          <div class="cfg-row">
            <label>统计时段</label>
            <input v-model="cfg.form.ym" type="month" min="2024-01" max="2026-12" />
          </div>
          <div class="cfg-row">
            <label>统计数据</label>
            <select v-model="cfg.form.metric">
              <option v-for="m in DASH_METRICS" :key="m.k" :value="m.k">{{ m.n }}</option>
            </select>
          </div>
          <div v-if="needDim(cfg.form.metric)" class="cfg-row">
            <label>分类维度</label>
            <select v-model="cfg.form.dim">
              <option v-for="d in DASH_DIMS" :key="d.k" :value="d.k">{{ d.n }}</option>
            </select>
          </div>
          <div v-if="needParam(cfg.form.metric)" class="cfg-row">
            <label>监测指标</label>
            <select v-model="cfg.form.param">
              <option v-for="p in DASH_PARAMS" :key="p.k" :value="p.k">{{ p.n }}</option>
            </select>
          </div>
          <div class="cfg-row">
            <label>图表类型</label>
            <select v-model="cfg.form.type">
              <option v-for="t in TYPES" :key="t.k" :value="t.k">{{ t.n }}</option>
            </select>
          </div>
          <div class="cfg-row">
            <label>配色</label>
            <div class="cfg-palettes">
              <div
                v-for="p in DASH_PALETTES"
                :key="p.k"
                class="cfg-pal"
                :class="{ on: cfg.form.palette === p.k }"
                @click="cfg.form.palette = p.k; cfg.form.colors = [...p.colors]"
              >
                <span v-for="c in p.colors.slice(0, 5)" :key="c" class="sw" :style="{ background: c }"></span>
                <em>{{ p.n }}</em>
              </div>
            </div>
            <div class="sw-row">
              <label v-for="(c, i) in cfg.form.colors" :key="i" class="sw-it" :style="{ background: cfg.form.colors[i] }">
                <input type="color" :value="cfg.form.colors[i]" @input="cfg.form.palette = 'custom'; cfg.form.colors[i] = $event.target.value" />
              </label>
            </div>
          </div>
          <div class="cfg-row">
            <label>标题</label>
            <input v-model="cfg.form.title" type="text" />
          </div>
        </div>
        <div class="pop-foot">
          <button class="pop-btn gray" type="button" @click="cfg.open = false">取消</button>
          <button class="pop-btn primary" type="button" @click="applyConfig">应用</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import BarChart from '@/components/BarChart.vue'
import { dashData, DASH_METRICS, DASH_DIMS, DASH_PARAMS, DASH_PALETTES } from '@/data/dashboard'

const TYPES = [
  { k: 'bar', n: '柱状图' },
  { k: 'line', n: '折线图' },
  { k: 'pie', n: '饼图' },
  { k: 'hbar', n: '条形图' },
  { k: 'card', n: '统计卡' },
  { k: 'table', n: '表格' }
]

const COLS = 12
const GAP = 10
const ROW_H = 66
const HEADER_H = 34
const PAD = 0
const KEY = 'shsw-dashboard-v1'

/** 取图表实际配色：palette 为预设则用预设色，custom 则用自定义 colors */
const paletteOf = (c) => (c.palette === 'custom' && Array.isArray(c.colors) && c.colors.length ? c.colors : (DASH_PALETTES.find((p) => p.k === c.palette) || DASH_PALETTES[0]).colors)

function defaultCharts() {
  let id = 0
  const mk = (type, title, metric, dim, param, palette, x, y, w, h) => ({ id: ++id, type, title, metric, dim, param, palette, colors: [...(DASH_PALETTES.find((p) => p.k === palette)?.colors || DASH_PALETTES[0].colors)], x, y, w, h, ym: '2026-09' })
  return [
    mk('card', '水质站点总数', 'count', 'dist', 'all', 'ocean', 0, 0, 3, 2),
    mk('card', '优良率', 'rate', 'dist', 'all', 'blue', 3, 0, 3, 2),
    mk('pie', '水质类别占比', 'cls', 'dist', 'all', 'blue', 6, 0, 6, 4),
    mk('bar', '各区站点数', 'count', 'dist', 'all', 'ocean', 0, 2, 6, 4),
    mk('hbar', '主要污染指标', 'pollutant', 'dist', 'all', 'warm', 6, 4, 6, 4),
    mk('line', '优良率月趋势', 'trend', 'dist', 'all', 'blue', 0, 6, 12, 3)
  ]
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr) && arr.length) return arr
    }
  } catch (e) { /* ignore */ }
  return defaultCharts()
}

const charts = ref(load())
const activeId = ref(null)

/* ============ 栅格布局 ============ */
const canvasEl = ref(null)
const cw = ref(1200)
const colW = computed(() => (cw.value - GAP * (COLS - 1)) / COLS)

function itemStyle(c) {
  return {
    left: (c.x * (colW.value + GAP)) + 'px',
    top: (c.y * (ROW_H + GAP)) + 'px',
    width: (c.w * colW.value + (c.w - 1) * GAP) + 'px',
    height: (c.h * ROW_H + (c.h - 1) * GAP) + 'px'
  }
}
function chartH(c) {
  return Math.max(60, c.h * ROW_H + (c.h - 1) * GAP - HEADER_H - 14)
}

/* ============ 拖拽 / 缩放 ============ */
const drag = reactive({ on: false, mode: '', id: null, sx: 0, sy: 0, ox: 0, oy: 0, ow: 0, oh: 0 })
function startDrag(e, c) {
  drag.on = true
  drag.mode = 'move'
  drag.id = c.id
  drag.sx = e.clientX
  drag.sy = e.clientY
  drag.ox = c.x
  drag.oy = c.y
}
function startResize(e, c) {
  drag.on = true
  drag.mode = 'resize'
  drag.id = c.id
  drag.sx = e.clientX
  drag.sy = e.clientY
  drag.ox = c.x
  drag.oy = c.y
  drag.ow = c.w
  drag.oh = c.h
}
function onMove(e) {
  if (!drag.on) return
  const c = charts.value.find((x) => x.id === drag.id)
  if (!c) return
  const dx = e.clientX - drag.sx
  const dy = e.clientY - drag.sy
  const dCol = Math.round(dx / (colW.value + GAP))
  const dRow = Math.round(dy / (ROW_H + GAP))
  if (drag.mode === 'move') {
    c.x = Math.max(0, Math.min(COLS - c.w, drag.ox + dCol))
    c.y = Math.max(0, drag.oy + dRow)
  } else {
    c.w = Math.max(1, Math.min(COLS - c.x, drag.ow + dCol))
    c.h = Math.max(1, drag.oh + dRow)
  }
}
function onUp() { drag.on = false }

/* ============ 全局图表配置（左侧筛选条件） ============ */
const draft = reactive({ ym: '2026-09', metric: 'count', dim: 'dist', param: 'all', type: 'bar', palette: 'blue', colors: [...DASH_PALETTES[0].colors] })

const DIM_NAME = { dist: '行政区', body: '水体属性', riv: '河道' }
const PARAM_NAME = { all: '综合评价', ...Object.fromEntries(DASH_PARAMS.filter((p) => p.k !== 'all').map((p) => [p.k, p.n])) }

/** 自动生成标题：让每张图一眼看清「什么时段 · 什么内容」 */
function autoTitle(d) {
  const y = (d.ym || '2026-09').slice(0, 4)
  const m = (d.ym || '2026-09').slice(5, 7).replace(/^0/, '')
  const period = `${y}年${m}月`
  switch (d.metric) {
    case 'count': return `${period} 各${DIM_NAME[d.dim] || ''}站点数`
    case 'rate': return `${period} 各${DIM_NAME[d.dim] || ''}优良率`
    case 'trend': return `${y}年 ${PARAM_NAME[d.param] || '指标'}月均趋势`
    case 'cls': return `${period} 水质类别占比`
    case 'pollutant': return `${period} 主要污染指标`
    case 'detail': return `${period} 站点明细`
    default: return '图表'
  }
}

/* ============ 增删 / 配置 ============ */
const newChartId = ref(null)

function addChart() {
  const c = {
    id: Date.now(),
    type: draft.type,
    title: autoTitle(draft),
    metric: draft.metric,
    dim: draft.dim,
    param: draft.param,
    palette: draft.palette,
    colors: [...draft.colors],
    ym: draft.ym,
    x: 0,
    y: charts.value.reduce((m, x) => Math.max(m, x.y + x.h), 0),
    w: draft.type === 'card' ? 3 : 6,
    h: draft.type === 'card' ? 2 : 4
  }
  charts.value.push(c)
  newChartId.value = c.id
  // 滚到新图表位置 + 高亮闪烁，让用户知道添加成功
  nextTick(() => {
    const top = c.y * (ROW_H + GAP)
    if (canvasEl.value) canvasEl.value.scrollTo({ top: Math.max(0, top - 20), behavior: 'smooth' })
    setTimeout(() => { if (newChartId.value === c.id) newChartId.value = null }, 2400)
  })
}

/** 预设色板选择：把 draft.colors 替换为预设色 */
function onPreset() {
  if (draft.palette === 'custom') return
  const p = DASH_PALETTES.find((x) => x.k === draft.palette)
  if (p) draft.colors = [...p.colors]
}
/** 自定义取色：改某个颜色后自动切到「自定义」 */
function onPickColor(i, val) {
  draft.palette = 'custom'
  draft.colors[i] = val
}
function removeChart(id) {
  charts.value = charts.value.filter((c) => c.id !== id)
}

const cfg = reactive({ open: false, id: null, form: {} })
function openConfig(c) {
  cfg.open = true
  cfg.id = c.id
  cfg.form = { title: c.title, type: c.type, metric: c.metric, dim: c.dim, param: c.param, palette: c.palette, colors: [...(c.colors || DASH_PALETTES[0].colors)], ym: c.ym || '2026-09' }
}
function applyConfig() {
  const c = charts.value.find((x) => x.id === cfg.id)
  if (!c) return
  Object.assign(c, cfg.form)
  cfg.open = false
}

function needDim(m) { return m === 'count' || m === 'rate' }
function needParam(m) { return m === 'trend' || m === 'cls' }

/* ============ 保存 / 重置 ============ */
function saveLayout() {
  localStorage.setItem(KEY, JSON.stringify(charts.value))
  // 提示
  const el = document.createElement('div')
  el.textContent = '布局已保存'
  el.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%);background:#26a869;color:#fff;padding:8px 18px;border-radius:4px;z-index:9999;font-size:13px;'
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 1500)
}
function resetLayout() {
  charts.value = defaultCharts()
  localStorage.setItem(KEY, JSON.stringify(charts.value))
}

/* ============ 数据与图表 ============ */
function dataOf(c) {
  return dashData(c.metric, c.dim, c.param, c.ym)
}

function buildOption(c) {
  if (c.type === 'card' || c.type === 'table') return null
  const d = dataOf(c)
  const pal = paletteOf(c)
  const axisColor = '#dcdfe6'
  const textColor = '#606266'
  const grid = { left: 46, right: 16, top: 26, bottom: 30 }

  // 饼图
  if (c.type === 'pie') {
    return {
      tooltip: { trigger: 'item', formatter: '{b}：{c}（{d}%）' },
      legend: { bottom: 0, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 11, color: textColor } },
      series: [{
        type: 'pie',
        radius: ['38%', '64%'],
        center: ['50%', '44%'],
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { fontSize: 11, color: textColor, formatter: '{b}\n{c}' },
        data: d.labels.map((l, i) => ({
          name: l,
          value: d.values[i],
          itemStyle: { color: (d.colors && d.colors[i]) || pal[i % pal.length] }
        }))
      }]
    }
  }

  // 横向条形图
  if (c.type === 'hbar') {
    return {
      grid: { left: 80, right: 40, top: 10, bottom: 24 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      xAxis: { type: 'value', axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { fontSize: 11, color: textColor } },
      yAxis: { type: 'category', data: [...d.labels].reverse(), axisLine: { lineStyle: { color: axisColor } }, axisTick: { show: false }, axisLabel: { fontSize: 11, color: textColor } },
      series: [{
        type: 'bar',
        data: [...d.values].reverse(),
        barWidth: '60%',
        itemStyle: { color: pal[0], borderRadius: [0, 2, 2, 0] },
        label: { show: true, position: 'right', fontSize: 10.5, color: '#5b6b7b' }
      }]
    }
  }

  // 折线
  if (c.type === 'line') {
    return {
      grid,
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: d.labels, boundaryGap: false, axisLine: { lineStyle: { color: axisColor } }, axisTick: { show: false }, axisLabel: { fontSize: 11, color: textColor } },
      yAxis: { type: 'value', axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { fontSize: 11, color: textColor } },
      series: [{
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        data: d.values,
        lineStyle: { color: pal[0], width: 2 },
        itemStyle: { color: pal[0] },
        areaStyle: {
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: hexA(pal[0], .2) }, { offset: 1, color: hexA(pal[0], .02) }] }
        }
      }]
    }
  }

  // 柱状图（默认）
  return {
    grid,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'category', data: d.labels, axisLine: { lineStyle: { color: axisColor } }, axisTick: { show: false }, axisLabel: { fontSize: 11, color: textColor, interval: 0, rotate: d.labels.length > 8 ? 30 : 0 } },
    yAxis: { type: 'value', axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { fontSize: 11, color: textColor } },
    series: [{
      type: 'bar',
      data: d.values.map((v, i) => ({ value: v, itemStyle: { color: pal[i % pal.length] } })),
      barWidth: '55%',
      label: { show: d.values.length <= 12, position: 'top', fontSize: 10, color: '#5b6b7b' }
    }]
  }
}

function cardValue(c) {
  const d = dataOf(c)
  if (c.metric === 'rate') {
    const avg = d.values.length ? d.values.reduce((a, b) => a + b, 0) / d.values.length : 0
    return { num: avg.toFixed(1) + '%', sub: '全市优良率' }
  }
  if (c.metric === 'trend') {
    return { num: d.values[d.values.length - 1], sub: '最新月' }
  }
  if (c.metric === 'cls') {
    const good = d.values.slice(0, 3).reduce((a, b) => a + b, 0)
    return { num: good, sub: '优良站点' }
  }
  if (c.metric === 'pollutant') {
    return { num: d.labels[0] || '—', sub: '首要污染指标' }
  }
  const total = d.values.reduce((a, b) => a + b, 0)
  return { num: total, sub: '监测站点' }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

/* ============ 生命周期 ============ */
let ro = null
onMounted(() => {
  if (canvasEl.value) {
    cw.value = canvasEl.value.clientWidth
    ro = new ResizeObserver(() => { cw.value = canvasEl.value.clientWidth })
    ro.observe(canvasEl.value)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
})
onBeforeUnmount(() => {
  if (ro) ro.disconnect()
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
})
</script>

<style scoped>
.dash { height: 100%; padding: 10px; display: flex; gap: 10px; overflow: hidden; background: #eef1f5; }

/* 左侧配置栏（照三调数据侧栏） */
.dash-side {
  flex: none; width: 240px; display: flex; flex-direction: column; gap: 12px;
  padding: 0 12px 14px; overflow-y: auto; background: #fff;
  border: 1px solid var(--bnd); border-radius: 4px;
}
.side-hd {
  display: flex; align-items: center; gap: 7px; position: sticky; top: 0; z-index: 2;
  margin: 0 -12px; padding: 12px 14px 11px;
  background: linear-gradient(135deg, #1c86e8, #005db8); color: #fff;
  font-size: 15px; font-weight: 700; letter-spacing: .5px; border-radius: 3px 3px 0 0;
}
.side-ico { font-size: 14px; opacity: .9; }
.side-blk + .side-blk { border-top: 1px dashed #e8edf3; padding-top: 12px; }
.side-t { font-size: 13px; font-weight: 700; color: #35506a; margin-bottom: 8px; }
.side-lb { font-size: 12.5px; color: #7a8fa5; margin: 10px 0 6px; }
.side-ctl {
  width: 100%; height: 30px; border: 1px solid #d6dfe9; border-radius: 3px;
  padding: 0 8px; font-size: 13px; background: #fff; color: #303133; outline: none;
  box-sizing: border-box;
}
.side-ctl:focus { border-color: #017de4; }
.add-btn {
  width: 100%; height: 34px; margin-top: 14px; border: none; border-radius: 3px;
  background: #017de4; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer;
}
.add-btn:hover { background: #0168c4; }
.side-btn {
  width: 100%; height: 30px; margin-bottom: 6px; border: 1px solid #d6dfe9;
  border-radius: 3px; background: #fff; color: #5b6b7b; font-size: 13px; cursor: pointer;
}
.side-btn:hover { border-color: #017de4; color: #017de4; }
.side-hint { font-size: 11.5px; color: #93a4b5; line-height: 1.7; }

.dash-canvas {
  flex: 1; min-width: 0; position: relative; overflow: auto;
  padding: 12px; background: #eef1f5; border: 1px solid var(--bnd); border-radius: 4px;
}

.dash-item {
  position: absolute;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 5px;
  box-shadow: 0 1px 4px rgba(20, 45, 70, .06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.dash-item.active { border-color: #017de4; box-shadow: 0 2px 10px rgba(1, 125, 228, .16); }
.dash-item.flash { animation: dashFlash 1.1s ease-in-out 2; }
@keyframes dashFlash {
  0%, 100% { border-color: #e2e8f0; box-shadow: 0 1px 4px rgba(20, 45, 70, .06); }
  50% { border-color: #017de4; box-shadow: 0 0 0 3px rgba(1, 125, 228, .35); }
}
.di-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between;
  height: 34px; padding: 0 10px; background: #fafcfe;
  border-bottom: 1px solid #eef2f6; cursor: grab; user-select: none;
}
.di-hd:active { cursor: grabbing; }
.di-title { font-size: 13px; font-weight: 700; color: #303133; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.di-ops { display: flex; gap: 2px; flex: none; }
.di-ops button {
  width: 22px; height: 22px; border: none; border-radius: 3px;
  background: transparent; color: #8a9aab; font-size: 14px; line-height: 1; cursor: pointer;
}
.di-ops button:hover { background: #eef6fe; color: #017de4; }
.di-body { flex: 1; min-height: 0; padding: 6px 8px; }
.di-empty { height: 100%; display: flex; align-items: center; justify-content: center; color: #93a4b5; font-size: 12px; }
.di-resize {
  position: absolute; right: -3px; bottom: -3px; width: 14px; height: 14px;
  cursor: nwse-resize; z-index: 3;
}
.di-resize::after {
  content: ''; position: absolute; right: 3px; bottom: 3px; width: 7px; height: 7px;
  border-right: 2px solid #b9c6d4; border-bottom: 2px solid #b9c6d4;
}
.di-card { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; }
.di-card-num { font-size: 30px; font-weight: 700; line-height: 1; }
.di-card-sub { font-size: 12px; color: #8a9aab; }

.dash-tbl { width: 100%; font-size: 12.5px; }
.dash-tbl th, .dash-tbl td { text-align: center; padding: 6px 8px; border-bottom: 1px solid #f0f2f5; white-space: nowrap; }
.dash-tbl thead th { background: #f5f9ff; color: #35506a; font-weight: 600; }

/* 配置弹窗（统一弹窗样式） */
.pop-mask {
  position: fixed; inset: 0; z-index: 2000;
  display: flex; align-items: center; justify-content: center;
  padding: 24px; background: rgba(13, 35, 58, .3);
}
.pop {
  width: 480px; max-width: 96%; max-height: 88vh;
  background: #fff; border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
  display: flex; flex-direction: column; overflow: hidden;
}
.pop-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between;
  padding: 14px 20px; color: #fff;
  background: linear-gradient(135deg, #1c86e8, #005db8);
}
.pop-title b { font-size: 17px; font-weight: 700; }
.pop-x {
  width: 28px; height: 28px; padding: 0; border: 1px solid rgba(255, 255, 255, .5);
  border-radius: 50%; background: rgba(255, 255, 255, .12); color: #fff;
  font-size: 18px; line-height: 1; cursor: pointer;
}
.pop-x:hover { background: rgba(255, 255, 255, .28); }
.pop-body { flex: 1; min-height: 0; overflow: auto; padding: 16px 20px 4px; }

.cfg-row { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; font-size: 13px; color: #35506a; }
.cfg-row > label { flex: none; width: 68px; text-align: right; color: #5b6b7b; }
.cfg-row > input, .cfg-row > select {
  flex: 1; height: 32px; border: 1px solid #dcdfe6; border-radius: 3px; padding: 0 8px;
  font-size: 13px; outline: none; background: #fff; color: #303133;
}
.cfg-row > input:focus, .cfg-row > select:focus { border-color: #017de4; }
.cfg-palettes { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.cfg-pal {
  display: flex; align-items: center; gap: 4px; padding: 5px 8px;
  border: 1px solid #e2e8f0; border-radius: 3px; cursor: pointer;
}
.cfg-pal:hover { border-color: #b9cde3; }
.cfg-pal.on { border-color: #017de4; background: #f2f8ff; }
.cfg-pal .sw { width: 18px; height: 12px; border-radius: 2px; }
.cfg-pal em { margin-left: auto; font-style: normal; font-size: 12px; color: #8a9aab; }

/* 自定义取色器 */
.sw-row { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.sw-it {
  width: 26px; height: 26px; border-radius: 4px; border: 1px solid #d6dfe9;
  cursor: pointer; overflow: hidden; position: relative;
}
.sw-it input[type="color"] {
  position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: none; padding: 0;
}

/* 弹窗底部按钮 */
.pop-foot { flex: none; display: flex; justify-content: flex-end; gap: 10px; padding: 12px 20px 18px; }
.pop-btn {
  height: 32px; padding: 0 20px; border: 1px solid #d6dfe9; border-radius: 3px;
  background: #fff; color: #5b6b7b; font-size: 13px; cursor: pointer;
}
.pop-btn:hover { border-color: #017de4; color: #017de4; }
.pop-btn.primary { background: #017de4; border-color: #017de4; color: #fff; }
.pop-btn.primary:hover { background: #0168c4; }
</style>
