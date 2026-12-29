<template>
  <div class="hq">
    <!-- 左侧：测站单选（要素不放这里） -->
    <HydroStationPicker v-model="stationCode" :recent-codes="recentCodes" />

    <!-- 右侧 -->
    <div class="hq-main">
      <!-- 页头：与左侧测站栏顶部对齐 -->
      <div class="page-head">
        <h2 class="page-title">{{ station.nm }}站 {{ metricName }}{{ tab === 'rain' ? '柱状图' : '过程线' }}</h2>
      </div>

      <!-- 1. 查询条件：时间/执行 与 指标/类型 分行 -->
      <div class="card bar">
        <div class="bar-row">
          <span class="lbl">时间</span>
          <div class="dt-range">
            <el-date-picker
              v-model="draftStart"
              type="datetime"
              format="YYYY-MM-DD HH时"
              time-format="HH"
              value-format="x"
              :clearable="false"
              :editable="false"
              placeholder="开始时间"
              @change="activePreset = 'custom'"
            />
            <span class="to">至</span>
            <el-date-picker
              v-model="draftEnd"
              type="datetime"
              format="YYYY-MM-DD HH时"
              time-format="HH"
              value-format="x"
              :clearable="false"
              :editable="false"
              placeholder="结束时间"
              @change="activePreset = 'custom'"
            />
          </div>

          <div class="seg">
            <button
              v-for="p in PRESETS"
              :key="p.k"
              type="button"
              :class="{ on: activePreset === p.k }"
              @click="applyPreset(p)"
            >{{ p.n }}</button>
          </div>

          <div class="bar-actions">
            <button class="btn-q" type="button" @click="doQuery">查询</button>
            <ExportButton @export="exportCsv" />
          </div>
        </div>

        <div class="bar-row bar-row2">
          <span class="lbl">指标</span>
          <div class="seg tab-seg">
            <template v-for="t in TABS" :key="t.k">
              <div v-if="t.k === 'flow'" class="tab-wrap" @mouseenter="flowHover = true" @mouseleave="flowHover = false">
                <button type="button" :class="{ on: tab === 'flow' }" @click="tab = 'flow'">流量/流速</button>
                <div v-show="flowHover" class="tab-pop">
                  <div class="pop-ttl">选择指标</div>
                  <label class="pop-item"><input type="checkbox" checked disabled /> 流量</label>
                  <label v-for="k in FLOW_EXTRA" :key="k" class="pop-item">
                    <input v-model="flowExtra" type="checkbox" :value="k" @change="tab = 'flow'" /> {{ ELEMENTS[k].name }}
                  </label>
                </div>
              </div>
              <button v-else type="button" :class="{ on: tab === t.k }" @click="tab = t.k">{{ t.n }}</button>
            </template>
          </div>

          <span class="lbl lbl-gran">类型</span>
          <select v-model="granSel" class="gran-sel">
            <option v-for="g in GRAN_OPTIONS" :key="g.k" :value="g.k">{{ g.n }}</option>
          </select>
        </div>
      </div>

      <!-- 2. 概览卡 -->
      <div class="cards">
        <div v-for="c in statCards" :key="c.label" class="card stat" :class="c.tone">
          <div class="s-lb">{{ c.label }}</div>
          <div class="s-val">
            <b>{{ c.value }}</b>
            <span class="u">{{ c.unit }}</span>
          </div>
          <div v-if="c.sub" class="s-sub">{{ c.sub }}</div>
        </div>
      </div>

      <!-- 3. 过程线 + 明细表（同一张卡片，分区标题 + 弹性高度） -->
      <div class="card chart-card">
        <BarChart v-if="query.times.length" class="ch-box" :option="chartOption" :height="0" />
        <div v-else class="ch-empty">当前范围无数据，请调整时间后重新查询</div>
        <div class="sec-head sec-head-tb">
          <span class="sec-ttl">数据明细</span>
          <span class="sec-meta">共 {{ rows.length }} 条</span>
        </div>
        <div class="tb-wrap">
          <table class="dt">
            <thead>
              <tr>
                <th v-for="c in columns" :key="c.key" :style="{ minWidth: c.min + 'px' }">
                  {{ c.title }}<i v-if="c.unit"> ({{ c.unit }})</i>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in pagedRows" :key="i">
                <td v-for="c in columns" :key="c.key">
                  {{ r[c.key] }}
                </td>
              </tr>
              <tr v-if="!pagedRows.length">
                <td :colspan="columns.length" class="empty">暂无数据</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pager">
          <span class="pg-info">共 {{ rows.length }} 条 · 第 {{ page }} / {{ totalPages }} 页</span>
          <div class="pg-right">
            <span class="pg-lbl">每页</span>
            <select v-model.number="pageSize">
              <option :value="20">20</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
            </select>
            <span class="pg-lbl">条</span>
            <button type="button" :disabled="page <= 1" @click="page--">上一页</button>
            <button type="button" :disabled="page >= totalPages" @click="page++">下一页</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import HydroStationPicker from '@/components/hydro/HydroStationPicker.vue'
