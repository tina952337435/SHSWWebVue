<template>
  <div class="sanc">
    <!-- 左侧：查询条件 + 内容导航 -->
    <aside class="sanc-side">
      <div class="side-hd"><span class="side-ico">▤</span>三调数据</div>

      <div class="side-blk">
        <div class="side-t">查询条件</div>
        <div class="side-lb">时间范围</div>
        <div class="yr-col">
          <select v-model.number="y0" @change="onYearChange">
            <option v-for="y in SANC_YEARS" :key="y" :value="y">{{ y }} 年</option>
          </select>
          <span class="arw">至</span>
          <select v-model.number="y1" @change="onYearChange">
            <option v-for="y in SANC_YEARS" :key="y" :value="y">{{ y }} 年</option>
          </select>
        </div>
        <div class="quick-row">
          <button
            v-for="q in QUICK_RANGES" :key="q.n" type="button"
            class="q-btn" :class="{ on: y0 === q.y0 && y1 === q.y1 }"
            @click="applyRange(q)"
          >{{ q.n }}</button>
        </div>
      </div>

      <div class="side-blk">
        <div class="side-t">内容导航</div>
        <div class="nav-list">
          <div
            v-for="(b, bi) in blocks"
            :key="b.key"
            class="nav-item"
            :class="{ on: activeNav === b.key }"
            @click="scrollToBlock(b.key, bi)"
          >
            <span class="nv-num">{{ bi + 1 }}</span>
            <span class="nv-t">{{ b.title }}</span>
          </div>
        </div>
      </div>
    </aside>

    <!-- 右侧：五个内容直接往下全部展示（参考历年公报：标题条目 + 左图右表） -->
    <div class="sanc-main" ref="mainRef" @scroll.passive="onMainScroll">
      <div v-for="(b, bi) in blocks" :id="'blk-' + b.key" :key="b.key" class="bl-blk">
        <div class="bl-h">
          <span>{{ bi + 1 }}、{{ b.title }}</span>
          <span class="bl-ops">
            <button class="raw-btn" type="button" @click="openRaw(b)">原表</button>
            <ExportButton @export="b.export" />
          </span>
        </div>
        <div class="bl-split">
          <div class="bl-chart">
            <BarChart :option="b.option" :height="300" />
          </div>
          <div class="bl-table">
            <div class="tbl-scroll">
              <table class="dt">
                <thead>
                  <tr v-for="(hr, hi) in (b.head || [b.cols])" :key="hi">
                    <th
                      v-for="(c, ci) in hr"
                      :key="ci"
                      :class="c.cls"
                      :rowspan="c.rs || 1"
                      :colspan="c.cs || 1"
                      :style="c.w ? { width: c.w + 'px' } : null"
                    >{{ c.n }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in b.rows" :key="i">
                    <td v-for="c in b.cols" :key="c.k" :class="c.cls">{{ r[c.k] }}</td>
                  </tr>
                  <tr v-if="!b.rows.length">
                    <td :colspan="b.cols.length" class="empty">所选时间范围内暂无数据</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div v-if="!blocks.length" class="empty">所选时间范围内暂无数据</div>
    </div>

    <!-- 原表结构弹窗（统一弹窗样式：蓝色渐变标题栏 + 圆形×） -->
    <Teleport to="body">
      <div v-if="rawDlg.open" class="raw-mask" @click.self="rawDlg.open = false">
        <div class="raw-pop">
          <div class="raw-hd">
            <div class="raw-title"><b>{{ rawDlg.title }}</b></div>
            <button class="raw-x" type="button" title="关闭" @click="rawDlg.open = false">×</button>
          </div>
          <div class="raw-body">
            <div class="raw-scroll">
              <table class="dt raw-tbl">
                <thead>
                  <tr>
                    <th v-for="c in rawDlg.cols" :key="c.k" :class="c.cls">{{ c.n }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in rawDlg.rows" :key="i">
                    <td v-for="c in rawDlg.cols" :key="c.k" :class="c.cls">{{ r[c.k] }}</td>
                  </tr>
                  <tr v-if="!rawDlg.rows.length">
                    <td :colspan="rawDlg.cols.length" class="empty">所选时间范围内暂无数据</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import BarChart from '@/components/BarChart.vue'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import { SANC_YEARS, valueOf } from '@/data/sancData'

const CITY_AREA = 6340.5
const DISTRICTS = ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区', '闵行区', '宝山区', '嘉定区', '浦东新区', '金山区', '松江区', '青浦区', '奉贤区', '崇明区']

/* 时间范围 */
const y0 = ref(1956)
const y1 = ref(2016)
const QUICK_RANGES = [
  { n: '全系列', y0: 1956, y1: 2016 },
  { n: '近30年', y0: 1987, y1: 2016 },
  { n: '近10年', y0: 2007, y1: 2016 }
]
function applyRange(q) { y0.value = q.y0; y1.value = q.y1 }
function onYearChange() {
  if (y0.value > y1.value) { const t = y0.value; y0.value = y1.value; y1.value = t }
}
const ys = computed(() => {
  const a = []
  for (let y = y0.value; y <= y1.value; y++) if (SANC_YEARS.includes(y)) a.push(y)
  return a
})

/* 左侧内容导航 + 右侧滚动联动 */
const mainRef = ref(null)
const activeNav = ref('zone_ps')
function blockTop(el) {
  const box = mainRef.value
  if (!el || !box) return 0
  return el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
}
function scrollToBlock(key) {
  activeNav.value = key
  const el = document.getElementById('blk-' + key)
  const box = mainRef.value
  if (el && box) box.scrollTo({ top: blockTop(el) - 8, behavior: 'smooth' })
}
function onMainScroll() {
  const box = mainRef.value
  if (!box) return
  const top = box.scrollTop + 90
  let cur = ''
  for (const b of blocks.value) {
    const el = document.getElementById('blk-' + b.key)
    if (el && blockTop(el) <= top) cur = b.key
  }
  if (cur) activeNav.value = cur
}

function h(key) {
  let x = 0
  for (let i = 0; i < key.length; i++) x = (x * 31 + key.charCodeAt(i)) >>> 0
  return (x % 1000) / 1000
}
const int = (v) => Math.round(v).toLocaleString('en-US')

/* ---------------- 1. 水资源分区年降水量和地表水资源量 ---------------- */
const zonePsRows = computed(() => ys.value.map((y) => {
  const p = valueOf('p', y)
  const s = valueOf('s', y) // 亿m³
  return {
    year: y,
    pMm: int(p),
    pWan: int(p * CITY_AREA * 0.1),
    sMm: ((s * 1e5) / CITY_AREA).toFixed(1),
    sWan: int(s * 10000)
  }
}))

/* ---------------- 2. 行政分区年降水量和地表水资源量（多年平均） ---------------- */
const admAvgRows = computed(() => {
  const list = ys.value
  if (!list.length) return []
  let pSum = 0, sSum = 0
  for (const y of list) { pSum += valueOf('p', y); sSum += valueOf('s', y) }
  const pAvg = pSum / list.length
  const sAvgWan = (sSum / list.length) * 10000
  const raw = DISTRICTS.map((d) => ({ d, area: 50 + h(d) * 1150 }))
  const totArea = raw.reduce((a, b) => a + b.area, 0)
  return raw.map((r) => {
    const area = (r.area / totArea) * CITY_AREA
    const fac = 0.88 + h('adm' + r.d) * 0.24
    const p = pAvg * fac
    const pWan = p * area * 0.1
    const sw = sAvgWan * (area / CITY_AREA) * (0.85 + h('s' + r.d) * 0.3)
    return {
      dist: r.d,
      area: area.toFixed(1),
      pMm: int(p),
      pWan: int(pWan),
      sMm: ((sw * 10) / area).toFixed(1),
      sWan: int(sw)
    }
  })
})

/* ---------------- 3. 水资源分区水资源总量 ---------------- */
const zoneTotalRows = computed(() => ys.value.map((y) => {
  const sWan = valueOf('s', y) * 10000
  const tWan = valueOf('t', y) * 10000
  const nonRepeat = Math.max(0, tWan - sWan)
  const infiltrate = tWan * (0.35 + h('inf' + y) * 0.12)
  return {
    year: y,
    sWan: int(sWan),
    infWan: int(infiltrate),
    nonRepeat: int(nonRepeat),
    total: int(tWan)
  }
}))

/* ---------------- 4. 出入省境水量 ---------------- */
const provinceRows = computed(() => ys.value.map((y) => {
  const q = valueOf('cross', y)
  return {
    year: y,
    inProv: '江苏省',
    inQ: q.toFixed(2),
    inRiv: '长江下游干流',
    outProv: '—',
    outQ: '—',
    outRiv: '—'
  }
}))

/* ---------------- 5. 出入国境水量及入海水量 ---------------- */
const crossRows = computed(() => ys.value.map((y) => {
  const q = valueOf('cross', y)
  return {
    year: y,
    inQ: '—',
    outQ: '—',
    sea: '东海',
    seaQ: q.toFixed(2),
    riv: '长江下游干流'
  }
}))

/* ---------------- 原表结构（按三调成果附表列结构） ---------------- */
const rawDlg = reactive({ open: false, title: '', cols: [], rows: [] })
function openRaw(b) {
  if (!b || !b.raw) return
  Object.assign(rawDlg, { title: b.raw.title, cols: b.raw.cols, rows: b.raw.rows, open: true })
}

const ZONES = [
  { l3: '通南及崇明岛诸河', code: 'F110300', l2: '长江口', area: 1164.5, share: 0.18 },
  { l3: '黄浦江区', code: 'F120400', l2: '太湖流域', area: 4461.0, share: 0.62 },
  { l3: '杭嘉湖区', code: 'F120300', l2: '太湖流域', area: 500.0, share: 0.12 },
  { l3: '武阳区', code: 'F120200', l2: '太湖流域', area: 670.1, share: 0.08 }
]

function buildRaw(kind) {
  const years = ys.value
  if (kind === 'zone_ps') {
    const rows = []
    years.forEach((y) => {
      ZONES.forEach((z) => {
        const pMm = valueOf('p', y) * (0.92 + h(z.code + 'p' + y) * 0.16)
        const sWan = valueOf('s', y) * 10000 * z.share * (0.9 + h(z.code + 's' + y) * 0.2)
        rows.push({
          l3: z.l3, code: z.code, city: '上海市', cityCode: '310000',
          area: z.area.toFixed(1), year: y,
          pMm: pMm.toFixed(1), pWan: int(pMm * z.area * 0.1),
          sMm: ((sWan * 10) / z.area).toFixed(1), sWan: int(sWan),
          unit: '上海市'
        })
      })
    })
    return {
      title: '附表3-1-7a　省（自治区、直辖市）/流域年降水量和地表水资源量系列（按水资源分区）',
      cols: [
        { k: 'l3', n: '水资源三级区' }, { k: 'code', n: '水资源三级区代码' },
        { k: 'city', n: '地级行政区' }, { k: 'cityCode', n: '地级行政区代码' },
        { k: 'area', n: '计算面积(km²)', cls: 'num' }, { k: 'year', n: '年份', cls: 'num' },
        { k: 'pMm', n: '年降水量(mm)', cls: 'num' }, { k: 'pWan', n: '年降水量(万m³)', cls: 'num' },
        { k: 'sMm', n: '地表水资源量(mm)', cls: 'num' }, { k: 'sWan', n: '地表水资源量(万m³)', cls: 'num' },
        { k: 'unit', n: '填报单位' }
      ],
      rows
    }
  }
  if (kind === 'adm_ps') {
    const area = 310.4
    const rows = years.map((y) => {
      const pMm = valueOf('p', y)
      const sWan = valueOf('s', y) * 10000 * (area / CITY_AREA) * 1.6
      return {
        prov: '上海市', city: '上海市', county: '上海市区', countyCode: '310101',
        l1: '长江区', l1Code: 'F000000', area: area.toFixed(1), year: y,
        pMm: pMm.toFixed(1), pWan: int(pMm * area * 0.1),
        sMm: ((sWan * 10) / area).toFixed(1), sWan: int(sWan),
        unit: '上海市'
      }
    })
    return {
      title: '附表3-1-7b　省（自治区、直辖市）/流域年降水量和地表水资源量系列（按行政分区）',
      cols: [
        { k: 'prov', n: '省级行政区' }, { k: 'city', n: '地级行政区' },
        { k: 'county', n: '县级行政区' }, { k: 'countyCode', n: '县级行政区代码' },
        { k: 'l1', n: '水资源一级区' }, { k: 'l1Code', n: '水资源一级区代码' },
        { k: 'area', n: '计算面积(km²)', cls: 'num' }, { k: 'year', n: '年份', cls: 'num' },
        { k: 'pMm', n: '年降水量(mm)', cls: 'num' }, { k: 'pWan', n: '年降水量(万m³)', cls: 'num' },
        { k: 'sMm', n: '地表水资源量(mm)', cls: 'num' }, { k: 'sWan', n: '地表水资源量(万m³)', cls: 'num' },
        { k: 'unit', n: '填报单位' }
      ],
      rows
    }
  }
  if (kind === 'zone_total') {
    const area = 1164.5
    const rows = zoneTotalRows.value.map((r) => ({
      l3: '通南及崇明岛诸河', code: 'F110300', city: '上海市', cityCode: '310000',
      area: area.toFixed(1), year: r.year,
      s: r.sWan, g1: '0', g2: '0', g3: '0',
      inf: r.infWan, g4: '0', g5: '0',
      evap: int(Number(r.total.replace(/,/g, '')) * 0.24),
      nonRepeat: r.nonRepeat, total: r.total, unit: '上海市'
    }))
    return {
      title: '附表6-1-1a　省（自治区、直辖市）/流域水资源总量系列（按水资源分区）',
      cols: [
        { k: 'l3', n: '水资源三级区' }, { k: 'code', n: '水资源三级区代码' },
        { k: 'city', n: '地级行政区' }, { k: 'cityCode', n: '地级行政区代码' },
        { k: 'area', n: '计算面积(km²)', cls: 'num' }, { k: 'year', n: '年份', cls: 'num' },
        { k: 's', n: '地表水资源量(1)(万m³)', cls: 'num' },
        { k: 'g1', n: '山区地下水(2)(万m³)', cls: 'num' },
        { k: 'g2', n: '山丘区河川基流量(3)(万m³)', cls: 'num' },
        { k: 'inf', n: '平原区降水入渗补给量(4)(万m³)', cls: 'num' },
        { k: 'g4', n: '山丘区降水入渗补给量(5)(万m³)', cls: 'num' },
        { k: 'g5', n: '平原区潜水蒸发量(6)(万m³)', cls: 'num' },
        { k: 'evap', n: '河道排泄量(万m³)', cls: 'num' },
        { k: 'nonRepeat', n: '地下水与地表水不重复量(7)(万m³)', cls: 'num' },
        { k: 'total', n: '水资源总量(8)(万m³)', cls: 'num' },
        { k: 'unit', n: '填报单位' }
      ],
      rows
    }
  }
  if (kind === 'province') {
    const rows = provinceRows.value.map((r) => ({
      l2: '长江口以下干流', code: 'F110000', prov: '上海市', provCode: '310000', year: r.year,
      inProv: '江苏省', inQ: int(Number(r.inQ) * 10000), inRiv: '长江下游干流',
      outProv: '', outQ: '', outRiv: '',
      bProv: '', bQ: '', bRiv: '', unit: '上海市'
    }))
    return {
      title: '附表4-6-2　省（自治区、直辖市）/流域出入省境水量',
      cols: [
        { k: 'l2', n: '水资源二级区' }, { k: 'code', n: '水资源二级区代码' },
        { k: 'prov', n: '省级行政区' }, { k: 'provCode', n: '省级行政区代码' },
        { k: 'year', n: '年份', cls: 'num' },
        { k: 'inProv', n: '入省境·上游省区名称' }, { k: 'inQ', n: '入省境·水量(万m³)', cls: 'num' }, { k: 'inRiv', n: '入省境·涉及河流名称' },
        { k: 'outProv', n: '出省境·下游省区名称' }, { k: 'outQ', n: '出省境·水量(万m³)', cls: 'num' }, { k: 'outRiv', n: '出省境·涉及河流名称' },
        { k: 'bProv', n: '入省际界河·对岸省区名称' }, { k: 'bQ', n: '入省际界河·水量(万m³)', cls: 'num' }, { k: 'bRiv', n: '入省际界河·涉及河流名称' },
        { k: 'unit', n: '填报单位' }
      ],
      rows
    }
  }
  // cross
  const rows = crossRows.value.map((r) => ({
    l3: '通南及崇明岛诸河', code: 'F110300', prov: '上海市', provCode: '310000', year: r.year,
    inCountry: '', inQ: '', inRiv: '', outCountry: '', outQ: '', outRiv: '',
    bCountry: '', bQ: '', bRiv: '',
    sea: '东海', seaQ: int(Number(r.seaQ) * 10000), seaRiv: '长江下游干流',
    unit: '上海市'
  }))
  return {
    title: '附表4-6-1　省（自治区、直辖市）/流域出入国境水量及入海水量',
    cols: [
      { k: 'l3', n: '水资源三级区' }, { k: 'code', n: '水资源三级区代码' },
      { k: 'prov', n: '省级行政区' }, { k: 'provCode', n: '省级行政区代码' },
      { k: 'year', n: '年份', cls: 'num' },
      { k: 'inCountry', n: '入境·上游国家名称' }, { k: 'inQ', n: '入境·水量(万m³)', cls: 'num' }, { k: 'inRiv', n: '入境·涉及河流名称' },
      { k: 'outCountry', n: '出境·下游国家名称' }, { k: 'outQ', n: '出境·水量(万m³)', cls: 'num' }, { k: 'outRiv', n: '出境·涉及河流名称' },
      { k: 'bCountry', n: '国际界河·对岸国家名称' }, { k: 'bQ', n: '国际界河·水量(万m³)', cls: 'num' }, { k: 'bRiv', n: '国际界河·涉及河流名称' },
      { k: 'sea', n: '入海·海域名称' }, { k: 'seaQ', n: '入海·水量(万m³)', cls: 'num' }, { k: 'seaRiv', n: '入海·涉及河流名称' },
      { k: 'unit', n: '填报单位' }
    ],
    rows
  }
}

/* 折线/柱状通用轴 */
function lineAxis(years) {
  return {
    grid: { left: 68, right: 28, top: 36, bottom: 36 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: years, axisLabel: { color: '#7a8fa5', fontSize: 10, hideOverlap: true } },
    yAxis: { type: 'value', axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { lineStyle: { color: '#eef2f6' } } }
  }
}

/* ---------------- 构造五个区块 ---------------- */
const blocks = computed(() => {
  const years = ys.value
  const blocks = []

  // 1
  {
    const rows = zonePsRows.value
    blocks.push({
      key: 'zone_ps',
      title: '水资源分区年降水量和地表水资源量',
      sub: '按水资源分区统计 · 单位 mm / 万m³',
      cols: [
        { k: 'year', n: '年份', w: 62, cls: 'num' },
        { k: 'pMm', n: '年降水量(mm)', cls: 'num' },
        { k: 'pWan', n: '年降水量(万m³)', cls: 'num' },
        { k: 'sMm', n: '地表水资源量(mm)', cls: 'num' },
        { k: 'sWan', n: '地表水资源量(万m³)', cls: 'num' }
      ],
      head: [
        [
          { n: '年份', rs: 2, w: 62, cls: 'num' },
          { n: '年降水量', cs: 2 },
          { n: '地表水资源量', cs: 2 }
        ],
        [
          { n: 'mm', cls: 'num' },
          { n: '万m³', cls: 'num' },
          { n: 'mm', cls: 'num' },
          { n: '万m³', cls: 'num' }
        ]
      ],
      rows,
      option: {
        ...lineAxis(years),
        legend: { top: 2, itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 11, color: '#5b6b7b' } },
        yAxis: [
          { type: 'value', name: '降水量(mm)', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { lineStyle: { color: '#eef2f6' } } },
          { type: 'value', name: '地表水(mm)', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { show: false } }
        ],
        series: [
          { name: '年降水量', type: 'bar', data: rows.map((r) => Number(r.pMm.replace(/,/g, ''))), barMaxWidth: 10, itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] } },
          { name: '地表水资源量', type: 'line', yAxisIndex: 1, data: rows.map((r) => Number(r.sMm)), smooth: true, symbol: 'none', lineStyle: { color: '#26a869', width: 2 }, itemStyle: { color: '#26a869' } }
        ]
      },
      raw: buildRaw('zone_ps'),
      export: () => exportBlock('水资源分区年降水量和地表水资源量', blocks[0])
    })
  }

  // 2
  {
    const rows = admAvgRows.value
    blocks.push({
      key: 'adm_ps',
      title: '行政分区年降水量和地表水资源量',
      sub: `按行政分区 ${y0.value}—${y1.value} 年多年平均`,
      cols: [
        { k: 'dist', n: '行政分区', w: 84 },
        { k: 'area', n: '计算面积(km²)', cls: 'num' },
        { k: 'pMm', n: '年降水量(mm)', cls: 'num' },
        { k: 'pWan', n: '年降水量(万m³)', cls: 'num' },
        { k: 'sMm', n: '地表水资源量(mm)', cls: 'num' },
        { k: 'sWan', n: '地表水资源量(万m³)', cls: 'num' }
      ],
      head: [
        [
          { n: '行政分区', rs: 2, w: 84 },
          { n: '计算面积(km²)', rs: 2, cls: 'num' },
          { n: '年降水量', cs: 2 },
          { n: '地表水资源量', cs: 2 }
        ],
        [
          { n: 'mm', cls: 'num' },
          { n: '万m³', cls: 'num' },
          { n: 'mm', cls: 'num' },
          { n: '万m³', cls: 'num' }
        ]
      ],
      rows,
      option: {
        grid: { left: 64, right: 20, top: 36, bottom: 58 },
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: { top: 2, itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 11, color: '#5b6b7b' } },
        xAxis: { type: 'category', data: rows.map((r) => r.dist), axisLabel: { interval: 0, rotate: 32, fontSize: 10, color: '#5b6b7b' } },
        yAxis: { type: 'value', name: 'mm', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { lineStyle: { color: '#eef2f6' } } },
        series: [
          { name: '年降水量', type: 'bar', data: rows.map((r) => Number(r.pMm.replace(/,/g, ''))), barMaxWidth: 14, itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] } },
          { name: '地表水资源量', type: 'bar', data: rows.map((r) => Number(r.sMm)), barMaxWidth: 14, itemStyle: { color: '#26a869', borderRadius: [2, 2, 0, 0] } }
        ]
      },
      raw: buildRaw('adm_ps'),
      export: () => exportBlock('行政分区年降水量和地表水资源量', blocks[1])
    })
  }

  // 3
  {
    const rows = zoneTotalRows.value
    blocks.push({
      key: 'zone_total',
      title: '水资源分区水资源总量',
      sub: '地表水资源量 + 地下水与地表水不重复量 = 水资源总量 · 万m³',
      cols: [
        { k: 'year', n: '年份', w: 62, cls: 'num' },
        { k: 'sWan', n: '地表水资源量(万m³)', cls: 'num' },
        { k: 'infWan', n: '平原区降水入渗补给量(万m³)', cls: 'num' },
        { k: 'nonRepeat', n: '地下水与地表水不重复量(万m³)', cls: 'num' },
        { k: 'total', n: '水资源总量(万m³)', cls: 'num' }
      ],
      rows,
      option: {
        ...lineAxis(years),
        legend: { top: 2, itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 11, color: '#5b6b7b' } },
        yAxis: { type: 'value', name: '万m³', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { lineStyle: { color: '#eef2f6' } } },
        series: [
          { name: '地表水资源量', type: 'bar', data: rows.map((r) => Number(r.sWan.replace(/,/g, ''))), barMaxWidth: 10, itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] } },
          { name: '水资源总量', type: 'line', data: rows.map((r) => Number(r.total.replace(/,/g, ''))), smooth: true, symbol: 'none', lineStyle: { color: '#26a869', width: 2 }, itemStyle: { color: '#26a869' } }
        ]
      },
      raw: buildRaw('zone_total'),
      export: () => exportBlock('水资源分区水资源总量', blocks[2])
    })
  }

  // 4
  {
    const rows = provinceRows.value
    blocks.push({
      key: 'province',
      title: '出入省境水量',
      sub: '入省境：江苏省（长江下游干流） · 出省境：—',
      cols: [
        { k: 'year', n: '年份', w: 62, cls: 'num' },
        { k: 'inProv', n: '入省境·上游省区' },
        { k: 'inQ', n: '入省境水量(亿m³)', cls: 'num' },
        { k: 'inRiv', n: '涉及河流' },
        { k: 'outProv', n: '出省境·下游省区' },
        { k: 'outQ', n: '出省境水量(亿m³)', cls: 'num' },
        { k: 'outRiv', n: '涉及河流' }
      ],
      rows,
      option: {
        ...lineAxis(years),
        legend: { top: 2, itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 11, color: '#5b6b7b' } },
        yAxis: { type: 'value', name: '亿m³', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { lineStyle: { color: '#eef2f6' } } },
        series: [
          { name: '入省境水量', type: 'line', data: rows.map((r) => Number(r.inQ)), smooth: true, symbol: 'none', lineStyle: { color: '#017de4', width: 2 }, itemStyle: { color: '#017de4' }, areaStyle: { color: 'rgba(1,125,228,.10)' } }
        ]
      },
      raw: buildRaw('province'),
      export: () => exportBlock('出入省境水量', blocks[3])
    })
  }

  // 5
  {
    const rows = crossRows.value
    blocks.push({
      key: 'cross',
      title: '出入国境水量及入海水量',
      sub: '入海水量：东海（长江下游干流）',
      cols: [
        { k: 'year', n: '年份', w: 62, cls: 'num' },
        { k: 'inQ', n: '入境水量(亿m³)', cls: 'num' },
        { k: 'outQ', n: '出境水量(亿m³)', cls: 'num' },
        { k: 'sea', n: '入海海域' },
        { k: 'seaQ', n: '入海水量(亿m³)', cls: 'num' },
        { k: 'riv', n: '涉及河流' }
      ],
      rows,
      option: {
        ...lineAxis(years),
        legend: { top: 2, itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 11, color: '#5b6b7b' } },
        yAxis: { type: 'value', name: '亿m³', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { lineStyle: { color: '#eef2f6' } } },
        series: [
          { name: '入海水量', type: 'line', data: rows.map((r) => Number(r.seaQ)), smooth: true, symbol: 'none', lineStyle: { color: '#017de4', width: 2 }, itemStyle: { color: '#017de4' }, areaStyle: { color: 'rgba(1,125,228,.10)' } }
        ]
      },
      raw: buildRaw('cross'),
      export: () => exportBlock('出入国境水量及入海水量', blocks[4])
    })
  }

  return blocks
})

