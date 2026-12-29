<template>
  <div class="query">
    <!-- 查询条件：选一个年份 → 单年统计；选一个区间 → 多年对比 -->
    <div class="q-cond">
      <h3>查询条件</h3>
      <div class="q-grid">
        <div class="q-fld">
          <div class="lb">年份</div>
          <div class="yr-sel">
            <select v-model.number="QS.y0" @change="onYearChange">
              <option v-for="y in RES_YEARS" :key="y" :value="y">{{ y }} 年</option>
            </select>
            <span class="arw">至</span>
            <select v-model.number="QS.y1" @change="onYearChange">
              <option v-for="y in RES_YEARS" :key="y" :value="y">{{ y }} 年</option>
            </select>
          </div>
          <span class="mode-tag">{{ isSingle ? '单年统计' : `多年对比 · ${years.length} 年` }}</span>
        </div>
      </div>
    </div>

    <!-- 左侧目录导航 + 右侧内容 -->
    <div class="gb-wrap">
      <nav class="gb-nav">
        <template v-for="s in navItems" :key="s.id">
          <a
            v-if="!s.children"
            class="gb-item" :class="{ on: activeSec === s.id }"
            @click="scrollTo(s.id)"
          >{{ s.n }}</a>
          <template v-else>
            <div class="gb-group">{{ s.n }}</div>
            <a
              v-for="c in s.children" :key="c.id"
              class="gb-item sub" :class="{ on: activeSec === c.id }"
              @click="scrollTo(c.id)"
            >{{ c.n }}</a>
          </template>
        </template>
      </nav>

      <div class="gb-body" ref="contentEl" @scroll="onContentScroll">
        <!-- 单年统计 -->
        <BulletinYear v-if="isSingle" :year="years[0]" />
        <!-- 多年对比：所有指标全量铺开 -->
        <template v-else>
          <template v-if="multiSections.length">
            <template v-for="sec in multiSections" :key="sec.key">
              <div class="bl-sec" :data-sec="'sec-' + sec.key">{{ sec.title }}</div>
              <div v-for="(b, bi) in sec.blocks" :key="b.key" class="bl-blk">
                <div class="bl-h">{{ bi + 1 }}、{{ b.title }}</div>
                <div class="bl-split">
                  <div class="bl-chart"><BarChart :option="b.option" :height="300" @pick="(p) => onPick(b, p)" /></div>
                  <div class="bl-table"><div v-html="b.tableHtml"></div></div>
                </div>
              </div>
            </template>
          </template>
          <div v-else class="empty">所选年份暂无数据</div>
        </template>
      </div>
    </div>

    <!-- 慧水模型计算弹窗 -->
    <el-dialog v-model="modelVisible" title="慧水模型计算" width="88%" top="4vh" append-to-body :close-on-click-modal="false">
      <div class="model-host"><ModelCalc /></div>
    </el-dialog>

    <!-- 本地水资源总量 · 分区明细（点击年份柱子弹出） -->
    <Teleport to="body">
      <div v-if="detailVisible" class="dt-mask" @click.self="detailVisible = false">
        <div class="dt-pop">
          <div class="dt-hd">
            <b>{{ detailYear }} 年本地水资源总量</b>
            <button class="dt-x" type="button" @click="detailVisible = false">×</button>
          </div>
          <div class="dt-body">
            <div class="dt-wrap">
              <div class="dt-toolbar">
                <div class="dt-seg">
                  <span :class="{ on: detailDim === 'adm' }" @click="detailDim = 'adm'">行政分区</span>
                  <span :class="{ on: detailDim === 'zone' }" @click="detailDim = 'zone'">水资源分区</span>
                </div>
              </div>
              <div class="dt-chart">
                <BarChart :option="detailOption" :height="300" />
              </div>
              <div class="dt-table">
                <table class="dt">
                  <thead>
                    <tr>
                      <th style="width:200px">{{ detailDim === 'adm' ? '行政分区' : '水资源分区' }}</th>
                      <th class="num">地表水资源量</th>
                      <th class="num">地下水资源量</th>
                      <th class="num">地下水资源量与地表水资源不重复量</th>
                      <th class="num">水资源总量</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr class="sumrow">
                      <td><b>合计</b></td>
                      <td class="num">{{ nf(detailTotal.s, 2) }}</td>
                      <td class="num">{{ nf(detailTotal.g, 2) }}</td>
                      <td class="num">{{ nf(detailTotal.nr, 2) }}</td>
                      <td class="num">{{ nf(detailTotal.t, 2) }}</td>
                    </tr>
                    <tr v-for="r in detailRows" :key="r.name">
                      <td>{{ r.name }}</td>
                      <td class="num">{{ nf(r.s, 2) }}</td>
                      <td class="num">{{ nf(r.g, 2) }}</td>
                      <td class="num">{{ nf(r.nr, 2) }}</td>
                      <td class="num">{{ nf(r.t, 2) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { reactive, ref, computed, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import BarChart from '@/components/BarChart.vue'
import ModelCalc from './ModelCalc.vue'
import BulletinYear from './components/BulletinYear.vue'
import { RES } from '@/data/waterResources'
import { AREA_ADM, AREA_ZONE, KM2_TO_YIM3 } from '@/data/area'
import { SLP_NAMES, AREA_SLP, SLP_RES } from '@/data/slpResources'

// 指标口径按《上海市水资源公报》
const METRICS = [
  { k: 'p', n: '降水量', u: 'mm' },
  { k: 'ev', n: '蒸发量', u: 'mm' },
  { k: 's', n: '地表水资源量', u: '亿m³' },
  { k: 'g', n: '地下水资源量', u: '亿m³' },
  { k: 't', n: '本地水资源总量', u: '亿m³' },
  { k: 'in', n: '来水量', u: '亿m³' }
]

const DIM_N = { city: '全市', adm: '行政分区', zone: '水资源分区', slp: '水利片', th: '太湖流域', cj: '长江干流' }

const ADM_NAMES = ['中心城区', '浦东新区', '闵行区', '宝山区', '嘉定区', '金山区', '松江区', '青浦区', '奉贤区', '崇明区']
const ZONE_NAMES = ['黄浦江区', '杭嘉湖区', '武阳区', '通南及崇明岛诸河']

const RES_YEARS = RES.years
/* 默认选中单年（2025），出现单年统计；选一个区间即为多年对比 */
const QS = reactive({ y0: 2025, y1: 2025 })

const modelVisible = ref(false)

/* ================= 本地水资源总量 · 分区明细弹窗 ================= */
const detailVisible = ref(false)
const detailYear = ref(0)
const detailDim = ref('adm')

const DETAIL_COLORS = { s: '#f2c14e', g: '#3cb371', t: '#7fc8e8' }

function onPick(b, p) {
  if (!p || p.componentType !== 'series') return
  // 只对「本地水资源总量 · 全市」的年份柱子生效
  if (!b.m || b.m.k !== 't' || b.dim !== 'city') return
  const y = Number(p.name)
  const src = RES.adm[y]
  if (!src || !Object.keys(src).length) {
    ElMessage.warning({ message: `${y} 年分区明细暂缺`, offset: 78 })
    return
  }
  detailYear.value = y
  detailDim.value = 'adm'
  detailVisible.value = true
}

const detailNames = computed(() => (detailDim.value === 'adm' ? ADM_NAMES : ZONE_NAMES))

const detailTotal = computed(() => RES.city[detailYear.value] || { s: null, g: null, nr: null, t: null })

const detailRows = computed(() => {
  const src = detailDim.value === 'adm' ? RES.adm[detailYear.value] : RES.zone[detailYear.value]
  return detailNames.value.map((n) => {
    const d = (src && src[n]) || {}
    return { name: n, s: d.s, g: d.g, nr: d.nr, t: d.t }
  })
})

const detailOption = computed(() => {
  const names = detailNames.value
  const rows = detailRows.value
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0 },
    grid: { left: 74, right: 24, top: 44, bottom: 28 },
    xAxis: {
      type: 'category', data: names,
      axisLabel: { interval: 0, rotate: names.length > 8 ? 24 : 0, fontSize: 11 }
    },
    yAxis: {
      type: 'value', name: '水资源量（亿m³）',
      nameTextStyle: { fontSize: 11, color: '#909399' },
      axisLabel: { fontSize: 11, color: '#606266', formatter: (v) => v.toFixed(2) },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: [
      { name: '地表水资源量', type: 'bar', barMaxWidth: 24, barGap: '0%', barCategoryGap: '32%', itemStyle: { color: DETAIL_COLORS.s }, data: rows.map((r) => r.s) },
      { name: '地下水资源量', type: 'bar', barMaxWidth: 24, barGap: '0%', itemStyle: { color: DETAIL_COLORS.g }, data: rows.map((r) => r.g) },
      { name: '水资源总量', type: 'bar', barMaxWidth: 24, barGap: '0%', itemStyle: { color: DETAIL_COLORS.t }, data: rows.map((r) => r.t) }
    ]
  }
})

const COLORS = ['#F5C242', '#4EC9A8', '#A6D7F0', '#9b59b6', '#00a0a8', '#f56c6c']
const AVG_COLOR = '#8FC5E8'

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
}
function nf(v, d = 2) { return (v == null || isNaN(v)) ? '—' : Number(v).toFixed(d) }
function cell(v, d) { return v != null ? nf(v, d) : '<span class="muted">—</span>' }

/* ================= 年份选择 ================= */
const years = computed(() => {
  const a = []
  for (let y = QS.y0; y <= QS.y1; y++) if (RES_YEARS.includes(y)) a.push(y)
  return a
})
const isSingle = computed(() => years.value.length === 1)
/** 图表横轴顺序统一按新 → 旧 */
const chartYears = computed(() => [...years.value].reverse())
/** 至少两个年份才叠加多年平均 */
const showAvg = computed(() => years.value.length > 1)

function onYearChange() {
  if (QS.y0 > QS.y1) { const t = QS.y0; QS.y0 = QS.y1; QS.y1 = t }
}

function cityVal(c, k) {
  if (k === 'p') return c.p
  if (k === 'ev') return c.ev
  if (k === 's') return c.s
  if (k === 'g') return c.g
  if (k === 't') return c.t
  return null
}
function dec(m) { return m.k === 'p' || m.k === 'ev' ? 1 : 2 }
// 某年是否有明细数据
function hasY(src, y) { return !!src[y] && Object.keys(src[y]).length > 0 }

/* ================= 表格 ================= */
function tableFor(m, dim, ys) {
  if (!m || !ys.length) return ''
  if (dim === 'city') return renderCity(m, ys)
  if (dim === 'adm') return renderAdm(m, ys)
  if (dim === 'zone') return renderZone(m, ys)
  if (dim === 'th' || dim === 'cj') return renderFlow(ys, dim)
  return ''
}

/* 展示列：降水量额外带一列「折合水量（亿立方米）」 */
function cols(m) {
  if (m.k === 'p') {
    return [
      { k: 'p', n: '降水量', u: '毫米', d: 1 },
      { k: 'pw', n: '折合水量', u: '亿立方米', d: 2 }
    ]
  }
  return [{ k: m.k, n: m.n, u: m.u, d: dec(m) }]
}

function headHtml(label, width, cs, ys) {
  let h = '<table class="dt"><thead>'
  if (cs.length > 1) {
    h += `<tr><th style="width:${width}px" rowspan="2">${label}</th>`
    ys.forEach((y) => { h += `<th class="num" colspan="${cs.length}" style="text-align:center">${y} 年</th>` })
    h += '</tr><tr>'
    ys.forEach(() => {
      cs.forEach((c) => {
        h += `<th class="num" style="min-width:104px">${c.n}<br><span style="font-weight:400;color:#909399;font-size:10.5px">（${c.u}）</span></th>`
      })
    })
    h += '</tr>'
  } else {
    h += `<tr><th style="width:${width}px">${label}</th>`
    ys.forEach((y) => { h += `<th class="num" style="min-width:110px">${y} 年（${cs[0].u}）</th>` })
    h += '</tr>'
  }
  return h + '</thead>'
}

function cells(cs, ys, get) {
  let h = ''
  ys.forEach((y) => {
    cs.forEach((c) => {
      const v = get(y, c.k)
      h += `<td class="num">${v == null ? '<span class="muted">—</span>' : nf(v, c.d)}</td>`
    })
  })
  return h
}

// 全市行：取公报全市值
function cityGet(y, key) {
  if (key === 'pw') return RES.citypw[y]
  const c = RES.city[y]
  return c ? cityVal(c, key) : null
}

// 分区行：折合水量 = 降水量 × 面积
function unitGet(src, areaMap, n) {
  return (y, key) => {
    const d = (src[y] || {})[n]
    if (!d) return null
    if (key === 'pw') return d.p != null && areaMap[n] ? d.p * areaMap[n] * KM2_TO_YIM3 : null
    return d[key]
  }
}

function renderCity(m, ys) {
  const cs = cols(m)
  return headHtml('统计单元', 200, cs, ys)
    + '<tbody><tr class="sumrow"><td><b>全市</b></td>' + cells(cs, ys, cityGet) + '</tr></tbody></table>'
}

function renderAdm(m, ys) {
  const cs = cols(m)
  let h = headHtml('行政区', 140, cs, ys) + '<tbody>'
  h += '<tr class="sumrow"><td><b>全市</b></td>' + cells(cs, ys, cityGet) + '</tr>'
  ADM_NAMES.forEach((n) => { h += `<tr><td>${n}</td>` + cells(cs, ys, unitGet(RES.adm, AREA_ADM, n)) + '</tr>' })
  return h + '</tbody></table>'
}

function renderZone(m, ys) {
  const cs = cols(m)
  let h = headHtml('水资源分区', 190, cs, ys) + '<tbody>'
  h += '<tr class="sumrow"><td><b>全市</b></td>' + cells(cs, ys, cityGet) + '</tr>'
  ZONE_NAMES.forEach((n) => { h += `<tr><td>${n}</td>` + cells(cs, ys, unitGet(RES.zone, AREA_ZONE, n)) + '</tr>' })
  return h + '</tbody></table>'
}

function renderSlp(m, ys) {
  const cs = cols(m)
  let h = headHtml('水利片', 140, cs, ys) + '<tbody>'
  h += '<tr class="sumrow"><td><b>全市</b></td>' + cells(cs, ys, cityGet) + '</tr>'
  SLP_NAMES.forEach((n) => { h += `<tr><td>${n}</td>` + cells(cs, ys, unitGet(SLP_RES, AREA_SLP, n)) + '</tr>' })
  return h + '</tbody></table>'
}

function renderFlow(ys, kind) {
  const data = kind === 'th' ? RES.taihui : RES.changjiang
  const label = kind === 'th'
    ? { n: '太湖流域来水量', site: '黄浦江松浦大桥断面', more: [{ y: 2021, v: '576 m³/s（年平均净泄流量）' }, { y: 2022, v: '580 m³/s' }, { y: 2023, v: '620 m³/s' }] }
    : { n: '长江干流来水量', site: '长江徐六泾水文站', more: [{ y: 2021, v: '31 600 m³/s（年平均流量）' }, { y: 2022, v: '23 500 m³/s' }, { y: 2023, v: '22 086 m³/s' }] }
  let h = '<table class="dt"><thead><tr><th style="width:190px">统计指标</th><th style="width:170px">计量断面</th>'
  ys.forEach((y) => { h += `<th class="num" style="min-width:96px">${y} 年</th>` })
  h += '</tr></thead><tbody>'
  h += `<tr><td><b>${label.n}</b></td><td>${label.site}</td>`
  ys.forEach((y) => { h += `<td class="num">${cell(data[y], 2)}</td>` })
  h += '</tr>'
  h += `<tr><td style="color:#606266">对应断面年平均流量</td><td>${label.site}</td>`
  ys.forEach((y) => { const m = label.more.find((x) => x.y === y); h += `<td class="num">${m ? esc(m.v) : '<span class="muted">—</span>'}</td>` })
  h += '</tr></tbody></table>'
  return h
}

/* ================= 图表 ================= */
function avg(vals) {
  const arr = vals.filter((v) => v != null)
  if (!arr.length) return null
  const m = arr.reduce((a, b) => a + b, 0) / arr.length
  return Number(m.toFixed(m >= 100 ? 1 : 2))
}

function barOption(xLabels, series) {
  return {
    tooltip: { trigger: 'axis' },
    legend: series.length > 1 ? { top: 0 } : undefined,
    grid: { left: 64, right: 24, top: series.length > 1 ? 44 : 32, bottom: 44 },
    xAxis: { type: 'category', data: xLabels, axisLabel: { interval: 0, rotate: xLabels.length > 6 ? 25 : 0 } },
    yAxis: { type: 'value' },
    series: series.map((s, i) => {
      if (s.name === '多年平均') {
        return {
          name: s.name,
          type: 'line',
          data: s.data,
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: { color: AVG_COLOR, width: 2 },
          itemStyle: { color: AVG_COLOR }
        }
      }
      return {
        name: s.name,
        type: 'bar',
        data: s.data,
        barMaxWidth: 22,
        barGap: '0%',
        barCategoryGap: '30%',
        itemStyle: s.itemStyle || { color: s.color || COLORS[i % COLORS.length] }
      }
    })
  }
}

// 时间序列型图（全市 / 太湖 / 长江）：柱 = 逐年，线 = 多年平均
function timeBarOption(ys, name, data, withAvg = true) {
  const avgVal = avg(data)
  const series = [{ name, type: 'bar', data, barMaxWidth: 42, itemStyle: { color: '#017de4' } }]
  if (withAvg) {
    series.push({
      name: '多年平均',
      type: 'line',
      data: ys.map(() => avgVal),
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: { color: AVG_COLOR, width: 2 },
      itemStyle: { color: AVG_COLOR },
      z: 5
    })
  }
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0 },
    grid: { left: 64, right: 24, top: 44, bottom: 44 },
    xAxis: { type: 'category', data: ys.map(String), axisLabel: { interval: 0, rotate: ys.length > 6 ? 25 : 0 } },
    yAxis: { type: 'value' },
    series
  }
}