import BarChart from '@/components/BarChart.vue'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import {
  ELEMENTS, TABS, GRAN_OPTIONS, STEP, MAX_SPAN_DAYS,
  STATION_MAP, DEFAULT_STATION, stationMeta, queryData, autoGran,
  fmtTime, fmtVal, pad2
} from '@/data/hydroQuery'

/* ---------------- 页签与要素 ---------------- */
const FLOW_EXTRA = ['velX', 'velY', 'velRep', 'velSec', 'area']
const tab = ref('level')
const tabName = computed(() => TABS.find((t) => t.k === tab.value)?.n || '')
const flowHover = ref(false)
const flowExtra = ref([])

const activeElems = computed(() => {
  if (tab.value === 'level') return ['level']
  if (tab.value === 'rain') return ['rain']
  if (tab.value === 'flow') return ['flow', ...flowExtra.value]
  return ['voltage']
})

/* ---------------- 测站 ---------------- */
const LAST_KEY = 'hydro_query_last_v1'
const RECENT_KEY = 'hydro_query_recent_v1'
function loadRecent() {
  try {
    const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
    return Array.isArray(a) ? a.filter((c) => STATION_MAP.has(c)) : []
  } catch { return [] }
}
function loadLast() {
  try {
    const c = localStorage.getItem(LAST_KEY)
    return c && STATION_MAP.has(c) ? c : DEFAULT_STATION.code
  } catch { return DEFAULT_STATION.code }
}
const stationCode = ref(loadLast())
const recentCodes = ref(loadRecent())
const station = computed(() => STATION_MAP.get(stationCode.value) || DEFAULT_STATION)
const meta = computed(() => stationMeta(station.value))

watch(stationCode, (code) => {
  recentCodes.value = [code, ...recentCodes.value.filter((c) => c !== code)].slice(0, 5)
  try {
    localStorage.setItem(LAST_KEY, code)
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentCodes.value))
  } catch { /* ignore */ }
}, { immediate: true })

/* ---------------- 时间范围 ---------------- */
const NOW = Math.floor(Date.now() / STEP) * STEP
const PRESETS = [
  { k: '24h', n: '近24小时', ms: 24 * 3600000 },
  { k: '7d', n: '近7天', ms: 7 * 86400000 },
  { k: '30d', n: '近30天', ms: 30 * 86400000 }
]

const HOUR = 3600000
const END_NOW = Math.floor(NOW / HOUR) * HOUR

const activePreset = ref('24h')
const draftStart = ref(END_NOW - PRESETS[0].ms)
const draftEnd = ref(END_NOW)
const applied = ref({ start: END_NOW - PRESETS[0].ms, end: END_NOW })

function applyPreset(p) {
  activePreset.value = p.k
  const end = END_NOW
  const start = end - p.ms
  draftStart.value = start
  draftEnd.value = end
  granSel.value = autoGran(start, end)
  applied.value = { start, end }
  page.value = 1
}

function doQuery() {
  let s = Number(draftStart.value)
  let e = Number(draftEnd.value)
  if (!s || !e || Number.isNaN(s) || Number.isNaN(e)) { ElMessage.warning('请选择正确的起止时间'); return }
  s = Math.floor(s / HOUR) * HOUR
  e = Math.floor(e / HOUR) * HOUR
  if (Number.isNaN(s) || Number.isNaN(e)) { ElMessage.warning('请选择正确的起止时间'); return }
  if (e <= s) { ElMessage.warning('结束时间需晚于开始时间'); return }
  if (e - s > MAX_SPAN_DAYS * 86400000) {
    ElMessage.warning(`演示数据单次最多查询 ${MAX_SPAN_DAYS} 天，请缩小时间范围`)
    return
  }
  activePreset.value = 'custom'
  applied.value = { start: s, end: e }
  page.value = 1
}

