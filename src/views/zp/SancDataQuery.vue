<template>
  <div class="query">
    <!-- 页签 -->
    <div class="ewt-tabs">
      <span :class="{ on: view === 'stat' }" @click="view = 'stat'">统计</span>
      <span :class="{ on: view === 'raw' }" @click="view = 'raw'">原表数据</span>
    </div>

    <div class="q-cond">
      <h3>查询条件</h3>
      <div class="q-grid">
        <div class="q-fld">
          <div class="lb">年份区间</div>
          <div class="yr-sel">
            <select v-model.number="y0" @change="onYearChange">
              <option v-for="y in SANC_YEARS" :key="y" :value="y">{{ y }} 年</option>
            </select>
            <span class="arw">至</span>
            <select v-model.number="y1" @change="onYearChange">
              <option v-for="y in SANC_YEARS" :key="y" :value="y">{{ y }} 年</option>
            </select>
          </div>
        </div>
        <div v-if="view === 'stat'" class="q-fld">
          <div class="lb">统计指标</div>
          <div class="chk-grid">
            <label
              v-for="m in metrics"
              :key="m.k"
              class="chk"
              :class="{ on: metric === m.k }"
              @click="metric = m.k"
            >
              <span class="box"></span>{{ m.n }}<span class="u">{{ m.u }}</span>
            </label>
          </div>
        </div>
        <div v-if="view === 'raw'" class="q-fld">
          <div class="lb">表类型</div>
          <select v-model="rawType" class="raw-sel">
            <option v-for="t in RAW_TYPES" :key="t.k" :value="t.k">{{ t.n }}</option>
          </select>
          <span class="q-cond-gap"></span>
          <ExportButton @export="exportCsv" />
        </div>
      </div>
    </div>

    <div v-if="view === 'stat'" class="q-tabs">
      <button
        v-for="d in SANC_DIMS"
        :key="d.k"
        :class="{ on: dim === d.k }"
        @click="dim = d.k"
      >{{ d.n }}</button>
      <div class="q-tabs-ops"><ExportButton @export="exportCsv" /></div>
    </div>

    <!-- 原表数据：三调成果原始表格（表格自身所在容器滚动，表头吸顶） -->
    <div v-if="view === 'raw'" class="q-body raw-body">
      <table class="dt raw-tbl">
        <thead>
          <tr>
            <th v-for="c in rawTable.columns" :key="c.k" :class="c.cls" v-html="c.n"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in rawTable.rows" :key="i">
            <td v-for="c in rawTable.columns" :key="c.k" :class="c.cls">{{ r[c.k] }}</td>
          </tr>
          <tr v-if="!rawTable.rows.length">
            <td :colspan="rawTable.columns.length" class="empty">请选择年份区间</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="q-body">
      <div class="io-stats">
        <div class="io-stat"><div class="st-l">多年平均</div><div class="st-v">{{ fmt(st.avg) }}<span class="st-u">{{ unit }}</span></div></div>
        <div class="io-stat"><div class="st-l">最大</div><div class="st-v">{{ fmt(st.max) }}<span class="st-u">{{ unit }}</span></div><div class="st-d">{{ st.maxY }} 年</div></div>
        <div class="io-stat"><div class="st-l">最小</div><div class="st-v">{{ fmt(st.min) }}<span class="st-u">{{ unit }}</span></div><div class="st-d">{{ st.minY }} 年</div></div>
        <div class="io-stat"><div class="st-l">系列长度</div><div class="st-v">{{ ys.length }}<span class="st-u">年</span></div></div>
      </div>

      <div class="chart-box">
        <div class="ct">{{ chartTitle }}</div>
        <BarChart :option="chartOption" :height="300" />
      </div>

      <table class="dt" style="margin-top:10px">
        <thead>
          <tr v-if="dim === 'total'">
            <th style="width:60px">序号</th>
            <th>年份</th>
            <th class="num">{{ metricName }}（{{ unit }}）</th>
            <th class="num">较多年平均</th>
          </tr>
          <tr v-else>
            <th style="width:60px">序号</th>
            <th>{{ dimName }}</th>
            <th class="num">多年平均（{{ unit }}）</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="dim === 'total'">
            <tr v-for="(r, i) in totalRows" :key="r.year">
              <td class="muted">{{ i + 1 }}</td>
              <td>{{ r.year }}</td>
              <td class="num">{{ fmt(r.v) }}</td>
              <td class="num muted">{{ r.diff > 0 ? '+' : '' }}{{ fmt(r.diff) }}</td>
            </tr>
          </template>
          <template v-else>
            <tr v-for="(r, i) in partRows" :key="r.name">
              <td class="muted">{{ i + 1 }}</td>
              <td>{{ r.name }}</td>
              <td class="num">{{ fmt(r.avg) }}</td>
            </tr>
          </template>
        </tbody>
      </table>

      <div class="q-hint">三调数据（全国第三次水资源调查评价，1956—2016 年，正延长至 2025 年）为演示生成口径，正式建设导入三调成果表并建立数据血缘。</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import BarChart from '@/components/BarChart.vue'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import {
  SANC_YEARS, SANC_METRICS, SANC_DIMS, SANC_DIM_METRICS,
  decOf, valueOf, statsOf, partAvg
} from '@/data/sancData'

