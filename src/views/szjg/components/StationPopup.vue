<template>
  <div v-if="modelValue && station" class="pop-mask" :class="{ absolute }" @click.self="close">
    <div class="pop">
      <div class="pop-hd">
        <div class="pop-title">
          <b>{{ station.nm }}</b>
          <span>{{ station.code }} · {{ station.riv }}</span>
        </div>
        <div class="pop-tags">
          <span class="cls" :class="clsKey(station.type)">{{ station.type }}</span>
          <span class="dot" :class="station.status === '在线' ? 'ok' : 'off'">{{ station.status }}</span>
          <button class="pop-x" type="button" title="关闭" @click="close">×</button>
        </div>
      </div>

      <div class="pop-tabs">
        <span v-for="t in POP_TABS" :key="t.k" :class="{ on: tab === t.k }" @click="tab = t.k">{{ t.n }}</span>
      </div>

      <div class="pop-body">
        <!-- 水质 -->
        <div v-if="tab === 'wq'" class="pop-comp">
          <div class="wq-proc-head">
            <div class="wq-proc-sel">
              <span
                v-for="p in WQ_PARAMS"
                :key="p.k"
                class="chip"
                :class="{ on: procParam === p.k }"
                @click="procParam = p.k"
              >{{ p.n }}</span>
            </div>
            <ViewToggle v-model="viewMode" style="margin-left:auto" />
          </div>

          <BarChart v-if="viewMode === 'chart'" :option="procOption" :height="330" />
          <div v-else class="pop-tb">
            <table class="gs-tb center">
              <thead><tr><th>日期</th><th>{{ curParam.n }}<template v-if="curParam.unit">（{{ curParam.unit }}）</template></th><th>类别</th></tr></thead>
              <tbody>
                <tr v-for="r in procList" :key="r.label">
                  <td>{{ r.label }}</td>
                  <td>{{ r.avg }}</td>
                  <td><span class="wq-badge sm" :class="'c' + r.cls">{{ WQ_CLASS_MAP[r.cls].n }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 水位 / 流量 / 雨量 -->
        <div v-else-if="tab === 'level' || tab === 'flow' || tab === 'rain'" class="pop-comp">
          <div class="wq-proc-head wq-proc-head--right">
            <ViewToggle v-model="viewMode" />
          </div>

          <BarChart v-if="viewMode === 'chart'" :option="hydOption(tab)" :height="330" />
          <div v-else class="pop-tb">
            <table class="gs-tb center">
              <thead><tr><th>时间</th><th>{{ HYD_META[tab].col }}</th></tr></thead>
              <tbody>
                <tr v-for="r in hydRows(tab)" :key="r.t">
                  <td>{{ r.t }}</td>
                  <td>{{ r.v }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 河道沿线 -->
        <div v-else class="pop-comp">
          <div class="wq-river-cond">
            <div class="wr-f">
              <label>河道</label>
              <select v-model="riverName">
                <option v-for="r in RIVERS" :key="r.n" :value="r.n">{{ r.n }}（{{ r.count }} 站）</option>
              </select>
            </div>
            <div class="wr-f">
              <label>监测指标</label>
              <select v-model="riverParam">
                <option v-for="p in WQ_PARAMS" :key="p.k" :value="p.k">{{ p.n }}<template v-if="p.unit">（{{ p.unit }}）</template></option>
              </select>
            </div>
            <div class="wr-f">
              <label>日期</label>
              <input v-model="riverDate" type="date" min="2024-01-01" max="2026-12-31" />
            </div>
            <button class="btn-ghost" type="button" style="height:28px" @click="riverKey++">查询</button>
            <ViewToggle v-model="viewMode" style="margin-left:auto" />
          </div>

          <BarChart v-if="viewMode === 'chart'" :option="riverOption" :height="330" />

          <div v-else class="pop-tb">
            <table class="gs-tb center">
              <thead>
                <tr>
                  <th>测站名称</th>
                  <th>监测时间</th>
                  <th>指标评价</th>
                  <th v-for="p in WQ_PARAMS" :key="p.k">{{ p.n }}<template v-if="p.unit"><br />（{{ p.unit }}）</template></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in riverRows" :key="r.st.code">
                  <td class="nm">{{ r.st.nm }}</td>
                  <td>{{ riverDate }} 08:00</td>
                  <td><span class="wq-badge sm" :class="'c' + r.overall">{{ WQ_CLASS_MAP[r.overall].n }}</span></td>
                  <td v-for="p in r.per" :key="p.k">{{ p.value }}</td>
                </tr>
                <tr v-if="!riverRows.length">
                  <td :colspan="3 + WQ_PARAMS.length" class="empty">该河道暂无自动监测断面</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import BarChart from '@/components/BarChart.vue'
import ViewToggle from './ViewToggle.vue'
import {
  WQ_STATIONS, WQ_PARAMS, WQ_CLASS_MAP,
  seriesOf, hyd24h, dailyValue, classify, classPieces, niceAxis, wqTextColor
} from '@/data/waterQuality'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  station: { type: Object, default: null },
  /** 弹窗遮罩相对定位（嵌在地图容器里时用），默认全屏 fixed */
  absolute: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'close'])