/* ---------------- 聚合 ---------------- */
const granSel = ref(autoGran(NOW - PRESETS[0].ms, NOW))

const metricName = computed(() => {
  if (tab.value === 'level') return '水位'
  if (tab.value === 'rain') return '时段雨量'
  if (tab.value === 'flow') return flowExtra.value.length ? '流量、流速' : '流量'
  return 'RTU电压'
})
const query = computed(() =>
  queryData({
    st: station.value,
    startMs: applied.value.start,
    endMs: applied.value.end,
    gran: granSel.value,
    elems: activeElems.value
  })
)
/* ---------------- 概览卡 ---------------- */
const statCards = computed(() => {
  const raw = query.value.raw
  const n = raw.times.length
  const last = n - 1
  const t = tab.value
  if (!n) return []
  if (t === 'level') {
    const vals = raw.values.level
    let maxI = 0
    let minI = 0
    for (let i = 1; i < n; i++) {
      if (vals[i] > vals[maxI]) maxI = i
      if (vals[i] < vals[minI]) minI = i
    }
    const peak = vals[maxI]
    const wrz = meta.value.wrz
    const grz = meta.value.grz
    const over = peak >= grz ? '超保证水位' : peak >= wrz ? '超警戒水位' : `距警戒 ${(wrz - peak).toFixed(2)} m`
    return [
      {
        label: '时段最高',
        value: peak.toFixed(2),
        unit: 'm',
        sub: `${over} · ${fmtTime(raw.times[maxI])}`,
        tone: peak >= wrz ? 'danger' : ''
      },
      { label: '时段最低', value: vals[minI].toFixed(2), unit: 'm', sub: fmtTime(raw.times[minI]), tone: '' }
    ]
  }
  if (t === 'rain') {
    let total = 0
    const hourMap = new Map()
    for (let i = 0; i < n; i++) {
      const v = raw.values.rain[i]
      total += v
      if (v > 0) {
        const d = new Date(raw.times[i])
        const k = `${d.getMonth()}-${d.getDate()}-${d.getHours()}`
        hourMap.set(k, (hourMap.get(k) || 0) + v)
      }
    }
    let maxHour = 0
    let rainHours = 0
    for (const s of hourMap.values()) {
      if (s > maxHour) maxHour = s
      if (s > 0) rainHours++
    }
    return [
      { label: '时段累计雨量', value: total.toFixed(1), unit: 'mm', sub: '', tone: '' },
      { label: '最大小时雨强', value: maxHour.toFixed(1), unit: 'mm/h', sub: '', tone: maxHour >= 20 ? 'danger' : '' },
      { label: '有雨时数', value: String(rainHours), unit: 'h', sub: '', tone: '' }
    ]
  }
  if (t === 'flow') {
    const vals = raw.values.flow
    let max = vals[0]
    let min = vals[0]
    let sum = 0
    for (const v of vals) {
      if (v > max) max = v
      if (v < min) min = v
      sum += v
    }
    return [
      { label: '最新流量', value: vals[last].toFixed(2), unit: 'm³/s', sub: fmtTime(raw.times[last]), tone: '' },
      { label: '时段最大', value: max.toFixed(2), unit: 'm³/s', sub: '', tone: '' },
      { label: '时段最小', value: min.toFixed(2), unit: 'm³/s', sub: '', tone: '' },
      { label: '时段平均', value: (sum / n).toFixed(2), unit: 'm³/s', sub: '', tone: '' }
    ]
  }
  const vals = raw.values.voltage
  let max = vals[0]
  let min = vals[0]
  for (const v of vals) {
    if (v > max) max = v
    if (v < min) min = v
  }
  const latest = vals[last]
  const low = latest < 11.8
  return [
    { label: '当前电压', value: latest.toFixed(2), unit: 'V', sub: fmtTime(raw.times[last]), tone: low ? 'danger' : '' },
    { label: '时段最高', value: max.toFixed(2), unit: 'V', sub: '', tone: '' },
    { label: '时段最低', value: min.toFixed(2), unit: 'V', sub: '', tone: '' },
    { label: '设备状态', value: low ? '电压偏低' : '正常', unit: '', sub: '', tone: low ? 'danger' : 'ok' }
  ]
})

/* ---------------- 图表 ---------------- */
const PALETTE = ['#017de4', '#67c23a', '#e6a23c', '#f56c6c', '#8e6fd8', '#00a6a6', '#d46b9e', '#5470c6']

