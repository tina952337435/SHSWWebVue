<template>
  <Teleport to="body">
  <div v-if="modelValue" class="fg-mask" @click.self="close">
    <div class="fg-pop" @click.stop>
      <div class="fg-hd">
        <div class="fg-tt">{{ group?.n || '边界' }}</div>
        <button class="fg-x" type="button" @click="close">×</button>
      </div>

      <div class="fg-cond">
        <div class="fld">
          <label>开始时间</label>
          <input v-model="start" type="date" />
        </div>
        <div class="fld">
          <label>结束时间</label>
          <input v-model="end" type="date" />
        </div>
        <button class="fg-query" type="button" @click="applyRange">查询</button>
        <div class="seg fg-right">
          <span :class="{ on: mode === 'sum' }" @click="mode = 'sum'">合计</span>
          <span :class="{ on: mode === 'pct' }" @click="mode = 'pct'">比例</span>
        </div>
      </div>

      <div class="fg-body">
        <div class="fg-chart">
          <BarChart v-if="rows.length" :option="chartOption" :height="250" />
          <div v-else class="empty">暂无数据</div>
        </div>

        <div v-if="rows.length" class="fg-sum">
          本次共 <b>{{ rows.length }}</b> 天，累计入水量 <b>{{ fmtW(totals.innW) }}</b> 万m³、日均水量
          <b>{{ fmtW(totals.innW / rows.length) }}</b> 万m³、日均流量
          <b>{{ fmtQ(totals.innQ / rows.length) }}</b> m³/s；累计出水量
          <b>{{ fmtW(totals.outW) }}</b> 万m³、日均水量
          <b>{{ fmtW(totals.outW / rows.length) }}</b> 万m³、日均流量
          <b>{{ fmtQ(totals.outQ / rows.length) }}</b> m³/s。
        </div>

        <div v-if="rows.length" class="fg-table">
          <table class="dt st">
            <thead>
              <tr>
                <th class="date-col" rowspan="2">日期</th>
                <th :colspan="2">累计</th>
                <th
                  v-for="(n, i) in names" :key="i"
                  :colspan="2" :title="fullNames[i]"
                >{{ n }}</th>
              </tr>
              <tr>
                <th class="num sub">出</th><th class="num sub">入</th>
                <template v-for="(n, i) in names" :key="i">
                  <th class="num sub">出</th><th class="num sub">入</th>
                </template>
              </tr>
            </thead>
            <tbody>
              <tr class="tot">
                <td>累计</td>
                <td class="num">{{ fmtW(totals.outW) }}</td>
                <td class="num">{{ fmtW(totals.innW) }}</td>
                <template v-for="(s, i) in totalsByStation" :key="i">
                  <td class="num out">{{ s.out ? fmtW(s.out) : '—' }}</td>
                  <td class="num in">{{ s.inn ? fmtW(s.inn) : '—' }}</td>
                </template>
              </tr>
              <tr v-for="r in rowsDesc" :key="r.label">
                <td>{{ r.label }}</td>
                <td class="num">{{ fmtW(r.outW) }}</td>
                <td class="num">{{ fmtW(r.innW) }}</td>
                <template v-for="(s, i) in r.stations" :key="i">
                  <td class="num out">{{ s.out ? fmtW(s.out) : '—' }}</td>
                  <td class="num in">{{ s.inn ? fmtW(s.inn) : '—' }}</td>
                </template>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import BarChart from '@/components/BarChart.vue'
import { IO_TREE, calcInOut } from '@/data/inOutFlow'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  group: { type: Object, default: null },
  defaultStart: { type: String, default: '' },
  defaultEnd: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const start = ref('')
const end = ref('')
const qStart = ref('')
const qEnd = ref('')
const mode = ref('sum')