/* ================= 多年对比：全部指标铺开 ================= */
const SECTION_DEFS = [
  { key: 'p', title: '一、降水量', items: [['p', 'city'], ['p', 'adm'], ['p', 'zone']] },
  { key: 'ev', title: '二、蒸发量', items: [['ev', 'city']] },
  { key: 's', title: '三、地表水资源量', items: [['s', 'city'], ['s', 'adm'], ['s', 'zone']] },
  { key: 'g', title: '四、地下水资源量', items: [['g', 'city'], ['g', 'adm'], ['g', 'zone']] },
  { key: 't', title: '五、本地水资源总量', items: [['t', 'city'], ['t', 'adm'], ['t', 'zone']] },
  { key: 'in', title: '六、过境水资源量', items: [['in', 'th'], ['in', 'cj']] }
]

const BLOCK_TITLE = {
  city: (m) => `全市${m.n}`,
  adm: (m) => `行政分区${m.n}`,
  zone: (m) => `水资源分区${m.n}`,
  th: () => '太湖流域来水量',
  cj: () => '长江干流来水量'
}

function cityBlock(m) {
  const ys = chartYears.value
  const data = ys.map((y) => { const c = RES.city[y]; return c ? cityVal(c, m.k) : null })
  if (!data.some((v) => v != null)) return null
  return { option: timeBarOption(ys, m.n, data, showAvg.value) }
}

