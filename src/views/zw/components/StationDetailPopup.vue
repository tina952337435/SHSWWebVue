<template>
  <div v-if="open && st" class="pop-mask" @click.self="$emit('close')">
    <div class="pop">
      <div class="pop-hd">
        <div class="pop-title"><b>{{ st.nm }}</b></div>
        <button class="pop-x" type="button" title="关闭" @click="$emit('close')">×</button>
      </div>

      <div class="pop-tabs">
        <span v-for="t in PANEL_TABS" :key="t.k" :class="{ on: tab === t.k }" @click="tab = t.k">{{ t.n }}</span>
      </div>

      <div class="pop-body">
        <div v-if="tab === 'base'" class="pop-comp">
          <BasicInformation :stcd="st.code" :stnm="st.nm" />
        </div>
        <div v-else-if="tab === 'syt'" class="pop-comp">
          <StationSketch :stcd="st.code" :stnm="st.nm" />
        </div>
        <div v-else-if="tab === 'hdm'" class="pop-comp">
          <HengDuanSWZ :stcd="st.code" :stnm="st.nm" />
        </div>
        <div v-else-if="tab === 'zdm'" class="pop-comp">
          <ZongDuanMianSWZ :stcd="st.code" :stnm="st.nm" />
        </div>
        <div v-else-if="tab === 'pano'" class="pop-comp pano-wrap">
          <iframe
            src="http://47.99.86.232:8052/#/720"
            title="720全景"
            frameborder="0"
            allowfullscreen
          ></iframe>
        </div>
        <div v-else-if="tab === 'live'" class="pop-comp pop-scroll">
          <div class="gs-cards">
            <div class="gc"><div class="k">当前水位</div><div class="v">{{ st.wrz != null ? st.wrz.toFixed(2) : '—' }}<small>m</small></div></div>
            <div class="gc"><div class="k">当前流速</div><div class="v">{{ st.q != null ? st.q.toFixed(2) : '—' }}<small>m³/s</small></div></div>
            <div class="gc"><div class="k">时段雨量</div><div class="v">{{ st.rain != null ? st.rain.toFixed(1) : '—' }}<small>mm</small></div></div>
          </div>
          <div class="gs-sec">{{ liveLabel }}（近 24 小时）</div>
          <BarChart :option="liveOption" :height="190" />
          <div class="gs-sec">设备在线状态</div>
          <div class="dev-list">
            <div v-for="d in devs" :key="d.devCode" class="dev-row">
              <span class="dev-n">{{ d.n }}</span>
              <span class="dev-m">{{ d.m }}</span>
              <span class="dev-s" :class="d.status === '正常' ? 'ok' : 'warn'">{{ d.status }}</span>
            </div>
          </div>
        </div>
        <div v-else-if="isProcTab" class="pop-comp proc-comp">
          <div class="proc-cond">
            <label>开始 <input v-model="proc.start" type="datetime-local" @change="onTimeChange('start')" /></label>
            <label>结束 <input v-model="proc.end" type="datetime-local" @change="onTimeChange('end')" /></label>
            <div class="sc-tabs proc-step">
              <span
                v-for="s in PROC_STEPS"
                :key="s.k"
                class="sc-item"
                :class="{ on: proc.step === s.k }"
                @click="setStep(s.k)"
              >{{ s.n }}</span>
            </div>
          </div>
          <BarChart v-if="procData" class="proc-chart" :option="procOption" :height="250" />
          <div v-else class="proc-empty">{{ procEmptyText }}</div>
          <div v-if="procData" class="proc-tb-wrap">
            <table class="gs-tb center proc-tb">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>{{ procMetric.s }}({{ procMetric.unit }})</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in procRows" :key="i">
                  <td>{{ r.t }}</td>
                  <td>{{ nf(r.v, procMetric.dec) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="procData" class="proc-foot">
            <span>
              均值 {{ nf(procData.stats.avg, procMetric.dec) }}　最大 {{ nf(procData.stats.max, procMetric.dec) }}　最小 {{ nf(procData.stats.min, procMetric.dec) }}　最新 {{ nf(procData.stats.last, procMetric.dec) }} {{ procMetric.unit }}
            </span>
          </div>
        </div>
        <div v-else-if="tab === 'video'" class="pop-comp pop-scroll">
          <div class="vid-grid">
            <div v-for="v in VIDEOS" :key="v" class="vid" @click="videoTip">
              <div class="vid-cam">实时视频</div>
              <div class="vid-nm">{{ st.nm }} · {{ v }}</div>
              <div class="vid-tm">{{ nowText }}</div>
            </div>
          </div>
        </div>
        <div v-else-if="tab === 'feat'" class="pop-comp pop-scroll">
          <div class="gs-cards">
            <div class="gc"><div class="k">历史最高水位</div><div class="v">{{ ext.zMax.v.toFixed(2) }}<small>m</small></div><div class="d">{{ ext.zMax.tm }}</div></div>
            <div class="gc"><div class="k">历史最大流速</div><div class="v">{{ ext.qMax.v.toFixed(1) }}<small>m³/s</small></div><div class="d">{{ ext.qMax.tm }}</div></div>
            <div class="gc"><div class="k">历史最低水位</div><div class="v">{{ ext.zMin.v.toFixed(2) }}<small>m</small></div><div class="d">{{ ext.zMin.tm }}</div></div>
          </div>
          <div class="gs-sec">近 5 年特征值</div>
          <table class="gs-tb center">
            <thead><tr><th>年份</th><th>最高水位(m)</th><th>最低水位(m)</th><th>最大流速(m³/s)</th></tr></thead>
            <tbody>
              <tr v-for="r in featRows" :key="r.year">
                <td>{{ r.year }}</td><td>{{ r.zMax.toFixed(2) }}</td><td>{{ r.zMin.toFixed(2) }}</td><td>{{ r.qMax.toFixed(1) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="pop-comp pop-scroll">
          <div class="gs-sec">设备台账</div>
          <table class="gs-tb center">
            <thead><tr><th>设备码</th><th>名称</th><th>型号</th><th>安装日期</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="d in devs" :key="d.devCode">
                <td>{{ d.devCode }}</td><td>{{ d.n }}</td><td>{{ d.m }}</td><td>{{ d.install }}</td>
                <td><span class="dev-s" :class="d.status === '正常' ? 'ok' : 'warn'">{{ d.status }}</span></td>
              </tr>
            </tbody>
          </table>
          <div class="gs-sec">最近巡检记录</div>
          <table class="gs-tb center">
            <thead><tr><th>巡检单号</th><th>日期</th><th>巡检人</th><th>结果</th></tr></thead>
            <tbody>
              <tr v-for="r in insps" :key="r.id">
                <td>{{ r.id }}</td><td>{{ r.tm }}</td><td>{{ r.man }}</td>
                <td><span class="dev-s" :class="r.result === '正常' ? 'ok' : 'warn'">{{ r.result }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { extremes, feat5y, deviceList, inspectHistory, last24h, hashStr } from '@/data/stationNetwork'
import BarChart from '@/components/BarChart.vue'
import BasicInformation from '@/views/danzhan/basicInformation.vue'
import StationSketch from '@/views/danzhan/shiyitu.vue'
import HengDuanSWZ from '@/views/danzhan/HengDuanSWZ.vue'
import ZongDuanMianSWZ from '@/views/danzhan/ZongDuanMianSWZ.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  st: { type: Object, default: null },
  defaultTab: { type: String, default: 'base' }
})
defineEmits(['close'])

const PANEL_TABS = [
  { k: 'zproc', n: '水位过程' },
  { k: 'rainproc', n: '降水过程' },
  { k: 'qproc', n: '流量过程' },
  { k: 'base', n: '基础信息' },
  { k: 'syt', n: '测站示意图' },
  { k: 'hdm', n: '横断面' },
  { k: 'zdm', n: '纵断面' },
  { k: 'pano', n: '720全景' },
  { k: 'live', n: '实时工况' },
  { k: 'video', n: '视频监控' },
  { k: 'feat', n: '特征值' },
  { k: 'dev', n: '设备与巡检' }
]
const tab = ref(props.defaultTab || 'base')
watch(() => props.st, () => { tab.value = props.defaultTab || 'base'; proc.step = '5min'; initProc() })
watch(() => props.open, (v) => { if (v) { tab.value = props.defaultTab || 'base'; proc.step = '5min'; initProc() } })

const ext = computed(() => (props.st ? extremes(props.st.code) : { zMax: { v: 0, tm: '' }, zMin: { v: 0, tm: '' }, qMax: { v: 0, tm: '' } }))
const featRows = computed(() => (props.st ? feat5y(props.st.code) : []))
const devs = computed(() => (props.st ? deviceList(props.st.code) : []))
const insps = computed(() => (props.st ? inspectHistory(props.st.code) : []))
const VIDEOS = ['站房全景', '观测场', '断面上游', '断面下游']
const nowText = (() => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
})()
function videoTip() { ElMessage.info('演示环境未接入视频流') }

const liveLabel = computed(() => {
  const m = props.st ? props.st.main : ''
  if (m === '雨量') return '逐小时雨量'
  if (m === '潮位') return '潮位过程'
  if (m === '地下水') return '地下水位过程'
  return '水位过程'
})
const liveSeries = computed(() => {
  if (!props.st) return []
  const rows = last24h(props.st.code)
  if (props.st.main === '雨量') {
    return rows.map((r, i) => ({ t: r.t, v: Number(((Math.sin(i / 2.4) + 1) * 0.6).toFixed(1)) }))
  }
  if (props.st.main === '地下水') {
    return rows.map((r) => ({ t: r.t, v: Number((r.v - 0.3).toFixed(2)) }))
  }
  return rows
})
const liveOption = computed(() => ({
  grid: { left: 44, right: 12, top: 16, bottom: 24 },
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    data: liveSeries.value.map((r) => r.t),
    axisLabel: { fontSize: 10, interval: 5 },
    axisLine: { lineStyle: { color: '#dfe6ee' } },
    axisTick: { show: false }
  },
  yAxis: {
    type: 'value',
    name: props.st && props.st.main === '雨量' ? 'mm' : 'm',
    nameTextStyle: { fontSize: 10, color: '#8a9aab' },
    axisLabel: { fontSize: 10, color: '#8a9aab' },
    splitLine: { lineStyle: { color: '#eef2f6' } }
  },
  series: [{
    type: 'line',
    smooth: true,
    symbol: 'none',
    data: liveSeries.value.map((r) => r.v),
    lineStyle: { color: '#017de4', width: 1.8 },
    areaStyle: { color: 'rgba(1,125,228,.12)' }
  }]
}))

/* ================= 水位过程 / 降水过程 / 流量过程 ================= */
const PROC_STEPS = [
  { k: '5min', n: '5分钟', step: 5 * 60 * 1000, maxDays: 7 },
  { k: 'day', n: '日均', step: 24 * 60 * 60 * 1000, maxDays: 365 * 5 }
]
const PROC_METRICS = {
  zproc: { k: 'z', s: '水位', unit: 'm', color: '#017de4', dec: 2 },
  rainproc: { k: 'rain', s: '降水', unit: 'mm', color: '#16b8b0', dec: 1 },
  qproc: { k: 'q', s: '流量', unit: 'm³/s', color: '#26a869', dec: 2 }
}
const isProcTab = computed(() => ['zproc', 'rainproc', 'qproc'].includes(tab.value))
const procMetric = computed(() => PROC_METRICS[tab.value] || PROC_METRICS.zproc)
const proc = reactive({ step: '5min', start: '', end: '' })

function p2(v) { return String(v).padStart(2, '0') }
function toInput(d) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`
}
function initProc() {
  const e = new Date()
  e.setSeconds(0, 0)
  e.setMinutes(Math.floor(e.getMinutes() / 5) * 5)
  proc.end = toInput(e)
  proc.start = toInput(new Date(e.getTime() - 24 * 3600 * 1000))
}
initProc()
function nf(v, d = 2) { return v == null || isNaN(v) ? '—' : Number(v).toFixed(d) }

const procStep = computed(() => PROC_STEPS.find((s) => s.k === proc.step) || PROC_STEPS[0])
const procSpan = computed(() => {
  const s = new Date(proc.start).getTime()
  const e = new Date(proc.end).getTime()
  if (isNaN(s) || isNaN(e) || e <= s) return null
  return { s, e }
})
const procEmptyText = computed(() => {
  if (procMetric.value.k === 'q' && props.st && props.st.q == null) return '该测站暂无流量监测数据'
  return '请选择有效的起止时间'
})

function rng(seed) {
  let s = seed >>> 0
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
}
const procData = computed(() => {
  const st = props.st
  const span = procSpan.value
  const m = procMetric.value
  if (!st || !span) return null
  if (m.k === 'q' && st.q == null) return null
  const cfg = procStep.value
  const count = Math.min(Math.floor((span.e - span.s) / cfg.step) + 1, 2100)
  const salt = hashStr(String(st.code || st.nm))
  const rand = rng(salt)
  const isDay = cfg.k === 'day'
  const tidal = !isDay && /长江|黄浦江|苏州河|吴淞江|蕴藻浜|淀浦河/.test(st.riv || '')
  const phase = rand() * Math.PI * 2
  const phase2 = rand() * Math.PI * 2
  const amp5 = m.k === 'z' ? 0.05 + rand() * 0.08 : 0.08 + rand() * 0.07
  const tide5 = m.k === 'z'
    ? (tidal ? 0.18 + rand() * 0.35 : 0.02 + rand() * 0.03)
    : (tidal ? 0.05 + rand() * 0.05 : 0.015)
  const noise5 = m.k === 'z' ? 0.008 + rand() * 0.01 : 0.012 + rand() * 0.012

  const pts = []
  let prevF = null
  for (let i = 0; i < count; i++) {
    const hoursBefore = ((count - 1 - i) * cfg.step) / 3600000
    const t = new Date(span.e - hoursBefore * 3600000)
    let f
    if (isDay) {
      f = (m.k === 'z' ? 0.12 : 0.10) * Math.sin((hoursBefore / (24 * 11)) * Math.PI * 2 + phase)
        + (m.k === 'z' ? 0.08 : 0.06) * Math.sin((hoursBefore / (24 * 29)) * Math.PI * 2 + phase2)
        + (rand() - 0.5) * (m.k === 'z' ? 0.04 : 0.03)
    } else {
      f = amp5 * Math.sin((hoursBefore / 24) * Math.PI * 2 + phase)
        + tide5 * Math.sin((hoursBefore / 12.42) * Math.PI * 2 + phase2)
        + (rand() - 0.5) * 2 * noise5
      f = prevF == null ? f : f * 0.55 + prevF * 0.45
      prevF = f
    }
    pts.push({ t, f })
  }

  let vals
  if (m.k === 'rain') {
    const rateOf = (ms) => {
      const hr = Math.floor(ms / 3600000)
      const r = rng(hashStr(`rain:${salt}:${hr}`))()
      return r > 0.92 ? Math.pow((r - 0.92) / 0.08, 2) * 12 : 0
    }
    if (isDay) {
      vals = pts.map(({ t }) => {
        const dayStart = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime()
        let sum = 0
        for (let h = 0; h < 24; h++) sum += rateOf(dayStart + h * 3600000)
        return sum
      })
    } else {
      vals = pts.map(({ t }) => {
        const rate = rateOf(t.getTime())
        const jitter = 0.55 + rng(hashStr(`rainp:${salt}:${t.getTime()}`))() * 0.9
        return rate * (cfg.step / 3600000) * jitter
      })
    }
  } else {
    const base = m.k === 'z'
      ? (st.wrz != null ? Number(st.wrz) - 0.3 : (st.z != null ? st.z : 2.2))
      : Number(st.q)
    const lastF = pts[pts.length - 1].f
    vals = pts.map((p) => (m.k === 'z' ? base + (p.f - lastF) : base * (1 + p.f - lastF)))
  }

  const sum = vals.reduce((a, b) => a + b, 0)
  const multiDay = span.e - span.s > 2 * 864e5
  const sameYear = new Date(span.s).getFullYear() === new Date(span.e).getFullYear()
  const labels = pts.map(({ t }) => {
    const md = `${p2(t.getMonth() + 1)}-${p2(t.getDate())}`
    if (isDay) return sameYear ? md : `${t.getFullYear()}-${md}`
    return multiDay ? `${md} ${p2(t.getHours())}:${p2(t.getMinutes())}` : `${p2(t.getHours())}:${p2(t.getMinutes())}`
  })
  const times = pts.map(({ t }) => isDay
    ? `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`
    : `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`)
  return { labels, times, vals, stats: { avg: sum / vals.length, max: Math.max(...vals), min: Math.min(...vals), last: vals[vals.length - 1] } }
})

const procRows = computed(() => {
  const d = procData.value
  if (!d) return []
  const out = []
  for (let i = d.vals.length - 1; i >= 0 && out.length < 500; i--) out.push({ t: d.times[i], v: d.vals[i] })
  return out
})

function niceStep(raw) {
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const n = raw / mag
  const k = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10
  return k * mag
}
function flowAxis(vals, allowNeg = true) {
  let lo = Math.min(...vals)
  let hi = Math.max(...vals)
  if (!isFinite(lo) || !isFinite(hi)) return { min: 0, max: 1, interval: 0.2, dec: 1 }
  if (!allowNeg) lo = Math.max(0, lo)
  if (hi - lo < 1e-6) {
    const d = Math.max(Math.abs(hi) * 0.2, allowNeg ? Math.abs(lo) * 0.05 : 0.5, 0.5)
    if (allowNeg) lo -= d
    hi += d
  }
  const pad = (hi - lo) * 0.12
  if (allowNeg) { lo -= pad; hi += pad } else { lo = Math.max(0, lo - pad); hi += pad }
  const step = niceStep((hi - lo) / 4)
  const dec = step >= 1 ? 0 : step >= 0.1 ? 1 : 2
  return {
    min: allowNeg ? Math.floor(lo / step) * step : Math.max(0, Math.floor(lo / step) * step),
    max: Math.ceil(hi / step) * step,
    interval: step,
    dec
  }
}
function hexA(hex, a) {
  const v = parseInt(String(hex).slice(1), 16)
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`
}