const EVAL = { y: 2026, m: 10 }
const POP_TABS = [
  { k: 'wq', n: '水质' },
  { k: 'level', n: '水位' },
  { k: 'flow', n: '流量' },
  { k: 'rain', n: '雨量' },
  { k: 'river', n: '河道沿线' }
]

const tab = ref('wq')
const procParam = ref('codmn')
const viewMode = ref('chart')

const HYD_META = {
  level: { title: '关联水文站水位过程', col: '水位（m）' },
  flow: { title: '关联水文站流量过程', col: '流量（m³/s）' },
  rain: { title: '关联水文站雨量过程', col: '雨量（mm）' }
}

function close() {
  emit('update:modelValue', false)
  emit('close')
}

// 换站点时回到默认页签
watch(() => props.station && props.station.code, () => { tab.value = 'wq' })

function hydRows(metric) {
  return props.station ? hyd24h(props.station, metric) : []
}

const curParam = computed(() => WQ_PARAMS.find((p) => p.k === procParam.value) || WQ_PARAMS[0])

/** 近 30 日序列（水质页签 曲线/表格 共用） */
const procList = computed(() => {
  if (!props.station) return []
  const days = []
  for (let d = 2; d <= 31; d++) days.push(`${EVAL.y}-10-${String(d).padStart(2, '0')}`)
  return seriesOf(props.station, procParam.value, 'day', days[0], days[days.length - 1])
})

const procOption = computed(() => {
  if (!props.station) return {}
  const list = procList.value
  const p = WQ_PARAMS.find((x) => x.k === procParam.value)
  const pc = classPieces(procParam.value, props.station.body)
  const clsColor = (c) => (WQ_CLASS_MAP[c] ? WQ_CLASS_MAP[c].color : '#909399')
  const avg = list.reduce((a, r) => a + r.avg, 0) / Math.max(1, list.length)
  const yAxisRange = niceAxis(list.map((r) => r.avg))

  const data = list.map((r, i) => {
    const showLabel = i % 3 === 0 || i === list.length - 1
    return {
      value: r.avg,
      label: showLabel
        ? {
            show: true,
            position: 'top',
            distance: 6,
            formatter: String(r.avg),
            color: wqTextColor(r.cls),
            fontSize: 10,
            fontWeight: 700,
            padding: [2, 5],
            borderRadius: 3,
            backgroundColor: clsColor(r.cls)
          }
        : { show: false }
    }
  })

  return {
    grid: { left: 52, right: 118, top: 36, bottom: 26 },
    visualMap: {
      type: 'piecewise',
      show: true,
      dimension: 0,
      orient: 'vertical',
      right: 4,
      top: 8,
      itemWidth: 12,
      itemHeight: 12,
      itemGap: 6,
      textStyle: { fontSize: 10.5, color: '#606266' },
      pieces: pc,
      outOfRange: { color: '#c0c4cc' }
    },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const r = list[ps[0].dataIndex]
        return `${r.label}<br/>${p.n}：<b>${r.avg}</b> ${p.unit}<br/>类别：${WQ_CLASS_MAP[r.cls].n}`
      }
    },
    xAxis: {
      type: 'category',
      data: list.map((r) => r.label.slice(5)),
      axisLabel: { fontSize: 11, color: '#606266', interval: 3 },
      axisLine: { lineStyle: { color: '#dfe6ee' } },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      name: p.unit,
      nameTextStyle: { fontSize: 11, color: '#606266' },
      min: yAxisRange.min,
      max: yAxisRange.max,
      interval: yAxisRange.interval,
      axisLabel: { fontSize: 11, color: '#606266', formatter: (v) => v.toFixed(2) },
      splitLine: { lineStyle: { color: '#eef2f6' } }
    },
    series: [{
      type: 'line',
      smooth: 0.3,
      symbol: 'circle',
      symbolSize: 5,
      data,
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { color: '#909399', type: 'dashed', width: 1.2 },
        label: { formatter: `平均线 ${avg.toFixed(2)}`, position: 'insideEndTop', color: '#7a8fa5', fontSize: 10.5 },
        data: [{ yAxis: Math.round(avg * 100) / 100 }]
      }
    }]
  }
})