function dimBlock(m, dim) {
  const conf = dim === 'adm'
    ? { names: ADM_NAMES, src: RES.adm }
    : { names: ZONE_NAMES, src: RES.zone }
  const ys2 = chartYears.value.filter((y) => hasY(conf.src, y))
  if (!ys2.length) return null
  const series = ys2.map((y, i) => ({
    name: `${y} 年`,
    color: COLORS[i % COLORS.length],
    data: conf.names.map((n) => { const d = (conf.src[y] || {})[n]; return d && d[m.k] != null ? d[m.k] : null })
  }))
  if (showAvg.value) {
    series.push({
      name: '多年平均',
      color: AVG_COLOR,
      data: conf.names.map((n) => avg(ys2.map((y) => { const d = (conf.src[y] || {})[n]; return d && d[m.k] != null ? d[m.k] : null })))
    })
  }
  return { option: barOption(conf.names, series) }
}

function flowBlock(dim) {
  const data = dim === 'th' ? RES.taihui : RES.changjiang
  const name = dim === 'th' ? '太湖流域来水量' : '长江干流来水量'
  const ys = chartYears.value
  const vals = ys.map((y) => (data[y] != null ? data[y] : null))
  if (!vals.some((v) => v != null)) return null
  return { option: timeBarOption(ys, name, vals, showAvg.value) }
}