const procOption = computed(() => {
  const d = procData.value
  if (!d) return {}
  const m = procMetric.value
  const ax = flowAxis(d.vals, m.k === 'q')
  const hasNeg = m.k === 'q' && ax.min < 0
  const c = m.color
  const maxI = d.vals.indexOf(Math.max(...d.vals))
  const minI = d.vals.indexOf(Math.min(...d.vals))
  const markPoint = m.k === 'rain'
    ? undefined
    : {
        symbol: 'pin',
        symbolSize: 40,
        itemStyle: { color: c },
        label: {
          show: true, position: 'inside', offset: [0, -7],
          color: '#fff', fontSize: 11, fontWeight: 700
        },
        data: [
          { name: '最大', xAxis: maxI, yAxis: d.vals[maxI], value: nf(d.vals[maxI], m.dec) },
          { name: '最小', xAxis: minI, yAxis: d.vals[minI], value: nf(d.vals[minI], m.dec) }
        ]
      }
  return {
    animationDuration: 400,
    grid: { left: 56, right: 18, top: 40, bottom: 32 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: 'rgba(1,125,228,.45)', type: 'dashed' } },
      formatter: (arr) => `${arr[0].axisValue}<br/>${m.s}：<b>${nf(arr[0].value, m.dec)}</b> ${m.unit}`
    },
    xAxis: {
      type: 'category',
      boundaryGap: m.k === 'rain',
      data: d.labels,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { fontSize: 11, color: '#606266', margin: 10, hideOverlap: true }
    },
    yAxis: {
      type: 'value',
      min: ax.min,
      max: ax.max,
      interval: ax.interval,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#606266', formatter: (v) => Number(v).toFixed(ax.dec) },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: [
      m.k === 'rain'
        ? { type: 'bar', barMaxWidth: procStep.value.k === 'day' ? 16 : 6, itemStyle: { color: c, borderRadius: [2, 2, 0, 0] }, data: d.vals }
        : {
            type: 'line',
            smooth: 0.3,
            showSymbol: false,
            symbolSize: 5,
            lineStyle: { width: 2, color: c },
            itemStyle: { color: c },
            areaStyle: {
              color: {
                type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [{ offset: 0, color: hexA(c, 0.22) }, { offset: 1, color: hexA(c, 0.02) }]
              }
            },
            markLine: hasNeg
              ? { silent: true, symbol: 'none', label: { show: false }, lineStyle: { color: '#c0c4cc', type: 'dashed', width: 1 }, data: [{ yAxis: 0 }] }
              : undefined,
            markPoint,
            data: d.vals
          }
    ]
  }
})