function hydOption(metric) {
  if (!props.station) return {}
  const list = hyd24h(props.station, metric)
  const name = { level: '水位（m）', flow: '流量（m³/s）', rain: '雨量（mm）' }[metric]
  const isRain = metric === 'rain'
  return {
    grid: { left: 52, right: 16, top: 20, bottom: 26 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: list.map((r) => r.t), axisLabel: { fontSize: 11, color: '#606266', interval: 3 }, axisLine: { lineStyle: { color: '#dfe6ee' } }, axisTick: { show: false } },
    yAxis: { type: 'value', name: name.split('（')[1].replace('）', ''), nameTextStyle: { fontSize: 11, color: '#606266' }, axisLabel: { fontSize: 11, color: '#606266' }, splitLine: { lineStyle: { color: '#eef2f6' } } },
    series: [isRain
      ? { type: 'bar', data: list.map((r) => r.v), barMaxWidth: 8, itemStyle: { color: '#16b8b0' } }
      : { type: 'line', symbol: 'none', data: list.map((r) => r.v), lineStyle: { color: metric === 'level' ? '#017de4' : '#26a869', width: 1.8 } }]
  }
}

const clsKey = (t) => (t === '在线监测站' ? 'c-online' : 'c-manual')

/* ============ 河道沿线 ============ */
const RIVERS = (() => {
  const m = new Map()
  WQ_STATIONS.forEach((s) => {
    if (!m.has(s.riv)) m.set(s.riv, [])
    m.get(s.riv).push(s)
  })
  return [...m.entries()]
    .filter(([, list]) => list.length >= 2)
    .map(([n, list]) => ({ n, count: list.length }))
    .sort((a, b) => b.count - a.count)
})()

const riverName = ref(RIVERS.some((r) => r.n === '苏州河') ? '苏州河' : (RIVERS[0] ? RIVERS[0].n : ''))
const riverParam = ref('do')
const riverDate = ref(`${EVAL.y}-10-15`)
const riverKey = ref(0)

const riverStations = computed(() =>
  WQ_STATIONS.filter((s) => s.riv === riverName.value).sort((a, b) => a.lon - b.lon)
)

function dateParts(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''))
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : { y: EVAL.y, m: EVAL.m, d: 15 }
}

const riverRows = computed(() => {
  const { y, m, d } = dateParts(riverDate.value)
  return riverStations.value.map((st) => {
    const per = WQ_PARAMS.map((p) => {
      const v = dailyValue(st, p.k, y, m, d)
      return { k: p.k, n: p.n, unit: p.unit, value: v, cls: classify(p.k, v, st.body) }
    })
    return { st, per, overall: Math.max(...per.map((x) => x.cls)) }
  })
})