const y0 = ref(1956)
const y1 = ref(2016)
const metric = ref('p')
const dim = ref('total')

/** 当前维度可选的指标（行政分区 3 项、水资源分区 2 项） */
const metrics = computed(() => {
  const keys = SANC_DIM_METRICS[dim.value] || []
  return keys.map((k) => SANC_METRICS.find((x) => x.k === k)).filter(Boolean)
})

// 切维度时如果当前指标不适用，自动切到该维度第一个指标
watch(dim, () => {
  const keys = SANC_DIM_METRICS[dim.value] || []
  if (!keys.includes(metric.value) && keys.length) metric.value = keys[0]
})

const m = computed(() => SANC_METRICS.find((x) => x.k === metric.value))
const metricName = computed(() => (m.value ? m.value.n : ''))
const unit = computed(() => (m.value ? m.value.u : ''))
const dimName = computed(() => (SANC_DIMS.find((x) => x.k === dim.value) || {}).n || '')

function onYearChange() {
  if (y0.value > y1.value) { const t = y0.value; y0.value = y1.value; y1.value = t }
}

const ys = computed(() => {
  const a = []
  for (let y = y0.value; y <= y1.value; y++) if (SANC_YEARS.includes(y)) a.push(y)
  return a
})

/* ---------- 原表数据（三调成果原始表） ---------- */
const view = ref('stat')
const CITY_AREA = 6340.5 // 全市面积 km²

/** 可切换的原表类型（后续还会增加） */
const RAW_TYPES = [
  { k: 'precip', n: '流域年降水量和地表水资源量系列（按行政分区）' },
  { k: 'total', n: '流域水资源总量系列（按水资源分区）' },
  { k: 'feat', n: '流域年地表水资源量特征值（按水资源分区）' }
]
const rawType = ref('precip')

/** 水资源三级区及面积、占比（演示口径） */
const ZONE_META = [
  { l1: '长江区', l2: '太湖流域', l3: '黄浦江区', code: 'F120400', area: 4461.0, share: 0.72 },
  { l1: '长江区', l2: '太湖流域', l3: '杭嘉湖区', code: 'F120300', area: 500.0, share: 0.12 },
  { l1: '长江区', l2: '太湖流域', l3: '武阳区', code: 'F120200', area: 670.1, share: 0.10 },
  { l1: '长江区', l2: '长江口', l3: '通南及崇明岛诸河', code: 'F110300', area: 1164.5, share: 0.06 }
]

function h(key) {
  let x = 0
  for (let i = 0; i < key.length; i++) x = (x * 31 + key.charCodeAt(i)) >>> 0
  return (x % 1000) / 1000
}
const num = (v) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const int = (v) => Math.round(v).toLocaleString('en-US')