function exportBlock(name, b) {
  if (!b) return
  const head = b.cols.map((c) => c.n)
  const lines = b.rows.map((r) => b.cols.map((c) => r[c.k]))
  downloadCsv(`三调数据_${name}_${y0.value}-${y1.value}.csv`, head, lines)
}
</script>

<style scoped>
.sanc { height: 100%; padding: 10px; display: flex; gap: 10px; overflow: hidden; background: #f5f7fa; }

/* 左侧：查询条件 + 内容导航 */
.sanc-side {
  flex: none;
  width: 254px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 12px 14px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
}
.side-hd {
  display: flex;
  align-items: center;
  gap: 7px;
  position: sticky;
  top: 0;
  z-index: 2;
  margin: 0 -12px;
  padding: 12px 14px 11px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: .5px;
  border-radius: 3px 3px 0 0;
}
.side-ico { font-size: 14px; opacity: .9; }
.side-blk + .side-blk { border-top: 1px dashed #e8edf3; padding-top: 12px; }
.side-t { font-size: 13px; font-weight: 700; color: #35506a; margin-bottom: 8px; }
.side-lb { font-size: 12.5px; color: #7a8fa5; margin-bottom: 6px; }
.yr-col { display: flex; flex-direction: column; align-items: stretch; gap: 5px; }
.yr-col select {
  height: 30px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 13px;
  background: #fff;
  color: #303133;
  outline: none;
}
.yr-col select:focus { border-color: #017de4; }
.yr-col .arw { font-size: 11.5px; color: #909399; text-align: center; line-height: 1; }
.quick-row { display: flex; gap: 5px; margin-top: 8px; }
.q-btn {
  flex: 1;
  height: 26px;
  border: 1px solid #dcdfe6;
  border-radius: 3px;
  background: #fff;
  color: #5b6b7b;
  font-size: 12px;
  cursor: pointer;
  padding: 0 2px;
  white-space: nowrap;
}
.q-btn:hover { border-color: #017de4; color: #017de4; }
.q-btn.on { background: #017de4; border-color: #017de4; color: #fff; font-weight: 600; }

/* 内容导航 */
.nav-list { display: flex; flex-direction: column; gap: 4px; }
.nav-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12.5px;
  color: #35506a;
  line-height: 1.45;
  border: 1px solid transparent;
}
.nav-item:hover { background: #f2f8ff; color: #017de4; }
.nav-item.on { background: #e8f3fd; border-color: #b9daf8; color: #017de4; font-weight: 600; }
.nv-num {
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 3px;
  background: #eef5fc;
  color: #017de4;
  font-size: 11.5px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 1px;
}
.nav-item.on .nv-num { background: #017de4; color: #fff; }
.nv-t { flex: 1; min-width: 0; }

/* 右侧内容区 */
.sanc-main {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding-right: 2px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bl-blk {
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 10px 14px 14px;
}
.bl-h {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14.5px;
  font-weight: 700;
  color: #1a5fa8;
  padding: 6px 10px;
  margin-bottom: 10px;
  background: linear-gradient(90deg, #eaf4ff 0%, rgba(234, 244, 255, 0) 78%);
  border-left: 3px solid #017de4;
  border-radius: 0 4px 4px 0;
}
.bl-sub { font-size: 12px; font-weight: 400; color: #8a9aab; }
.bl-ops { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.raw-btn {
  height: 28px;
  padding: 0 12px;
  border: 1px solid #bcd9f7;
  border-radius: 3px;
  background: #f5faff;
  color: #2b7be0;
  font-size: 12.5px;
  cursor: pointer;
}
.raw-btn:hover { background: #e8f3ff; border-color: #017de4; }

/* 原表弹窗：与地图站点弹窗统一（蓝渐变标题栏 + 圆形关闭按钮） */
.raw-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .3);
}
.raw-pop {
  width: 1240px;
  max-width: 96vw;
  height: 720px;
  max-height: 90vh;
  background: #fff;
  border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.raw-hd {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
  color: #fff;
}
.raw-title { min-width: 0; }
.raw-title b { font-size: 16px; font-weight: 700; color: #fff; }
.raw-x {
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
}
.raw-x:hover { background: rgba(255, 255, 255, .28); }
.raw-body { flex: 1; min-height: 0; padding: 14px 18px 16px; display: flex; }
.raw-scroll { flex: 1; min-height: 0; overflow: auto; border: 1px solid var(--bnd); border-radius: 3px; }
.raw-tbl {
  width: 100%;
  min-width: 1100px;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: auto;
}
.raw-tbl th,
.raw-tbl td { box-sizing: border-box; vertical-align: middle; border-right: 1px solid #eef2f6; }
.raw-tbl th:last-child,
.raw-tbl td:last-child { border-right: none; }
.raw-tbl th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #e8f2e5;
  color: #2f6a4d;
  font-size: 12px;
  font-weight: 600;
  padding: 8px 8px;
  white-space: nowrap;
  border-bottom: 1px solid #d6e6d2;
}
.raw-tbl td {
  font-size: 12.5px;
  padding: 6px 8px;
  white-space: nowrap;
  border-bottom: 1px solid #f0f2f5;
  text-align: center;
}
.raw-tbl .num { text-align: center; font-variant-numeric: tabular-nums; }
.raw-tbl tbody tr:nth-child(even) td { background: #f7fbff; }
.bl-split { display: flex; gap: 12px; align-items: flex-start; }
.bl-chart { flex: 0 0 44%; min-width: 0; }
.bl-table { flex: 1; min-width: 0; border: 1px solid #e6eef0; border-radius: 4px; overflow: hidden; }
.tbl-scroll { max-height: 300px; overflow: auto; }
.tbl-scroll table.dt {
  width: 100%;
  font-size: 12.5px;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: auto;
}
.tbl-scroll table.dt th,
.tbl-scroll table.dt td { box-sizing: border-box; border-right: 1px solid #eef2f6; }
.tbl-scroll table.dt th:last-child,
.tbl-scroll table.dt td:last-child { border-right: none; }
.tbl-scroll table.dt th {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 7px 6px;
  font-size: 12px;
  font-weight: 600;
  color: #2f6a4d;
  background: #e8f2e5;
  white-space: nowrap;
}
.tbl-scroll table.dt thead tr:first-child th { top: 0; z-index: 2; }
.tbl-scroll table.dt thead tr + tr th { top: 33px; z-index: 2; }
.tbl-scroll table.dt td { padding: 6px 6px; }
.tbl-scroll table.dt tbody tr:nth-child(even) td { background: #f1f8fd; }
.tbl-scroll .num { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: center; }
.empty { color: #93a4b5; padding: 24px 0 !important; }

/* 统一细滚动条（主内容区 / 表格 / 原表弹窗 / 左侧栏） */
.sanc-main,
.tbl-scroll,
.raw-scroll,
.sanc-side {
  scrollbar-width: thin;
  scrollbar-color: #c6d5e4 transparent;
}
.sanc-main::-webkit-scrollbar,
.tbl-scroll::-webkit-scrollbar,
.raw-scroll::-webkit-scrollbar,
.sanc-side::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.sanc-main::-webkit-scrollbar-track,
.tbl-scroll::-webkit-scrollbar-track,
.raw-scroll::-webkit-scrollbar-track,
.sanc-side::-webkit-scrollbar-track {
  background: transparent;
}
.sanc-main::-webkit-scrollbar-thumb,
.tbl-scroll::-webkit-scrollbar-thumb,
.raw-scroll::-webkit-scrollbar-thumb,
.sanc-side::-webkit-scrollbar-thumb {
  background: #c6d5e4;
  border-radius: 3px;
}
.sanc-main::-webkit-scrollbar-thumb:hover,
.tbl-scroll::-webkit-scrollbar-thumb:hover,
.raw-scroll::-webkit-scrollbar-thumb:hover,
.sanc-side::-webkit-scrollbar-thumb:hover {
  background: #9fb6cc;
}
.sanc-main::-webkit-scrollbar-corner,
.tbl-scroll::-webkit-scrollbar-corner,
.raw-scroll::-webkit-scrollbar-corner {
  background: transparent;
}
</style>