function axisKeyOf(k) {
  if (k === 'rainSum') return '累计(mm)'
  return ELEMENTS[k].unit
}

const chartOption = computed(() => {
  const q = query.value
  const elems = activeElems.value
  const labels = q.labels
  const axisKeys = []
  for (const k of elems) {
    const ak = axisKeyOf(k)
    if (!axisKeys.includes(ak)) axisKeys.push(ak)
  }
  const multi = axisKeys.length > 1
  let levelRange = null
  if (tab.value === 'level') {
    const all = q.values.level
    const lo = Math.floor((Math.min(...all) - 0.15) * 10) / 10
    const hi = Math.ceil((Math.max(...all, meta.value.wrz, meta.value.grz) + 0.12) * 10) / 10
    levelRange = { min: lo, max: hi }
  }
  const yAxis = axisKeys.map((ak, idx) => ({
    type: 'value',
    ...(idx === 0 && levelRange ? levelRange : {}),
    name: idx === 0 ? ak : ak,
    nameTextStyle: { color: '#909399', fontSize: 11 },
    position: idx === 0 ? 'left' : 'right',
    offset: idx > 1 ? 46 * (idx - 1) : 0,
    axisLine: { show: true, lineStyle: { color: '#dcdfe6' } },
    axisTick: { show: false },
    axisLabel: { color: '#909399', fontSize: 11 },
    splitLine: { show: idx === 0, lineStyle: { color: '#eef1f5' } }
  }))

  const seriesMeta = {}
  const series = elems.map((k, i) => {
    const def = ELEMENTS[k]
    const isBar = k === 'rain'
    const isCum = k === 'rainSum'
    const name = `${station.value.nm}-${def.name}`
    seriesMeta[name] = { unit: def.unit, digits: def.digits }
    const s = {
      name,
      type: isBar ? 'bar' : 'line',
      yAxisIndex: axisKeys.indexOf(axisKeyOf(k)),
      data: q.values[k],
      smooth: isBar ? false : 0.15,
      symbol: 'none',
      connectNulls: true,
      barMaxWidth: 10,
      lineStyle: { width: 2 },
      itemStyle: isBar ? { borderRadius: [2, 2, 0, 0] } : undefined,
      emphasis: { focus: 'series' },
      color: PALETTE[i % PALETTE.length]
    }
    if (!isBar) {
      s.lineStyle = { width: isCum ? 1.6 : 2, type: isCum ? 'dashed' : 'solid' }
    }
    if (tab.value === 'level' && k === 'level') {
      s.markLine = {
        silent: true,
        symbol: 'none',
        data: [
          {
            name: '警戒水位',
            yAxis: meta.value.wrz,
            lineStyle: { color: '#e6a23c', type: 'dashed', width: 1.2 },
            label: { formatter: `警戒 ${meta.value.wrz}m`, color: '#e6a23c', fontSize: 11, position: 'insideEndTop' }
          },
          {
            name: '保证水位',
            yAxis: meta.value.grz,
            lineStyle: { color: '#f56c6c', type: 'dashed', width: 1.2 },
            label: { formatter: `保证 ${meta.value.grz}m`, color: '#f56c6c', fontSize: 11, position: 'insideEndTop' }
          }
        ]
      }
    }
    return s
  })

  const showZoom = labels.length > 16
  return {
    animationDuration: 300,
    color: PALETTE,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: '#c0c4cc' } },
      formatter: (ps) => {
        if (!ps || !ps.length) return ''
        let html = `<div style="font-weight:600;margin-bottom:4px">${ps[0].axisValue}</div>`
        for (const p of ps) {
          const m = seriesMeta[p.seriesName]
          if (!m) continue
          const v = p.value == null || Number.isNaN(p.value) ? '—' : Number(p.value).toFixed(m.digits)
          html += `<div style="line-height:20px">${p.marker}${p.seriesName}：<b>${v}</b> ${m.unit}</div>`
        }
        return html
      }
    },
    legend: {
      type: 'scroll',
      top: 0,
      left: 0,
      right: 0,
      itemWidth: 14,
      itemHeight: 8,
      textStyle: { color: '#606266', fontSize: 12 }
    },
    grid: { left: 52, right: multi ? 90 : 24, top: 46, bottom: showZoom ? 58 : 24 },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: elems.includes('rain'),
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisTick: { show: false },
      axisLabel: { color: '#909399', fontSize: 11, hideOverlap: true }
    },
    yAxis,
    dataZoom: showZoom
      ? [
          { type: 'inside' },
          { type: 'slider', height: 16, bottom: 10, brushSelect: false, borderColor: 'transparent', backgroundColor: '#f2f4f7', fillerColor: 'rgba(1,125,228,.12)', handleSize: '100%' }
        ]
      : [],
    series
  }
})