const rawTable = computed(() => {
  if (rawType.value === 'precip') {
    return {
      title: '附表 3-1-7b　省（自治区、直辖市）/流域年降水量和地表水资源量系列（按行政分区）',
      columns: [
        { k: 'pr', n: '省级行政区' }, { k: 'city', n: '地级行政区' },
        { k: 'adm', n: '县级行政区' }, { k: 'code', n: '县级行政区代码' },
        { k: 'l1', n: '水资源一级区' }, { k: 'l1c', n: '水资源一级区代码' },
        { k: 'area', n: '计算面积<br>(km²)', cls: 'num' }, { k: 'year', n: '年份', cls: 'num' },
        { k: 'p', n: '年降水量<br>(mm)', cls: 'num' }, { k: 'pWan', n: '年降水量<br>(万m³)', cls: 'num' },
        { k: 'sMm', n: '地表水资源量<br>(mm)', cls: 'num' }, { k: 'sWan', n: '地表水资源量<br>(万m³)', cls: 'num' },
        { k: 'unit', n: '填报单位' }
      ],
      rows: ys.value.map((y) => {
        const p = valueOf('p', y)
        const s = valueOf('s', y)
        return {
          pr: '上海市', city: '上海市', adm: '上海市区', code: '310100',
          l1: '长江区', l1c: 'F000000',
          area: CITY_AREA.toFixed(1), year: y,
          p, pWan: int(p * CITY_AREA * 0.1),
          // 亿m³ → mm：s×1e8 m³ ÷ (area×1e6 m²) × 1000
          sMm: ((s * 1e5) / CITY_AREA).toFixed(1), sWan: int(s * 10000),
          unit: '上海市'
        }
      })
    }
  }

  if (rawType.value === 'total') {
    const rows = []
    ys.value.forEach((y) => {
      const t = valueOf('t', y)
      const p = valueOf('p', y)
      ZONE_META.forEach((z) => {
        const zt = t * z.share * (0.9 + h(`${z.code}#${y}`) * 0.2)
        const s = zt * 0.86
        const g = zt * 0.2
        rows.push({
          l1: z.l1, l2: z.l2, l3: z.l3, code: z.code,
          area: z.area.toFixed(1), year: y,
          p: Math.round(p * (0.92 + h(`p${z.code}#${y}`) * 0.16)),
          s: num(s), g: num(g), tt: num(s + g * 0.3),
          unit: '上海市'
        })
      })
    })
    return {
      title: '附表 4-3-2a　省（自治区、直辖市）/流域水资源总量系列（按水资源分区）',
      columns: [
        { k: 'l1', n: '水资源一级区' }, { k: 'l2', n: '水资源二级区' },
        { k: 'l3', n: '水资源三级区' }, { k: 'code', n: '三级区代码' },
        { k: 'area', n: '计算面积<br>(km²)', cls: 'num' }, { k: 'year', n: '年份', cls: 'num' },
        { k: 'p', n: '年降水量<br>(mm)', cls: 'num' },
        { k: 's', n: '地表水资源量<br>(亿m³)', cls: 'num' },
        { k: 'g', n: '地下水资源量<br>(亿m³)', cls: 'num' },
        { k: 'tt', n: '水资源总量<br>(亿m³)', cls: 'num' },
        { k: 'unit', n: '填报单位' }
      ],
      rows
    }
  }

  // 特征值（按水资源分区）
  const st = statsOf('s', ys.value)
  const P = { p20: 1.55, p50: 0.95, p75: 0.70, p90: 0.55, p95: 0.46 }
  const rows = ZONE_META.map((z) => {
    const avg = st.avg * z.share * 10000 // 万m³
    const k = (m) => int(avg * m)
    return {
      l1: z.l1, l2: z.l2, l3: z.l3, code: z.code, area: z.area.toFixed(1),
      span: `${ys.value[0] || ''}—${ys.value[ys.value.length - 1] || ''}`,
      n: String(ys.value.length),
      avg: int(avg), cv: '0.50', cscv: '2.00',
      p20: k(P.p20), p50: k(P.p50), p75: k(P.p75), p90: k(P.p90), p95: k(P.p95),
      unit: '上海市'
    }
  })
  return {
    title: '附表 4-4-1a　省（自治区、直辖市）/流域年地表水资源量特征值（按水资源分区）',
    columns: [
      { k: 'l1', n: '水资源一级区' }, { k: 'l2', n: '水资源二级区' },
      { k: 'l3', n: '水资源三级区' }, { k: 'code', n: '三级区代码' },
      { k: 'area', n: '计算面积<br>(km²)', cls: 'num' },
      { k: 'span', n: '统计年限', cls: 'num' }, { k: 'n', n: '年数', cls: 'num' },
      { k: 'avg', n: '年均值<br>(万m³)', cls: 'num' },
      { k: 'cv', n: 'Cv', cls: 'num' }, { k: 'cscv', n: 'Cs/Cv', cls: 'num' },
      { k: 'p20', n: '20%', cls: 'num' }, { k: 'p50', n: '50%', cls: 'num' },
      { k: 'p75', n: '75%', cls: 'num' }, { k: 'p90', n: '90%', cls: 'num' },
      { k: 'p95', n: '95%', cls: 'num' },
      { k: 'unit', n: '填报单位' }
    ],
    rows
  }
})

const st = computed(() => statsOf(metric.value, ys.value))
const dec = computed(() => decOf(metric.value))
function fmt(v) { return v == null ? '—' : Number(v).toFixed(dec.value) }

const totalRows = computed(() =>
  ys.value.map((y) => ({ year: y, v: valueOf(metric.value, y), diff: valueOf(metric.value, y) - st.value.avg }))
)
const partRows = computed(() => partAvg(metric.value, ys.value, dim.value))

const chartTitle = computed(() =>
  dim.value === 'total'
    ? `${metricName.value}历年过程（${y0.value}—${y1.value}）`
    : `各${dimName.value}${metricName.value}多年平均`
)