function ymd(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

watch(() => props.modelValue, (v) => {
  if (!v) return
  let s = props.defaultStart || ''
  let e = props.defaultEnd || ''
  // 默认查询最近 7 天
  if (!s || !e || s === e) {
    if (!e) {
      const d = new Date()
      d.setDate(d.getDate() - 1)
      e = ymd(d)
    }
    const sd = new Date(`${e}T00:00:00`)
    sd.setDate(sd.getDate() - 6)
    s = ymd(sd)
  }
  start.value = s
  end.value = e
  qStart.value = s
  qEnd.value = e
  mode.value = 'sum'
})

function applyRange() {
  if (!start.value || !end.value) return
  const [s, e] = start.value <= end.value ? [start.value, end.value] : [end.value, start.value]
  qStart.value = s
  qEnd.value = e
}

const curGroup = computed(() => IO_TREE.find((x) => x.k === (props.group && props.group.k)) || null)
const fullNames = computed(() => (curGroup.value ? curGroup.value.children.map((c) => c.n) : []))
const names = computed(() => fullNames.value.map((n) => n.split('·').pop() || n))

/** 按天：分组出/入水量、各站出/入水量（万m³） */
const rows = computed(() => {
  const g = curGroup.value
  if (!g || !qStart.value || !qEnd.value) return []
  const res = calcInOut('day', qStart.value, qEnd.value, g.children.map((c) => c.k))
  return res.rows.map((r) => ({
    label: r.label,
    outW: r.out * 1e4,
    innW: r.inn * 1e4,
    outQ: (r.out * 1e8) / 86400,
    innQ: (r.inn * 1e8) / 86400,
    stations: r.stationOut.map((o, i) => ({
      out: o * 1e4,
      inn: (r.stationInn[i] || 0) * 1e4
    }))
  }))
})

const rowsDesc = computed(() => rows.value.slice().reverse())

const totals = computed(() => rows.value.reduce((a, r) => ({
  outW: a.outW + r.outW,
  innW: a.innW + r.innW,
  outQ: a.outQ + r.outQ,
  innQ: a.innQ + r.innQ
}), { outW: 0, innW: 0, outQ: 0, innQ: 0 }))

const totalsByStation = computed(() => names.value.map((_, i) => rows.value.reduce((a, r) => ({
  out: a.out + (r.stations[i] ? r.stations[i].out : 0),
  inn: a.inn + (r.stations[i] ? r.stations[i].inn : 0)
}), { out: 0, inn: 0 })))

const stationTotals = computed(() => names.value.map((n, i) => ({
  name: n,
  out: totalsByStation.value[i].out,
  inn: totalsByStation.value[i].inn
})))

function fmtNum(v, d) {
  if (!Number.isFinite(v)) return '—'
  return v.toLocaleString('zh-CN', { maximumFractionDigits: d })
}
const fmtW = (v) => fmtNum(v, 0)
const fmtQ = (v) => fmtNum(v, 1)

function monthDay(label) {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(label)
  return m ? `${Number(m[1])}月${Number(m[2])}日` : label
}

const BLUES = ['#3D85C6', '#5FA8E0', '#2E6DA4', '#7AC1E8', '#4A90C2', '#6FA8D6', '#9CC6EE', '#3A76A8', '#8CC0E4', '#5C8FB8', '#B9D9F0', '#7FA8C9']
const GREENS = ['#26A869', '#4FC58C', '#1F8A55', '#6FD3A6', '#3EB57C', '#8ADDBB', '#2C9A62', '#5FC596', '#A5E7CB', '#37A875', '#71CBA2', '#1E7A4D']

const chartOption = computed(() => {
  if (mode.value === 'pct') {
    const outData = stationTotals.value
      .filter((s) => s.out > 0)
      .map((s, i) => ({ name: s.name, value: +s.out.toFixed(0), itemStyle: { color: BLUES[i % BLUES.length] } }))
    const innData = stationTotals.value
      .filter((s) => s.inn > 0)
      .map((s, i) => ({ name: s.name, value: +s.inn.toFixed(0), itemStyle: { color: GREENS[i % GREENS.length] } }))
    return {
      title: [
        { text: '出水量', left: '25%', top: 2, textAlign: 'center', textStyle: { fontSize: 12, color: '#5b6b7b', fontWeight: 600 } },
        { text: '入水量', left: '75%', top: 2, textAlign: 'center', textStyle: { fontSize: 12, color: '#5b6b7b', fontWeight: 600 } }
      ],
      tooltip: {
        trigger: 'item',
        formatter: (p) => `${p.seriesName}<br/>${p.name}：<b>${p.value.toLocaleString('zh-CN')}</b> 万m³（${p.percent}%）`
      },
      series: [
        {
          name: '出水量', type: 'pie', center: ['25%', '56%'], radius: '66%',
          minShowLabelAngle: 4,
          label: { fontSize: 9, color: '#5b6b7b', formatter: '{b}\n{d}%' },
          labelLine: { length: 5, length2: 3 },
          itemStyle: { borderColor: '#fff', borderWidth: 1 },
          data: outData
        },
        {
          name: '入水量', type: 'pie', center: ['75%', '56%'], radius: '66%',
          minShowLabelAngle: 4,
          label: { fontSize: 9, color: '#5b6b7b', formatter: '{b}\n{d}%' },
          labelLine: { length: 5, length2: 3 },
          itemStyle: { borderColor: '#fff', borderWidth: 1 },
          data: innData
        }
      ]
    }
  }

  const list = rows.value
  return {
    grid: { left: 6, right: 12, top: 34, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (ps) => `${ps[0].name}<br/>${ps.map((p) => `${p.marker}${p.seriesName}：<b>${p.value}</b> 万m³`).join('<br/>')}`
    },
    legend: {
      top: 0, right: 8, itemWidth: 10, itemHeight: 10,
      textStyle: { fontSize: 12, color: '#5b6b7b' }
    },
    xAxis: {
      type: 'category', data: list.map((r) => monthDay(r.label)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#e2e8f0' } },
      axisLabel: { fontSize: 11, color: '#7d8b9a', interval: 0, rotate: list.length > 10 ? 35 : 0 }
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 11, color: '#9aa7b4' },
      splitLine: { lineStyle: { color: '#f0f3f7' } }
    },
    series: [
      {
        name: '出水量（万m³）',
        type: 'bar', barMaxWidth: 22,
        data: list.map((r) => +r.outW.toFixed(0)),
        itemStyle: { color: '#3D85C6', borderRadius: [2, 2, 0, 0] },
        label: { show: true, position: 'top', fontSize: 9, color: '#7d8b9a' }
      },
      {
        name: '入水量（万m³）',
        type: 'bar', barMaxWidth: 22,
        data: list.map((r) => +r.innW.toFixed(0)),
        itemStyle: { color: '#26A869', borderRadius: [2, 2, 0, 0] },
        label: { show: true, position: 'top', fontSize: 9, color: '#7d8b9a' }
      }
    ]
  }
})

function close() { emit('update:modelValue', false) }
</script>

<style scoped>
.fg-mask {
  position: fixed; inset: 0; z-index: 4000; display: flex; align-items: center; justify-content: center;
  padding: 20px; background: rgba(13, 35, 58, .4);
}
.fg-pop {
  width: min(1160px, 100%); height: min(800px, 100%); display: flex; flex-direction: column;
  background: #fff; border-radius: 10px; box-shadow: 0 24px 60px rgba(10, 35, 60, .4); overflow: hidden;
}
.fg-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  height: 60px; padding: 0 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8); color: #fff;
}
.fg-tt { font-size: 17px; font-weight: 700; letter-spacing: .3px; }
.fg-x {
  width: 28px; height: 28px; padding: 0; flex: none;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 50%;
  background: rgba(255, 255, 255, .12); color: #fff; font-size: 18px; line-height: 1; cursor: pointer;
}
.fg-x:hover { background: rgba(255, 255, 255, .28); }