function setStep(k) {
  if (proc.step === k) return
  proc.step = k
  const cfg = PROC_STEPS.find((s) => s.k === k) || PROC_STEPS[0]
  let s = new Date(proc.start).getTime()
  const e = new Date(proc.end).getTime()
  if (isNaN(s) || isNaN(e)) return
  if (k === 'day' && e - s < 7 * 864e5) s = e - 30 * 864e5
  if (e - s > cfg.maxDays * 864e5) s = e - cfg.maxDays * 864e5
  proc.start = toInput(new Date(s))
}
function onTimeChange(which) {
  const cfg = procStep.value
  const maxSpan = cfg.maxDays * 864e5
  let s = new Date(proc.start).getTime()
  let e = new Date(proc.end).getTime()
  if (isNaN(s) || isNaN(e)) return
  if (which === 'start') {
    if (s >= e) e = s + cfg.step
    if (e - s > maxSpan) e = s + maxSpan
    proc.end = toInput(new Date(e))
  } else {
    if (e <= s) s = e - cfg.step
    if (e - s > maxSpan) s = e - maxSpan
    proc.start = toInput(new Date(s))
  }
}
</script>

<style scoped>
.pop-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .3);
}
.pop {
  width: 1020px;
  max-width: 96%;
  height: 720px;
  max-height: 92vh;
  background: #fff;
  border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.pop-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
  color: #fff;
  flex: none;
}
.pop-title b { font-size: 17px; font-weight: 700; color: #fff; }
.pop-x {
  width: 28px;
  height: 28px;
  padding: 0;
  flex: none;
  border: 1px solid rgba(255, 255, 255, .5);
  border-radius: 50%;
  background: rgba(255, 255, 255, .12);
  color: #fff;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  margin-left: 4px;
}
.pop-x:hover { background: rgba(255, 255, 255, .28); }
.pop-tabs { display: flex; flex-wrap: wrap; gap: 2px; padding: 0 18px; border-bottom: 1px solid #eef2f6; flex: none; }
.pop-tabs span { padding: 8px 11px 7px; font-size: 13px; color: #5b6b7b; cursor: pointer; border-bottom: 2px solid transparent; white-space: nowrap; }
.pop-tabs span:hover { color: #017de4; }
.pop-tabs span.on { color: #017de4; border-bottom-color: #017de4; font-weight: 700; }
.pop-body { flex: 1; overflow: hidden; padding: 0; }
.pop-comp { height: 100%; padding: 12px 18px 18px; box-sizing: border-box; overflow: hidden; }
.pano-wrap { padding: 0; background: #0e1a26; }
.pano-wrap iframe { width: 100%; height: 100%; border: 0; display: block; }
.pop-scroll { overflow: auto; }
.gs-sec { font-size: 12.5px; font-weight: 700; color: #245c85; margin: 12px 0 6px; padding-left: 7px; border-left: 3px solid #017de4; }
.gs-sec:first-child { margin-top: 0; }
.gs-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.gs-tb th, .gs-tb td { border: 1px solid #edf1f6; padding: 5px 7px; text-align: left; vertical-align: top; }
.gs-tb th { background: #fafcfe; color: #7a8fa5; font-weight: 400; white-space: nowrap; width: 96px; }
.gs-tb.center th, .gs-tb.center td { text-align: center; white-space: nowrap; }
.gs-tb.center th { width: auto; }
.gs-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.gc { border: 1px solid #e8eef5; border-radius: 4px; padding: 8px 9px; background: #fbfdff; }
.gc .k { font-size: 11px; color: #8a9aab; }
.gc .v { font-size: 19px; font-weight: 700; color: #17324a; line-height: 1.4; }
.gc .v small { font-size: 10.5px; font-weight: 400; color: #93a4b5; margin-left: 2px; }
.gc .d { font-size: 10.5px; color: #93a4b5; }
.dev-list { border: 1px solid #eef2f6; border-radius: 4px; overflow: hidden; }
.dev-row { display: flex; align-items: center; gap: 8px; padding: 6px 9px; font-size: 12.5px; border-bottom: 1px solid #f2f5f9; }
.dev-row:last-child { border-bottom: none; }
.dev-n { color: #17324a; }
.dev-m { color: #93a4b5; font-size: 11.5px; }
.dev-s { margin-left: auto; font-size: 11px; padding: 1px 6px; border-radius: 2px; }
.dev-s.ok { color: #26a869; background: #eef8f2; }
.dev-s.warn { color: #b8860b; background: #fdf8e8; }
.vid-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.vid {
  position: relative;
  aspect-ratio: 4 / 3;
  background: linear-gradient(135deg, #dfe7ef, #eef3f8 55%, #dae3ec);
  border: 1px solid #d5dfe9;
  border-radius: 3px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #6b7c8f;
}
.vid:hover { border-color: #017de4; }
.vid .vid-cam { position: absolute; left: 6px; top: 5px; font-size: 10px; color: #fff; background: rgba(1,125,228,.75); padding: 1px 5px; border-radius: 2px; }
.vid .vid-nm { font-size: 12px; }
.vid .vid-tm { font-size: 10px; color: #93a4b5; margin-top: 4px; }

/* 过程数据表 */
.proc-comp { display: flex; flex-direction: column; overflow: hidden; }
.proc-comp .proc-cond { flex: none; }
.proc-chart { flex: none; }
.proc-tb-wrap {
  flex: 1;
  min-height: 0;
  margin-top: 8px;
  overflow: auto;
  border: 1px solid #edf1f6;
  border-radius: 4px;
}
.proc-comp .proc-foot { flex: none; }
.proc-tb { font-size: 12.5px; }
.proc-tb th {
  position: sticky; top: 0; z-index: 1;
  background: #fafcfe;
  color: #7a8fa5;
  font-weight: 600;
}
.proc-tb td { font-variant-numeric: tabular-nums; }
</style>