const chartOption = computed(() => {
  if (dim.value === 'total') {
    const data = ys.value.map((y) => valueOf(metric.value, y))
    const avgVal = st.value.avg
    return {
      tooltip: { trigger: 'axis' },
      legend: { top: 0 },
      grid: { left: 66, right: 24, top: 44, bottom: 44 },
      xAxis: { type: 'category', data: ys.value.map(String), axisLabel: { hideOverlap: true, color: '#606266', fontSize: 11 } },
      yAxis: { type: 'value', name: unit.value, nameTextStyle: { fontSize: 11, color: '#909399' } },
      series: [
        {
          name: metricName.value,
          type: 'line',
          smooth: 0.15,
          showSymbol: false,
          lineStyle: { color: '#017de4', width: 2 },
          itemStyle: { color: '#017de4' },
          data
        },
        {
          name: '多年平均',
          type: 'line',
          data: ys.value.map(() => avgVal),
          symbol: 'none',
          lineStyle: { color: '#f59e0b', width: 2, type: 'dashed' },
          itemStyle: { color: '#f59e0b' }
        }
      ]
    }
  }
  const parts = partAvg(metric.value, ys.value, dim.value)
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 66, right: 24, top: 32, bottom: 44 },
    xAxis: { type: 'category', data: parts.map((p) => p.name), axisLabel: { interval: 0, color: '#606266' } },
    yAxis: { type: 'value', name: unit.value, nameTextStyle: { fontSize: 11, color: '#909399' } },
    series: [{ type: 'bar', data: parts.map((p) => p.avg), barMaxWidth: 42, itemStyle: { color: '#017de4' } }]
  }
})

function exportCsv() {
  if (view.value === 'raw') {
    const t = rawTable.value
    const head = t.columns.map((c) => c.n.replace(/<br>/g, ''))
    const lines = t.rows.map((r) => t.columns.map((c) => r[c.k]))
    downloadCsv(`三调数据_${RAW_TYPES.find((x) => x.k === rawType.value).n}.csv`, head, lines)
    return
  }
  const head = dim.value === 'total'
    ? ['序号', '年份', `${metricName.value}（${unit.value}）`, '较多年平均']
    : ['序号', dimName.value, `多年平均（${unit.value}）`]
  const lines = dim.value === 'total'
    ? totalRows.value.map((r, i) => [i + 1, r.year, fmt(r.v), (r.diff > 0 ? '+' : '') + fmt(r.diff)])
    : partRows.value.map((r, i) => [i + 1, r.name, fmt(r.avg)])
  downloadCsv(`三调数据查询_${metricName.value}_${dimName.value}.csv`, head, lines)
}
</script>

<style scoped>
/* 页签：统计 / 原表数据 */
.ewt-tabs {
  flex: none; display: flex; padding: 0 4px; margin-bottom: -1px;
  background: #fff; border: 1px solid var(--bnd); border-bottom: none;
  border-radius: 4px 4px 0 0;
}
.ewt-tabs span {
  padding: 11px 22px; font-size: 15px; font-weight: 700; color: var(--txt2);
  cursor: pointer; user-select: none; border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.ewt-tabs span:hover { color: #017de4; }
.ewt-tabs span.on { color: #017de4; border-bottom-color: #017de4; }

/* 原表视图：表类型下拉 + 导出（跟在查询条件同一行） */
.raw-sel {
  height: 30px; max-width: 420px; padding: 0 8px;
  border: 1px solid #dcdfe6; border-radius: 3px;
  font-size: 13.5px; font-family: inherit; color: #303133; background: #fff; outline: none; cursor: pointer;
}
.raw-sel:focus { border-color: #017de4; }
.q-cond-gap { width: 8px; flex: none; }

/* 原表：独立滚动容器 + 表头吸顶
   （sticky 必须在真正的滚动容器内生效，因此 .raw-body 不滚、.raw-scroll 滚） */
/* 表格所在容器本身就是滚动区：不留内边距，避免表头上方/右侧出现空隙 */
.raw-body { overflow: auto; padding: 0; min-height: 0; }
.raw-body::-webkit-scrollbar { width: 8px; height: 8px; }
.raw-tbl { width: 100%; border-collapse: separate; border-spacing: 0; }
.raw-tbl th {
  font-size: 12px; line-height: 1.4; white-space: normal;
  position: sticky; top: 0; z-index: 3; background: #f5f7fa;
  box-shadow: inset 0 -1px 0 #e4e7ed;
  padding: 8px 10px;
}
.raw-tbl td {
  font-size: 12.5px; padding: 7px 10px;
  border-bottom: 1px solid #f0f2f5;
}
.raw-tbl tbody tr:hover { background: #f5f9ff; }
</style>