.fg-cond {
  flex: none; display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
  padding: 10px 16px; border-bottom: 1px solid #ebeef5;
}
.fg-cond .fld { display: flex; align-items: center; gap: 7px; font-size: 13px; color: #5b6b7b; }
.fg-cond .fld input {
  height: 30px; padding: 0 8px; border: 1px solid #dfe5ec; border-radius: 6px;
  font-size: 13px; font-family: inherit; color: #303133; outline: none;
}
.fg-cond .fld input:focus { border-color: #017de4; }
.fg-query {
  height: 30px; padding: 0 18px; border: none; border-radius: 6px;
  background: #017de4; color: #fff; font-size: 13px; cursor: pointer;
  transition: background .15s;
}
.fg-query:hover { background: #0b6bb5; }
.fg-cond .seg { display: inline-flex; padding: 2px; border-radius: 8px; background: #eef2f7; border: 1px solid #e6ebf2; }
.fg-cond .seg span {
  min-width: 64px; height: 26px; display: flex; align-items: center; justify-content: center;
  font-size: 13px; color: #5b6b7b; border-radius: 6px; cursor: pointer; user-select: none;
}
.fg-cond .seg span.on { background: #fff; color: #017de4; font-weight: 600; box-shadow: 0 1px 4px rgba(23, 50, 74, .16); }
.fg-right { margin-left: auto; }

.fg-body {
  flex: 1; min-height: 0; display: flex; flex-direction: column;
  padding: 10px 16px 16px;
}
.fg-chart { flex: none; padding: 4px 0 0; }
.fg-sum { flex: none; padding: 4px 2px 10px; font-size: 13px; color: #5b6b7b; line-height: 1.8; }
.fg-sum b { color: #303133; font-weight: 700; }
.fg-table { flex: 1; min-height: 120px; border: 1px solid #ebeef5; border-radius: 5px; overflow: auto; }
.fg-table table.dt { width: 100%; font-size: 13px; }
.fg-table table.dt th, .fg-table table.dt td { padding: 7px 8px; white-space: nowrap; }
.fg-table .date-col { width: 110px; }
.fg-table th.sub { font-weight: 600; font-size: 12px; color: #7d8b9a; }
.fg-table thead tr:first-child th { position: sticky; top: 0; background: #f7f9fb; z-index: 2; }
.fg-table thead tr:nth-child(2) th { position: sticky; top: 31px; background: #f7f9fb; z-index: 2; }
.fg-table tr.tot td { background: #f3f8fe; font-weight: 700; color: #17324a; }
.fg-table td.out { color: #017de4; }
.fg-table td.in { color: #1f9d62; }
.empty { padding: 60px 0; text-align: center; color: #909399; font-size: 13px; }
</style>