/* ---------------- 明细表 ---------------- */
const page = ref(1)
const pageSize = ref(20)

const columns = computed(() => {
  const t = tab.value
  const cols = [{ key: 'time', title: '采集时间', min: 148 }]
  if (t === 'level') {
    cols.push({ key: 'level', title: '水位', unit: 'm', min: 96 })
  } else if (t === 'rain') {
    cols.push({ key: 'rain', title: '时段雨量', unit: 'mm', min: 106 })
  } else if (t === 'flow') {
    for (const k of activeElems.value) {
      cols.push({ key: k, title: ELEMENTS[k].name, unit: ELEMENTS[k].unit, min: 104 })
    }
  } else {
    cols.push({ key: 'voltage', title: 'RTU电压', unit: 'V', min: 110 })
  }
  return cols
})

const rows = computed(() => {
  const q = query.value
  return q.times.map((tm, i) => {
    const o = { time: fmtTime(tm) }
    for (const k of activeElems.value) o[k] = fmtVal(q.values[k][i], k)
    return o
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / pageSize.value)))
const pagedRows = computed(() => {
  const p = Math.min(page.value, totalPages.value)
  return rows.value.slice((p - 1) * pageSize.value, p * pageSize.value)
})

watch(
  [stationCode, tab, granSel, flowExtra, () => applied.value.start, () => applied.value.end],
  () => { page.value = 1 },
  { deep: true }
)
watch(pageSize, () => { page.value = 1 })

/* ---------------- 导出 ---------------- */
function exportCsv() {
  const header = columns.value.map((c) => (c.unit ? `${c.title}(${c.unit})` : c.title))
  const data = rows.value.map((r) => columns.value.map((c) => r[c.key]))
  const s = applied.value.start
  const e = applied.value.end
  const tag = `${pad2(new Date(s).getMonth() + 1)}${pad2(new Date(s).getDate())}-${pad2(new Date(e).getMonth() + 1)}${pad2(new Date(e).getDate())}`
  downloadCsv(`${station.value.nm}_${tabName.value}_${tag}.csv`, header, data)
}
</script>

<style scoped>
.hq {
  height: 100%;
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #f2f4f7;
  overflow: hidden;
}
.hq-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
}
.card {
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}
.page-head {
  flex: none;
  height: 40px;
  padding: 0 4px;
  display: flex;
  align-items: center;
}
.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2d3d;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ---- 查询条 ---- */
.bar { padding: 12px 14px; position: relative; z-index: 5; overflow: visible; }
.bar-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.bar-row2 { margin-top: 10px; padding-top: 10px; border-top: 1px solid #f0f2f5; }
.lbl { font-size: 13px; color: #606266; flex: none; }
.lbl-gran { margin-left: 8px; }
.bar-actions { margin-left: auto; display: inline-flex; align-items: center; gap: 8px; }
.seg { display: inline-flex; border: 1px solid #dcdfe6; border-radius: 6px; overflow: hidden; flex: none; }
.seg button {
  border: none;
  background: #fff;
  padding: 6px 9px;
  font-size: 13px;
  color: #606266;
  cursor: pointer;
  border-left: 1px solid #e4e7ed;
}
.seg button:first-child { border-left: none; }
.seg button:hover { color: #017de4; }
.seg button.on { background: #017de4; color: #fff; }
.tab-seg { overflow: visible; }
.tab-wrap { position: relative; display: inline-flex; }
.tab-pop {
  position: absolute;
  top: calc(100% + 5px);
  left: 0;
  z-index: 30;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  box-shadow: 0 4px 14px rgba(0, 0, 0, .12);
  padding: 6px 10px 8px;
  min-width: 150px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tab-pop::before { content: ''; position: absolute; top: -6px; left: 0; right: 0; height: 6px; }
.pop-ttl { font-size: 12px; color: #909399; padding: 2px 0 4px; }
.pop-item { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #606266; padding: 3px 0; cursor: pointer; white-space: nowrap; }
.pop-item input { accent-color: #017de4; }
.pop-item input:disabled + span { color: #909399; }
.dt-range { display: inline-flex; align-items: center; gap: 4px; }
.dt-range :deep(.el-date-editor.el-input) { width: 158px; }
.dt-range :deep(.el-input__wrapper) {
  height: 32px;
  border-radius: 6px;
  box-shadow: 0 0 0 1px #dcdfe6 inset;
  padding: 0 8px;
}
.dt-range :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px #017de4 inset; }
.dt-range :deep(.el-input__inner) { font-size: 12.5px; color: #303133; font-family: inherit; }
.dt-range .to { color: #909399; font-size: 12.5px; margin: 0 2px; }
.btn-q {
  height: 32px;
  padding: 0 16px;
  border: none;
  border-radius: 6px;
  background: #017de4;
  color: #fff;
  font-size: 13.5px;
  cursor: pointer;
}
.btn-q:hover { background: #0169c2; }
.gran-sel {
  height: 32px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  padding: 0 8px;
  font-size: 13px;
  color: #303133;
  background: #fff;
  outline: none;
  font-family: inherit;
}
.gran-sel:focus { border-color: #017de4; }
.bar :deep(.btn-exp) { height: 32px; padding: 0 14px; border: 1px solid #dcdfe6; border-radius: 6px; background: #fff; color: #606266; display: inline-flex; align-items: center; gap: 4px; font-size: 13px; cursor: pointer; }
.bar :deep(.btn-exp:hover) { color: #017de4; border-color: #a8d0f5; }

/* ---- 概览卡 ---- */
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
.stat { padding: 10px 14px; border-left: 3px solid #017de4; min-width: 0; overflow: hidden; }
.stat .s-lb { font-size: 12px; color: #909399; }
.stat .s-val { display: flex; align-items: baseline; gap: 5px; margin-top: 1px; }
.stat .s-val b { font-size: clamp(17px, 1.6vw, 20px); color: #303133; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1.25; white-space: nowrap; }
.stat .s-val .u { font-size: 12px; color: #909399; }
.stat .s-sub { font-size: 11.5px; color: #909399; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stat.danger { border-left-color: #f56c6c; }
.stat.danger .s-val b, .stat.danger .s-sub { color: #f56c6c; }
.stat.ok { border-left-color: #67c23a; }
.stat.ok .s-val b { color: #67c23a; }

/* ---- 图表 ---- */
.chart-card { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; padding-top: 6px; }
.sec-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px 4px;
}
.sec-head-tb { padding: 8px 14px; border-top: 1px solid #ebeef5; }
.sec-ttl { font-size: 13.5px; font-weight: 600; color: #303133; }
.sec-meta { font-size: 12px; color: #909399; }
.ch-box { flex: 1.2 1 0; min-height: 160px; }
.ch-empty { flex: 1.2 1 0; min-height: 160px; display: flex; align-items: center; justify-content: center; color: #909399; font-size: 13px; }

/* ---- 明细表 ---- */
.tb-wrap { flex: 1 1 0; min-height: 90px; overflow: auto; }
.dt { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.dt th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #f2f7fd;
  color: #35506a;
  font-weight: 600;
  text-align: center;
  padding: 7px 12px;
  border-bottom: 1px solid #dbe6f2;
  white-space: nowrap;
}
.dt th i { font-style: normal; font-weight: 400; color: #7c93a8; }
.dt td {
  padding: 6px 12px;
  border-bottom: 1px solid #f0f2f5;
  color: #303133;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.dt tbody tr:hover td { background: #f7fbff; }
.dt td.empty { text-align: center; color: #909399; padding: 24px; }
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 14px;
  border-top: 1px solid #ebeef5;
  flex: none;
}
.pg-info { font-size: 12px; color: #909399; }
.pg-right { display: flex; align-items: center; gap: 6px; }
.pg-lbl { font-size: 12px; color: #909399; }
.pg-right select { height: 24px; border: 1px solid #dcdfe6; border-radius: 4px; font-size: 12px; color: #606266; outline: none; }
.pager button {
  height: 26px;
  padding: 0 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
  color: #606266;
  font-size: 12px;
  cursor: pointer;
}
.pager button:hover:not(:disabled) { color: #017de4; border-color: #a8d0f5; }
.pager button:disabled { opacity: .45; cursor: not-allowed; }
</style>