const multiSections = computed(() => {
  const ys = years.value
  if (!ys.length) return []
  return SECTION_DEFS.map((sd) => ({
    key: sd.key,
    title: sd.title,
    blocks: sd.items.map(([mk, dim]) => {
      const m = METRICS.find((x) => x.k === mk)
      const chart = dim === 'city'
        ? cityBlock(m)
        : dim === 'adm' || dim === 'zone'
          ? dimBlock(m, dim)
          : flowBlock(dim)
      if (!chart) return null
      return {
        key: `${mk}:${dim}`,
        m,
        dim,
        title: BLOCK_TITLE[dim](m),
        option: chart.option,
        tableHtml: tableFor(m, dim, ys)
      }
    }).filter(Boolean)
  })).filter((s) => s.blocks.length)
})

/* ================= 目录导航 ================= */
const SINGLE_NAV = [
  { id: 'sec-ov', n: '一、概述' },
  {
    id: 'sec-water', n: '二、水资源量',
    children: [
      { id: 'sec-w1', n: '1 全市平均降水量' },
      { id: 'sec-w2', n: '2 行政分区降水量' },
      { id: 'sec-w3', n: '3 水资源分区降水量' },
      { id: 'sec-w4', n: '4 蒸发量' },
      { id: 'sec-w5', n: '5 各行政区地表水资源量' },
      { id: 'sec-w6', n: '6 水资源分区地表水资源量' },
      { id: 'sec-w7', n: '7 地下水资源量' },
      { id: 'sec-w8', n: '8 行政区水资源量' },
      { id: 'sec-w9', n: '9 水资源分区水资源量' }
    ]
  },
  {
    id: 'sec-transit', n: '三、过境水资源量',
    children: [
      { id: 'sec-t1', n: '1 太湖流域来水量' },
      { id: 'sec-t2', n: '2 长江干流来水量' }
    ]
  }
]
const MULTI_NAV = [
  { id: 'sec-p', n: '一、降水量' },
  { id: 'sec-ev', n: '二、蒸发量' },
  { id: 'sec-s', n: '三、地表水资源量' },
  { id: 'sec-g', n: '四、地下水资源量' },
  { id: 'sec-t', n: '五、本地水资源总量' },
  { id: 'sec-in', n: '六、过境水资源量' }
]
const navItems = computed(() => (isSingle.value ? SINGLE_NAV : MULTI_NAV))