const riverOption = computed(() => {
  riverKey.value
  const list = riverRows.value
  const p = WQ_PARAMS.find((x) => x.k === riverParam.value)
  const pc = classPieces(riverParam.value, '河道')
  const marks = list.map((r) => {
    const item = r.per.find((x) => x.k === riverParam.value)
    return { v: item.value, cls: item.cls }
  })
  const vals = marks.map((x) => x.v)
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0
  const yAxisRange = niceAxis(vals.length ? vals : [0])
  return {
    grid: { left: 58, right: 118, top: 36, bottom: 46 },
    visualMap: {
      type: 'piecewise',
      show: true,
      dimension: 0,
      orient: 'vertical',
      right: 4,
      top: 8,
      itemWidth: 12,
      itemHeight: 12,
      itemGap: 6,
      textStyle: { fontSize: 10.5, color: '#606266' },
      pieces: pc
    },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const r = list[ps[0].dataIndex]
        const item = r.per.find((x) => x.k === riverParam.value)
        return `${r.st.nm}（${r.st.code}）<br/>${p.n}：<b>${item.value}</b> ${p.unit}<br/>类别：${WQ_CLASS_MAP[item.cls].n}`
      }
    },
    xAxis: {
      type: 'category',
      data: list.map((r) => r.st.nm),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfe6ee' } },
      axisLabel: { fontSize: 10.5, color: '#606266', interval: 0, rotate: list.length > 7 ? 22 : 0 }
    },
    yAxis: {
      type: 'value',
      name: `${p.n}（${p.unit || '—'}）`,
      nameTextStyle: { fontSize: 11, color: '#606266' },
      min: yAxisRange.min,
      max: yAxisRange.max,
      interval: yAxisRange.interval,
      axisLabel: { fontSize: 11, color: '#606266', formatter: (v) => v.toFixed(2) },
      splitLine: { lineStyle: { color: '#eef2f6' } }
    },
    series: [{
      type: 'line',
      smooth: 0.3,
      symbol: 'circle',
      symbolSize: 6,
      data: marks.map((x) => ({
        value: x.v,
        label: {
          show: true,
          position: 'top',
          distance: 6,
          formatter: String(x.v),
          color: wqTextColor(x.cls),
          fontSize: 10,
          fontWeight: 700,
          padding: [2, 5],
          borderRadius: 3,
          backgroundColor: WQ_CLASS_MAP[x.cls].color
        }
      })),
      markLine: {
        silent: true,
        symbol: 'none',
        lineStyle: { color: '#909399', type: 'dashed', width: 1.2 },
        label: { formatter: `平均线 ${avg.toFixed(2)}`, position: 'insideEndTop', color: '#7a8fa5', fontSize: 10.5 },
        data: [{ yAxis: Math.round(avg * 100) / 100 }]
      }
    }]
  }
})

/* ================= Esc 关闭 ================= */
function onKey(e) {
  if (e.key === 'Escape' && props.modelValue) close()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
/* 遮罩：默认全屏；嵌在地图容器里时用 absolute */
.pop-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .26);
}
.pop-mask.absolute { position: absolute; z-index: 30; }

.pop {
  width: 960px;
  height: 540px;
  max-width: 96%;
  max-height: 94%;
  background: #fff;
  border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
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

.wq-proc-head { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; min-height: 34px; }
.wq-proc-head .wq-proc-sel { margin-bottom: 0; }
.wq-proc-head--right { justify-content: flex-end; }
.wq-proc-sel { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
.chip { font-size: 11.5px; line-height: 22px; padding: 0 10px; border: 1px solid #d6dfe9; border-radius: 11px; color: #5b6b7b; cursor: pointer; background: #fff; }
.chip:hover { border-color: #017de4; color: #017de4; }
.chip.on { background: #017de4; border-color: #017de4; color: #fff; }

.gs-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.gs-tb th, .gs-tb td { border: 1px solid #edf1f6; padding: 5px 7px; }
.gs-tb th { background: #fafcfe; color: #7a8fa5; font-weight: 400; }
.gs-tb.center th, .gs-tb.center td { text-align: center; white-space: nowrap; }

.wq-river-cond { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 14px; margin-bottom: 6px; min-height: 34px; }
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

.btn-ghost { height: 30px; padding: 0 12px; border: 1px solid #017de4; border-radius: 3px; background: rgba(255,255,255,.96); color: #017de4; font-size: 13px; cursor: pointer; }
.btn-ghost:hover { background: #f2f8ff; }

.wq-badge { display: inline-block; min-width: 40px; text-align: center; font-size: 12px; line-height: 20px; padding: 0 8px; border-radius: 10px; color: #fff; }
.wq-badge.sm { min-width: 32px; font-size: 11px; line-height: 18px; padding: 0 6px; }
.wq-badge.c1 { background: #8AE6D2; color: #0F6E5C; }
.wq-badge.c2 { background: #3ED06B; }
.wq-badge.c3 { background: #2E9BE8; }
.wq-badge.c4 { background: #F4D03F; color: #6B5200; }
.wq-badge.c5 { background: #FB7D45; }
.wq-badge.c6 { background: #E8402F; }
</style>