const contentEl = ref(null)
const activeSec = ref('sec-ov')

function anchorTop(el) {
  const c = contentEl.value
  if (!c) return 0
  return el.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop
}
function onContentScroll() {
  const c = contentEl.value
  if (!c) return
  const top = c.scrollTop + 90
  let cur = navItems.value[0]?.children?.length
    ? navItems.value[0].children[0].id
    : (navItems.value[0]?.id || '')
  c.querySelectorAll('[data-sec]').forEach((a) => {
    if (anchorTop(a) <= top) cur = a.getAttribute('data-sec')
  })
  activeSec.value = cur
}
function scrollTo(id) {
  const c = contentEl.value
  if (!c) return
  const a = c.querySelector(`[data-sec="${id}"]`)
  if (a) c.scrollTo({ top: anchorTop(a) - 8, behavior: 'smooth' })
}
watch(isSingle, () => {
  nextTick(() => {
    if (contentEl.value) contentEl.value.scrollTop = 0
    activeSec.value = navItems.value[0]?.children?.length
      ? navItems.value[0].children[0].id
      : (navItems.value[0]?.id || 'sec-ov')
  })
})
</script>

<style scoped>
/* 模式标签 */
.mode-tag {
  flex: none; margin-left: 6px; height: 26px; padding: 0 10px;
  display: inline-flex; align-items: center;
  background: #eaf4fe; border: 1px solid #bfe0fb; border-radius: 13px;
  color: #017de4; font-size: 12px; font-weight: 600; white-space: nowrap;
}

/* 目录导航 + 内容 */
.gb-wrap { flex: 1; min-height: 0; display: flex; gap: 12px; }
.gb-nav {
  flex: none; width: 196px; overflow-y: auto;
  background: #fff; border: 1px solid var(--bnd); border-radius: 4px;
  padding: 10px 0;
}
.gb-nav::-webkit-scrollbar { width: 6px; }
.gb-group {
  padding: 9px 14px 4px; font-size: 12.5px; font-weight: 700; color: #35506a;
  border-top: 1px dashed #e8edf3; margin-top: 4px;
}
.gb-group:first-child { border-top: none; margin-top: 0; }
.gb-item {
  display: block; padding: 7px 14px; font-size: 13px; color: #4a5b6d;
  cursor: pointer; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  border-left: 3px solid transparent; transition: all .15s ease;
}
.gb-item:hover { color: #017de4; background: #f5f9ff; }
.gb-item.sub { padding-left: 26px; font-size: 12.5px; color: #6b7b8c; }
.gb-item.on { color: #017de4; font-weight: 700; background: #eaf4fe; border-left-color: #017de4; }

.gb-body {
  flex: 1; min-width: 0; overflow-y: auto;
  background: #fff; border: 1px solid var(--bnd); border-radius: 4px;
  padding: 12px 14px;
}
.gb-body::-webkit-scrollbar { width: 8px; }

/* 多年对比：与单年统计一致的分节 / 标题 / 表格样式 */
.bl-sec {
  font-size: 15px; font-weight: 700; color: #017de4;
  padding: 6px 2px 4px; border-bottom: 1px solid #e6eef7; margin-top: 8px;
  scroll-margin-top: 8px;
}
.bl-sec:first-child { margin-top: 0; }
.bl-blk {
  border: 1px solid #eef0f4; border-radius: 4px; padding: 10px 12px 12px;
  background: #fff; margin-top: 10px;
}
.bl-h {
  display: flex; align-items: center;
  font-size: 14.5px; font-weight: 700; color: #1a5fa8; letter-spacing: .3px;
  padding: 5px 10px; margin: -2px 0 10px;
  background: linear-gradient(90deg, #eaf4ff 0%, rgba(234, 244, 255, 0) 78%);
  border-left: 3px solid #017de4; border-radius: 0 4px 4px 0;
}
.bl-split { display: flex; gap: 12px; align-items: flex-start; }
.bl-chart { flex: 0 0 44%; min-width: 0; }
.bl-table {
  flex: 1; min-width: 0; overflow-x: auto;
  border: 1px solid #e6eef0; border-radius: 4px;
}
.bl-table :deep(table.dt) { width: 100%; font-size: 12.5px; }
.bl-table :deep(table.dt th) {
  position: static; top: auto;
  padding: 6px 4px; font-size: 12px; font-weight: 600;
  color: #2f6a4d; background: #e8f2e5; border-bottom: none;
}
.bl-table :deep(table.dt td) { padding: 6px 4px; }
.bl-table :deep(table.dt .num) { white-space: nowrap; }
.bl-table :deep(table.dt tbody tr.sumrow td) { background: #e8f2fc; color: #174a7c; font-weight: 700; }
.bl-table :deep(table.dt tbody tr:not(.sumrow):nth-child(even) td) { background: #f1f8fd; }
.bl-table :deep(table.dt thead tr + tr th) { top: auto; }

/* 慧水模型计算按钮 */
.mc-link {
  display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 13px;
  border: 1px solid #1f6fb5; border-radius: 4px; background: #f0f7ff; color: #1f6fb5;
  font-size: 13px; font-family: inherit; cursor: pointer; white-space: nowrap;
  transition: background .15s, color .15s;
}
.mc-link:hover { background: #1f6fb5; color: #fff; }

/* 弹窗内承载模型页 */
.model-host { height: 76vh; }

/* 本地水资源总量 · 分区明细：蓝色渐变头部，固定高度，表格内部滚动 */
.dt-mask {
  position: fixed; inset: 0; z-index: 3000;
  display: flex; align-items: center; justify-content: center;
  padding: 20px; background: rgba(13, 35, 58, .4);
}
.dt-pop {
  width: min(980px, 96vw); height: min(780px, 90vh);
  display: flex; flex-direction: column; overflow: hidden;
  background: #fff; border-radius: 10px; box-shadow: 0 24px 60px rgba(10, 35, 60, .4);
}
.dt-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  height: 60px; padding: 0 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8); color: #fff;
}
.dt-hd b { font-size: 17px; font-weight: 700; letter-spacing: .3px; }
.dt-x {
  width: 28px; height: 28px; padding: 0; flex: none;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 50%;
  background: rgba(255, 255, 255, .12); color: #fff; font-size: 18px; line-height: 1; cursor: pointer;
}
.dt-x:hover { background: rgba(255, 255, 255, .28); }
.dt-body { flex: 1; min-height: 0; display: flex; padding: 14px 18px 16px; }
.dt-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.dt-toolbar { flex: none; display: flex; justify-content: flex-end; margin-bottom: 6px; }
.dt-seg { display: inline-flex; padding: 2px; border-radius: 8px; background: #eef2f7; border: 1px solid #e6ebf2; }
.dt-seg span {
  min-width: 84px; height: 26px; display: flex; align-items: center; justify-content: center;
  font-size: 13px; color: #5b6b7b; border-radius: 6px; cursor: pointer; user-select: none;
}
.dt-seg span.on { background: #fff; color: #017de4; font-weight: 600; box-shadow: 0 1px 4px rgba(23, 50, 74, .16); }
.dt-chart { flex: none; }
.dt-table {
  flex: 1; min-height: 0; overflow: auto; margin-top: 8px;
  border: 1px solid #ebeef5; border-radius: 5px;
}
.dt-table table.dt thead th { position: sticky; top: 0; z-index: 1; background: #f7f9fb; }
.dt-table .sumrow td { background: #f0f7f2; }
</style>
