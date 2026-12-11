<template>
  <div class="wm" :class="{ 'side-open': sideOpen }">
    <!-- 地图 -->
    <div class="wm-map" ref="mapWrap">
      <svg
        ref="mapRef"
        :viewBox="vb"
        preserveAspectRatio="xMidYMid meet"
        :style="{ cursor: dragging ? 'grabbing' : 'grab' }"
        @wheel.prevent="onWheel"
        @mousedown.prevent="onDown"
        @dblclick="fitView"
      >
        <rect :width="MW" :height="MH" fill="#e9eef4" />
        <defs>
          <filter id="wmFlagShadow" x="-30%" y="-40%" width="160%" height="180%">
            <feDropShadow dx="0" dy="1.4" stdDeviation="1.6" flood-color="#173a5c" flood-opacity=".26" />
          </filter>
        </defs>
        <image
          v-for="t in tiles" :key="t.k"
          :href="t.url" :x="t.x" :y="t.y" :width="t.w" :height="t.h"
          preserveAspectRatio="none"
          @error="onTileError"
        />

        <!-- 分区边界（不着色，悬停/选中才浅填） -->
        <g v-if="!isFlow">
          <path
            v-for="r in regions" :key="r.name"
            :d="r.d"
            :fill="sel === r.name ? 'rgba(61,133,198,.14)' : (hovered && hovered.name === r.name ? 'rgba(61,133,198,.07)' : 'transparent')"
            stroke="#3D85C6"
            :stroke-width="sel === r.name ? 2.1 : (hovered && hovered.name === r.name ? 1.6 : 1)"
            fill-rule="evenodd"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
            class="rg"
            @mouseenter="hovered = r; tipAt($event)"
            @mouseleave="hovered = null"
            @click="sel = sel === r.name ? '' : r.name"
          />
        </g>

        <!-- 分区旗帜：白底卡片 + 左侧蓝色竖条 + 底部定位点 -->
        <g v-if="!isFlow">
          <g
            v-for="f in flags" :key="f.name"
            :transform="`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${scaleK}) translate(${(-f.x).toFixed(1)} ${(-f.y).toFixed(1)})`"
            pointer-events="none"
          >
            <!-- 引线 -->
            <line
              :x1="f.x.toFixed(1)" :y1="f.y.toFixed(1)"
              :x2="f.x.toFixed(1)" :y2="(f.top + f.h).toFixed(1)"
              stroke="#9cc6ee" stroke-width="1"
            />
            <!-- 定位点 -->
            <circle
              :cx="f.x.toFixed(1)" :cy="f.y.toFixed(1)" r="3.4" fill="#fff"
              :stroke="f.on ? '#017de4' : '#2f8fe8'" stroke-width="1.7"
            />
            <circle
              :cx="f.x.toFixed(1)" :cy="f.y.toFixed(1)" r="1.2"
              :fill="f.on ? '#017de4' : '#2f8fe8'"
            />
            <!-- 卡片 -->
            <rect
              :x="f.x.toFixed(1)" :y="f.top.toFixed(1)" :width="f.w" :height="f.h" rx="5"
              :fill="f.on ? '#f2f8ff' : '#ffffff'"
              :stroke="f.on ? '#017de4' : 'rgba(23,50,74,.06)'" stroke-width=".8"
              filter="url(#wmFlagShadow)"
            />
            <!-- 左侧蓝色竖条 -->
            <path :d="f.barD" :fill="f.on ? '#017de4' : '#2f8fe8'" />
            <text
              :x="f.tx.toFixed(1)" :y="(f.top + 11.8).toFixed(1)"
              font-size="9" font-weight="700"
              :fill="f.on ? '#017de4' : '#22303d'"
            >{{ f.name }}</text>
            <text :x="f.tx.toFixed(1)" :y="(f.top + 23.6).toFixed(1)" font-size="8">
              <tspan font-weight="600" :fill="f.on ? '#017de4' : '#34495e'">{{ f.text }}</tspan><tspan dx="2.4" :fill="f.on ? '#5f9fe0' : '#97a5b4'">亿 m³</tspan>
            </text>
          </g>
        </g>

        <!-- 边界进出水量：省界线 + 分组进出水量 + 站点 -->
        <g v-else>
          <!-- 黄浦江 / 苏州河 加粗河道 -->
          <path
            v-for="r in riverPaths" :key="r.name"
            :d="r.d"
            :fill="r.fill"
            :stroke="r.stroke"
            :stroke-width="r.strokeWidth"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
            pointer-events="none"
          />

          <!-- 沪苏 / 沪浙 省界线 -->
          <path
            class="fgline"
            :d="boundaryLines.hs" fill="none" stroke="#3D85C6"
            stroke-width="2.2" stroke-dasharray="8 5" stroke-linecap="round"
            vector-effect="non-scaling-stroke" @click.stop="openGroup('g-hs')"
          />
          <path
            class="fgline"
            :d="boundaryLines.hz" fill="none" stroke="#8A63D2"
            stroke-width="2.2" stroke-dasharray="8 5" stroke-linecap="round"
            vector-effect="non-scaling-stroke" @click.stop="openGroup('g-hz')"
          />

          <!-- 边界站点：放大后才显示圆点和水量 -->
          <g v-if="showStaVals">
            <g
              v-for="f in flowPoints" :key="f.k"
              :transform="`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${scaleK}) translate(${(-f.x).toFixed(1)} ${(-f.y).toFixed(1)})`"
              class="fp"
              @mouseenter="hovered = f; tipAt($event)"
              @mouseleave="hovered = null"
              @click="sel = sel === f.name ? '' : f.name"
            >
              <circle :cx="f.x.toFixed(1)" :cy="f.y.toFixed(1)" r="3.6" :fill="f.color" stroke="#fff" stroke-width="1.4" />
              <circle
                v-if="sel === f.name"
                :cx="f.x.toFixed(1)" :cy="f.y.toFixed(1)" r="6.4" fill="none"
                :stroke="f.color" stroke-width="1.2"
              />
              <rect
                :x="(f.x + 6).toFixed(1)" :y="(f.y - 22).toFixed(1)" :width="f.lw" height="22" rx="4"
                fill="rgba(255,255,255,.97)" :stroke="f.color" stroke-opacity=".4" stroke-width=".8"
                filter="url(#wmFlagShadow)"
              />
              <text
                :x="(f.x + 10).toFixed(1)" :y="(f.y - 12.6).toFixed(1)"
                font-size="7.6" font-weight="700" fill="#22303d"
              >{{ f.shortName }}</text>
              <text :x="(f.x + 10).toFixed(1)" :y="(f.y - 4).toFixed(1)" font-size="7">
                <tspan font-weight="600" :fill="f.out ? '#017de4' : '#1f9d62'">{{ f.out ? '出' : '入' }} {{ fmtWan(f.net) }}</tspan><tspan dx="1.6" fill="#97a5b4">万 m³</tspan>
              </text>
            </g>
          </g>

          <!-- 分组进出水量 -->
          <g
            v-for="g in flowGroups" :key="g.k"
            class="fgrp"
            :transform="`translate(${g.x.toFixed(1)} ${g.y.toFixed(1)}) scale(${scaleK}) translate(${(-g.x).toFixed(1)} ${(-g.y).toFixed(1)})`"
            @mousedown.stop
            @click.stop="openGroup(g.k)"
          >
            <rect
              :x="(g.x - g.w / 2).toFixed(1)" :y="(g.y - 58).toFixed(1)" :width="g.w" height="46" rx="4"
              fill="rgba(255,255,255,.97)" :stroke="g.color" stroke-opacity=".5" stroke-width=".9"
              filter="url(#wmFlagShadow)"
            />
            <rect :x="(g.x - g.w / 2).toFixed(1)" :y="(g.y - 58).toFixed(1)" width="3" height="46" :fill="g.color" />
            <text
              :x="(g.x - g.w / 2 + 9).toFixed(1)" :y="(g.y - 46).toFixed(1)"
              font-size="8" font-weight="700" :fill="g.color"
            >{{ g.n }}</text>
            <text :x="(g.x - g.w / 2 + 9).toFixed(1)" :y="(g.y - 33.5).toFixed(1)" font-size="7.2">
              <tspan font-weight="600" fill="#017de4">出 {{ fmtWan(g.out) }}</tspan><tspan dx="2" fill="#97a5b4">万 m³</tspan>
            </text>
            <text :x="(g.x - g.w / 2 + 9).toFixed(1)" :y="(g.y - 21.5).toFixed(1)" font-size="7.2">
              <tspan font-weight="600" fill="#1f9d62">入 {{ fmtWan(g.inn) }}</tspan><tspan dx="2" fill="#97a5b4">万 m³</tspan>
            </text>
          </g>

          <!-- 黄浦江 / 苏州河 进出水量 -->
          <g
            v-for="r in riverFlows" :key="r.k"
            class="fgrp"
            :transform="`translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) scale(${scaleK}) translate(${(-r.x).toFixed(1)} ${(-r.y).toFixed(1)})`"
            pointer-events="none"
          >
            <rect
              :x="(r.x - r.w / 2).toFixed(1)" :y="(r.y - 58).toFixed(1)" :width="r.w" height="46" rx="4"
              fill="rgba(255,255,255,.97)" :stroke="r.color" stroke-opacity=".5" stroke-width=".9"
              filter="url(#wmFlagShadow)"
            />
            <rect :x="(r.x - r.w / 2).toFixed(1)" :y="(r.y - 58).toFixed(1)" width="3" height="46" :fill="r.color" />
            <text
              :x="(r.x - r.w / 2 + 9).toFixed(1)" :y="(r.y - 46).toFixed(1)"
              font-size="8" font-weight="700" :fill="r.color"
            >{{ r.n }}</text>
            <text :x="(r.x - r.w / 2 + 9).toFixed(1)" :y="(r.y - 33.5).toFixed(1)" font-size="7.2">
              <tspan font-weight="600" fill="#017de4">出 {{ fmtWan(r.out) }}</tspan><tspan dx="2" fill="#97a5b4">万 m³</tspan>
            </text>
            <text :x="(r.x - r.w / 2 + 9).toFixed(1)" :y="(r.y - 21.5).toFixed(1)" font-size="7.2">
              <tspan font-weight="600" fill="#1f9d62">入 {{ fmtWan(r.inn) }}</tspan><tspan dx="2" fill="#97a5b4">万 m³</tspan>
            </text>
          </g>
        </g>
      </svg>

      <!-- 地图标题 -->
      <div class="map-title">{{ mapTitle }}</div>

      <!-- 悬停提示 -->
      <div v-if="hovered" class="wm-tip" :style="{ left: tip.x + 'px', top: tip.y + 'px' }">
        <template v-if="isFlow">
          <b>{{ hovered.name }}</b><br />
          {{ hovered.out ? '出' : '入' }} <b>{{ fmtWan(hovered.net) }}</b> 万m³
        </template>
        <template v-else>
          <b>{{ hovered.name }}</b><br />
          {{ metricName }} <b>{{ hovered.value.toFixed(2) }}</b> 亿m³
        </template>
      </div>
    </div>

    <!-- 左侧专题 -->
    <aside class="wm-topics">
      <div
        v-for="t in TOPICS" :key="t.k"
        class="tp"
        :class="{ on: topic === t.k }"
        @click="setTopic(t.k)"
      >
        <span class="badge"><el-icon><component :is="t.icon" /></el-icon></span>
        <span class="pill">{{ t.n }}</span>
      </div>
    </aside>

    <!-- 收起 / 展开右侧表格 -->
    <button
      class="side-tab"
      type="button"
      :title="sideOpen ? '收起表格' : '展开表格'"
      @click.stop="sideOpen = !sideOpen"
    >
      <span class="ico">{{ sideOpen ? '›' : '‹' }}</span>
      <span class="lb">{{ sideOpen ? '收起' : '明细' }}</span>
    </button>

    <!-- 右侧表格（样式对齐「站网一张图」） -->
    <aside v-show="sideOpen" class="wm-side">
      <div class="side-hd">
        <b>{{ topicName }}</b>
        <span class="cnt">共 {{ tableRows.length }} 项</span>
      </div>

      <div class="side-toolbar">
        <div v-if="!isFlow" class="seg">
          <span
            v-for="d in DIMS" :key="d.k"
            :class="{ on: dim === d.k }"
            @click="setDim(d.k)"
          >{{ d.n }}</span>
        </div>
        <template v-if="isFlow">
          <input v-model="flowStart" type="date" class="dtin" />
          <span class="dtsep">至</span>
          <input v-model="flowEnd" type="date" class="dtin" />
        </template>
        <select v-else v-model.number="year" class="yr">
          <option v-for="y in YEARS" :key="y" :value="y">{{ y }} 年</option>
        </select>
        <span class="tb-ops"><ExportButton @export="exportCsv" /></span>
      </div>

      <!-- 数量图表：进出水量为「出 / 入」两个饼图；其余专题固定柱状图 -->
      <div v-if="tableRows.length" class="wm-chart">
        <BarChart :option="isFlow ? flowPieOption : chartOption" :height="isFlow ? 200 : 168" />
      </div>

      <div class="side-table">
        <table class="dt">
          <thead>
            <tr>
              <th style="width: 56px">序号</th>
              <template v-if="!isFlow">
                <th>{{ primaryCol }}</th>
                <th class="num" style="width: 120px">{{ metricName }}</th>
                <th class="num" style="width: 76px">占比</th>
              </template>
              <template v-else>
                <th style="width: 100px">位置</th>
                <th>站名</th>
                <th class="num" style="width: 104px">入水量(万m³)</th>
                <th class="num" style="width: 104px">出水量(万m³)</th>
              </template>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(r, i) in tableRows" :key="r.key || r.name"
              :class="{ sel: sel === r.name }"
              @click="sel = sel === r.name ? '' : r.name"
            >
              <td class="muted">{{ i + 1 }}</td>
              <template v-if="!isFlow">
                <td class="nm"><b>{{ r.name }}</b></td>
                <td class="num">{{ r.value.toFixed(2) }}</td>
                <td class="num">{{ r.share }}%</td>
              </template>
              <template v-else>
                <td v-if="r.span !== 0" :rowspan="r.span || 1">{{ r.location }}</td>
                <td class="nm"><b>{{ r.name }}</b></td>
                <td class="num">{{ fmtWan(r.innW) }}</td>
                <td class="num">{{ fmtWan(r.outW) }}</td>
              </template>
            </tr>
            <tr v-if="!tableRows.length">
              <td :colspan="isFlow ? 5 : 4" class="empty">暂无数据</td>
            </tr>
          </tbody>
          <tfoot v-if="tableRows.length">
            <tr class="tot">
              <template v-if="!isFlow">
                <td></td>
                <td class="nm"><b>全市总量</b></td>
                <td class="num"><b>{{ total.toFixed(2) }}</b></td>
                <td class="num">100%</td>
              </template>
              <template v-else>
                <td></td>
                <td colspan="2"><b>合计</b></td>
                <td class="num"><b>{{ fmtWan(flowSums.inn) }}</b></td>
                <td class="num"><b>{{ fmtWan(flowSums.out) }}</b></td>
              </template>
            </tr>
          </tfoot>
        </table>
      </div>

    </aside>

    <!-- 沪苏 / 沪浙：按天明细 -->
    <FlowGroupDialog
      v-model="flowDlg"
      :group="flowDlgGroup"
      :default-start="flowStart"
      :default-end="flowEnd"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { MapLocation, Coin, Switch } from '@element-plus/icons-vue'
import { RES } from '@/data/waterResources'
import { SLP_RES } from '@/data/slpResources'
import { proj, MW, MH, tileUrl, WORLD, X0, Y0, XS, YS } from '@/utils/mapProj'
import ExportButton from '@/components/ExportButton.vue'
import BarChart from '@/components/BarChart.vue'
import FlowGroupDialog from '@/views/zp/components/FlowGroupDialog.vue'
import { downloadCsv } from '@/utils/csv'
import { calcInOut, IO_TREE } from '@/data/inOutFlow'

/* ---------------- 专题 ---------------- */
/** 三个专题：地表水资源量 / 地下水资源量 / 进出水量（前两个可切行政区 / 水利片区） */
const TOPICS = [
  { k: 's', n: '地表水资源量', metric: 's', icon: MapLocation },
  { k: 'g', n: '地下水资源量', metric: 'g', icon: Coin },
  { k: 'flow', n: '边界进出水量', metric: 'net', icon: Switch }
]
const DIMS = [
  { k: 'adm', n: '行政区' },
  { k: 'slp', n: '水利片' },
  { k: 'zone', n: '水资源分区' }
]
const DIM_NAME = { adm: '行政区', slp: '水利片', zone: '水资源分区' }

const YEARS = [2021, 2022, 2023]
const year = ref(2023)

/** 进出水量是实时流量，按任意日期区间取数，默认昨日 */
function ymd(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function yesterday() {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return ymd(d)
}
const flowStart = ref(yesterday())
const flowEnd = ref(yesterday())
const flowRange = computed(() =>
  (flowStart.value <= flowEnd.value ? [flowStart.value, flowEnd.value] : [flowEnd.value, flowStart.value]))

/** 进出水量用万方（万m³）展示：亿m³ → 万m³ */
const fmtWan = (v) => Math.round(Math.abs(v) * 1e4).toLocaleString('zh-CN')
const topic = ref('s')
const dim = ref('adm')
const sel = ref('')
const hovered = ref(null)
const sideOpen = ref(true)
const chartType = ref('bar')
const flowDlg = ref(false)
const flowDlgGroup = ref(null)
const tip = ref({ x: 0, y: 0 })

const curTopic = computed(() => TOPICS.find((t) => t.k === topic.value) || TOPICS[0])
const isFlow = computed(() => topic.value === 'flow')
/** 当前生效的维度：进出水量没有区域维度 */
const curDim = computed(() => (isFlow.value ? 'flow' : dim.value))
const topicName = computed(() => {
  if (isFlow.value) return '进出水量'
  return `${DIM_NAME[dim.value] || '行政区'}${curTopic.value.n}`
})
const metricName = computed(() => curTopic.value.n)
const primaryCol = computed(() => (isFlow.value ? '断面' : DIM_NAME[dim.value] || '行政区'))
/** 地图上方标题，如「2023年行政区地表水资源量」 */
const mapTitle = computed(() => {
  if (isFlow.value) return `${flowRange.value[0]} 至 ${flowRange.value[1]} 边界进出水量`
  return `${year.value}年${DIM_NAME[dim.value] || '行政区'}${curTopic.value.n}`
})

function setTopic(k) {
  topic.value = k
  sel.value = ''
  hovered.value = null
}
function setDim(k) {
  dim.value = k
  sel.value = ''
  hovered.value = null
}

/* ---------------- 行政区 / 水利片矢量（上海 2000 城建坐标，单位米） ---------------- */
/** 城建坐标 → SVG 视口坐标（与底图瓦片同一套格网） */
const cityToSvg = (x, y) => [((x - X0) / XS) * MW, ((Y0 - y) / YS) * MH]

/**
 * GeoJSON geometry → 环数组（统一换算成 SVG 坐标）。
 * 递归判断嵌套层级，兼容 slp2000 把环直接摊平（type 写 MultiPolygon、实际是一圈点）的情况。
 */
function toRings(geometry) {
  const out = []
  const walk = (node) => {
    if (!Array.isArray(node) || !node.length) return
    const first = node[0]
    if (typeof first === 'number') return
    if (typeof first[0] === 'number') {
      if (node.length > 2) out.push(node.map((p) => cityToSvg(p[0], p[1])))
      return
    }
    node.forEach(walk)
  }
  walk(geometry && geometry.coordinates)
  return out
}

/** 行政区名 → 环数组（SVG） */
const XZQ = ref({})
/** 水利片名 → 环数组（SVG） */
const SLP = ref({})
/** 黄浦江 / 苏州河 河道面 → 环数组（SVG） */
const RIVERS = ref({})

/** 单个环 → path */
function ringPath(ring) {
  let d = ''
  ring.forEach((p, i) => {
    d += (i ? 'L' : 'M') + p[0].toFixed(2) + ',' + p[1].toFixed(2)
  })
  return d ? d + 'Z' : ''
}
/** 支持单环或多环（MultiPolygon / 中心城区 = 7 个中心城区合并） */
function pathOf(rings) {
  if (!rings || !rings.length) return ''
  return Array.isArray(rings[0][0]) ? rings.map(ringPath).join('') : ringPath(rings)
}

/** 黄浦江 / 苏州河 加粗河道（进出水量专题下显示） */
const RIVER_STYLE = {
  黄浦江: { fill: 'rgba(1,125,228,.22)', stroke: '#1a6dbb', strokeWidth: 1.6 },
  苏州河: { fill: 'rgba(38,168,105,.22)', stroke: '#1f8a55', strokeWidth: 1.4 }
}
const riverPaths = computed(() =>
  Object.keys(RIVERS.value).map((name) => {
    const st = RIVER_STYLE[name] || RIVER_STYLE['黄浦江']
    return { name, d: pathOf(RIVERS.value[name]), ...st }
  })
)

/** 中心城区：黄浦、徐汇、长宁、静安、普陀、虹口、杨浦 7 区 */
const CENTRAL_DISTRICTS = ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区']
const centralRings = computed(() =>
  CENTRAL_DISTRICTS.flatMap((n) => XZQ.value[n] || []))

/** 水资源分区（三级区）→ 行政区聚合，用作地图上的分区范围 */
const ZONE_DISTRICTS = {
  黄浦江区: ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区', '浦东新区', '闵行区', '宝山区', '嘉定区', '奉贤区'],
  杭嘉湖区: ['松江区', '金山区'],
  武阳区: ['青浦区'],
  通南及崇明岛诸河: ['崇明区']
}
function zoneRings(name) {
  return (ZONE_DISTRICTS[name] || []).flatMap((n) => XZQ.value[n] || [])
}

/** 数据里的区域名 → 矢量环；中心城区 / 水资源分区用行政区拼成 */
function ringOf(name) {
  if (dim.value === 'zone') return zoneRings(name)
  if (name === '中心城区') return centralRings.value.length ? centralRings.value : null
  return XZQ.value[name] || null
}

/* ---------------- 区域数据 ---------------- */
const regionData = computed(() => {
  const dim = curDim.value
  if (dim === 'flow') return []
  const src = dim === 'slp'
    ? (SLP_RES[year.value] || {})
    : dim === 'zone' ? (RES.zone[year.value] || {}) : (RES.adm[year.value] || {})
  return Object.keys(src)
    .filter((n) => (dim === 'slp' ? !!SLP.value[n] : !!ringOf(n)))
    .map((n) => ({ name: n, value: Number(src[n][curTopic.value.metric]) || 0 }))
    .sort((a, b) => b.value - a.value)
})

const total = computed(() => regionData.value.reduce((a, r) => a + r.value, 0))

const regions = computed(() => {
  const dim = curDim.value
  return regionData.value.map((r) => ({
    ...r,
    d: dim === 'slp' ? pathOf(SLP.value[r.name]) : pathOf(ringOf(r.name))
  }))
})

/* ---------------- 数值旗帜 ---------------- */
/** 多边形面积重心（SVG 坐标），多环按面积加权；退化时退回顶点平均 */
function centroidOf(rings) {
  if (!rings || !rings.length) return null
  const list = Array.isArray(rings[0][0]) ? rings : [rings]
  let A = 0
  let CX = 0
  let CY = 0
  let sx = 0
  let sy = 0
  let n = 0
  list.forEach((ring) => {
    const pts = ring
    n += pts.length
    let a = 0
    let x = 0
    let y = 0
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i]
      const [x1, y1] = pts[(i + 1) % pts.length]
      const cross = x0 * y1 - x1 * y0
      a += cross
      x += (x0 + x1) * cross
      y += (y0 + y1) * cross
      sx += x0
      sy += y0
    }
    a /= 2
    if (!a) return
    const w = Math.abs(a)
    A += w
    CX += (x / (6 * a)) * w
    CY += (y / (6 * a)) * w
  })
  if (A) return [CX / A, CY / A]
  return n ? [sx / n, sy / n] : null
}

/** 每个区域中心插一面旗，旗面两行：分区名 + 当前专题数值 */
const FLAG_H = 30
const FLAG_PAD = 3
const FLAG_POLE = 10
const FLAG_BAR = 4
const FLAG_R = 5
const FLAG_LPAD = 10
const FLAG_RPAD = 8

function rectHit(a, b) {
  return a.x < b.x + b.w + FLAG_PAD && a.x + a.w + FLAG_PAD > b.x &&
    a.top < b.top + b.h + FLAG_PAD && a.top + a.h + FLAG_PAD > b.top
}
/** 左侧蓝条的轮廓（左边两角跟随卡片圆角） */
function barPath(x, top, h) {
  const x1 = x + FLAG_BAR
  const x2 = x + FLAG_R
  const b = top + h
  return `M${x1.toFixed(1)},${top.toFixed(1)} H${x2.toFixed(1)}`
    + ` A${FLAG_R},${FLAG_R} 0 0 0 ${x.toFixed(1)},${(top + FLAG_R).toFixed(1)}`
    + ` V${(b - FLAG_R).toFixed(1)}`
    + ` A${FLAG_R},${FLAG_R} 0 0 0 ${x2.toFixed(1)},${b.toFixed(1)}`
    + ` H${x1.toFixed(1)} Z`
}

const flags = computed(() => {
  const dim = curDim.value
  if (dim === 'flow') return []
  const list = regionData.value
    .map((r) => {
      const ring = dim === 'slp' ? SLP.value[r.name] : ringOf(r.name)
      if (!ring) return null
      const c = centroidOf(ring)
      if (!c) return null
      const text = r.value.toFixed(2)
      // 卡片宽度取「分区名」「数值 + 亿 m³」两行里较宽的一行
      const inner = Math.max(r.name.length * 9.1, text.length * 4.8 + 20)
      const w = FLAG_LPAD + inner + FLAG_RPAD
      return {
        name: r.name,
        x: c[0],
        y: c[1],
        on: sel.value === r.name,
        text,
        w,
        tx: c[0] + FLAG_LPAD,
        h: FLAG_H,
        pole: FLAG_POLE,
        top: c[1] - FLAG_POLE - FLAG_H
      }
    })
    .filter(Boolean)

  // 分区密集的地方把后处理的旗帜往上错开，避免卡片互相压盖
  const placed = []
  list.forEach((f) => {
    for (let i = 0; i < 8 && placed.some((p) => rectHit(f, p)); i++) {
      f.pole += f.h + FLAG_PAD
      f.top = f.y - f.pole - f.h
    }
    f.barD = barPath(f.x, f.top, f.h)
    placed.push(f)
  })
  return list
})

/* ---------------- 边界进出水量 ---------------- */
const FLOW_GROUPS = [
  { k: 'g-hs', n: '沪苏边界', color: '#3D85C6' },
  { k: 'g-hz', n: '沪浙边界', color: '#8A63D2' }
]
const FLOW_POINTS = IO_TREE
  .filter((g) => FLOW_GROUPS.some((x) => x.k === g.k))
  .flatMap((g) => g.children.map((s) => ({
    k: s.k,
    name: s.n,
    shortName: s.n,
    groupK: g.k,
    group: g.n,
    lon: s.lon,
    lat: s.lat
  })))

/** 点击沪苏 / 沪浙卡片：打开按天明细 */
function openGroup(k) {
  flowDlgGroup.value = FLOW_GROUPS.find((g) => g.k === k) || null
  flowDlg.value = true
}

const flowPoints = computed(() => {
  const [s, e] = flowRange.value
  let nets = []
  try {
    nets = calcInOut('day', s, e, FLOW_POINTS.map((p) => p.k)).total.stationNets
  } catch (err) { nets = [] }
  return FLOW_POINTS.map((p, i) => {
    const [x, y] = proj(p.lon, p.lat)
    const net = nets[i] || 0
    const g = FLOW_GROUPS.find((x) => x.k === p.groupK) || FLOW_GROUPS[0]
    return {
      ...p,
      x, y, net,
      out: net >= 0,
      value: net,
      color: g.color,
      lw: Math.max(
        54,
        p.shortName.length * 7.8 + 14,
        `出 ${fmtWan(net)} 万 m³`.length * 4.8 + 16
      )
    }
  })
})

/**
 * 由行政区矢量推导市界：只出现一次的边 = 外边界。
 * 只保留西侧一段（排除东侧海岸），再按纬度在金泽附近切成沪苏 / 沪浙。
 */
const BOUND_X_MAX = 440
const BOUND_Y_SPLIT = 645
const boundaryLines = computed(() => {
  const segs = new Map()
  const keyOf = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`
  Object.values(XZQ.value).forEach((rings) => {
    rings.forEach((ring) => {
      if (!ring || ring.length < 3) return
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i]
        const b = ring[(i + 1) % ring.length]
        const ka = keyOf(a)
        const kb = keyOf(b)
        if (ka === kb) continue
        const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`
        const rec = segs.get(k)
        if (rec) rec.n += 1
        else segs.set(k, { a, b, n: 1 })
      }
    })
  })
  const hs = []
  const hz = []
  let hsN = 0
  let hsX = 0
  let hsY = 0
  let hzN = 0
  let hzX = 0
  let hzY = 0
  for (const { a, b, n } of segs.values()) {
    if (n !== 1) continue
    const mx = (a[0] + b[0]) / 2
    const my = (a[1] + b[1]) / 2
    if (mx > BOUND_X_MAX) continue
    const seg = `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`
    if (my < BOUND_Y_SPLIT) { hs.push(seg); hsX += mx; hsY += my; hsN += 1 }
    else { hz.push(seg); hzX += mx; hzY += my; hzN += 1 }
  }
  return {
    hs: hs.join(''),
    hz: hz.join(''),
    hsPos: hsN ? [hsX / hsN, hsY / hsN] : null,
    hzPos: hzN ? [hzX / hzN, hzY / hzN] : null
  }
})

/** 两组边界的进出水量（所选日期区间） */
const flowGroups = computed(() =>
  FLOW_GROUPS.map((g) => {
    const pts = flowPoints.value.filter((p) => p.groupK === g.k)
    const [s, e] = flowRange.value
    let out = 0
    let inn = 0
    try {
      const t = calcInOut('day', s, e, pts.map((p) => p.k)).total
      out = t.out
      inn = t.inn
    } catch (err) { /* 忽略 */ }
    const pos = (g.k === 'g-hs' ? boundaryLines.value.hsPos : boundaryLines.value.hzPos) ||
      (pts.length ? [pts[0].x, pts[0].y] : [0, 0])
    const lineLen = Math.max(
      `出 ${fmtWan(out)} 万 m³`.length,
      `入 ${fmtWan(inn)} 万 m³`.length
    )
    const w = Math.max(g.n.length * 9, lineLen * 4.8) + 16
    return { ...g, x: pos[0], y: pos[1], out, inn, w }
  })
)

/** 黄浦江 / 苏州河的进出水量（演示口径：按所选区间天数换算） */
const RIVER_FLOW_DEFS = [
  { k: 'r-hpj', n: '黄浦江', color: '#1a6dbb', qOut: 310, qIn: 120, lon: 121.545, lat: 31.385 },
  { k: 'r-szh', n: '苏州河', color: '#1f8a55', qOut: 55, qIn: 30, lon: 121.175, lat: 31.105 }
]

function rangeDays(s, e) {
  if (!s || !e) return 0
  const a = new Date(`${s}T00:00:00`)
  const b = new Date(`${e}T00:00:00`)
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0
  return Math.max(0, Math.round((b - a) / 86400000) + 1)
}

const riverFlows = computed(() => {
  const [s, e] = flowRange.value
  const days = rangeDays(s, e)
  return RIVER_FLOW_DEFS.map((d) => {
    const [x, y] = proj(d.lon, d.lat)
    const out = (d.qOut * 86400 * days) / 1e8
    const inn = (d.qIn * 86400 * days) / 1e8
    const lineLen = Math.max(
      `出 ${fmtWan(out)} 万 m³`.length,
      `入 ${fmtWan(inn)} 万 m³`.length
    )
    return { ...d, x, y, out, inn, w: Math.max(d.n.length * 9, lineLen * 4.8) + 16 }
  })
})

/* ---------------- 右侧表格 ---------------- */
const tableRows = computed(() => {
  if (isFlow.value) {
    const [s, e] = flowRange.value
    let tot = null
    try {
      tot = calcInOut('day', s, e, FLOW_POINTS.map((p) => p.k)).total
    } catch (err) { tot = null }
    const stationRows = FLOW_POINTS.map((p, i) => ({
      key: p.k,
      location: p.group,
      name: p.name,
      innW: tot ? (tot.stationInn[i] || 0) : 0,
      outW: tot ? (tot.stationOut[i] || 0) : 0
    }))
    const riverRows = riverFlows.value.map((r) => ({
      key: r.k,
      location: r.n,
      name: '—',
      innW: r.inn,
      outW: r.out
    }))
    const list = [...stationRows, ...riverRows]
    // 同一位置的行合并单元格
    const counts = {}
    list.forEach((r) => { counts[r.location] = (counts[r.location] || 0) + 1 })
    const seen = new Set()
    list.forEach((r) => {
      if (seen.has(r.location)) { r.span = 0 }
      else { r.span = counts[r.location]; seen.add(r.location) }
    })
    return list
  }
  return regionData.value.map((r) => ({
    ...r,
    share: total.value ? ((r.value / total.value) * 100).toFixed(1) : '0.0'
  }))
})

/** 进出水量合计：入 / 出（亿m³） */
const flowSums = computed(() => tableRows.value.reduce(
  (a, r) => ({ inn: a.inn + (r.innW || 0), out: a.out + (r.outW || 0) }),
  { inn: 0, out: 0 }
))

/* ---------------- 表格上方图表 ---------------- */
const PIE_COLORS = ['#3D85C6', '#5FA8E0', '#7AC1E8', '#4A90C2', '#9CC6EE', '#2E6DA4', '#6FA8D6', '#8CC0E4', '#5C8FB8', '#A9D1EA', '#3A76A8', '#7FA8C9', '#95B8D1', '#6B9CC4', '#B9D9F0']

const chartOption = computed(() => {
  const rows = tableRows.value
  if (!rows.length) return {}
  const pie = chartType.value === 'pie'

  if (pie) {
    const data = rows.map((r, i) => ({
      name: r.name,
      value: +Math.abs(isFlow.value ? r.net : r.value).toFixed(2),
      itemStyle: { color: PIE_COLORS[i % PIE_COLORS.length] }
    }))
    return {
      tooltip: {
        trigger: 'item',
        formatter: (p) => (isFlow.value
          ? `${p.name}<br/>${fmtWan(p.value)} 万m³（${p.percent}%）`
          : `${p.name}<br/>${Number(p.value).toFixed(2)} 亿m³（${p.percent}%）`)
      },
      legend: {
        type: 'scroll', bottom: 0, itemWidth: 9, itemHeight: 9, itemGap: 8,
        textStyle: { fontSize: 10, color: '#7d8b9a' }
      },
      series: [{
        type: 'pie', radius: ['32%', '60%'], center: ['50%', '42%'],
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: '#fff', borderWidth: 1 },
        data
      }]
    }
  }

  const flow = isFlow.value
  return {
    grid: { left: 4, right: 10, top: 10, bottom: 2, containLabel: true },
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps) => {
        const p = ps[0]
        const v = Number(p.value)
        const tail = flow ? `${v >= 0 ? '出' : '入'} ${fmtWan(v)} 万m³` : `${v.toFixed(2)} 亿m³`
        return `${p.name}<br/>${tail}`
      }
    },
    xAxis: {
      type: 'category', data: rows.map((r) => r.name), axisTick: { show: false },
      axisLine: { lineStyle: { color: '#e2e8f0' } },
      axisLabel: {
        fontSize: 10, color: '#7d8b9a', interval: 0, hideOverlap: false,
        rotate: rows.length > 8 ? 38 : 0, width: 62, overflow: 'break'
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 10, color: '#9aa7b4' },
      splitLine: { lineStyle: { color: '#f0f3f7' } }
    },
    series: [{
      type: 'bar', barMaxWidth: 16,
      data: rows.map((r, i) => ({
        value: +(flow ? r.net : r.value).toFixed(2),
        itemStyle: {
          color: flow ? r.color : '#3D85C6',
          borderRadius: [3, 3, 0, 0]
        }
      }))
    }]
  }
})

/** 进出水量专题：出、入两个环形饼图，按位置分片；中心轮播展示各位置水量 */
const FLOW_PIE_COLORS = ['#3D85C6', '#8A63D2', '#26A869', '#1a6dbb', '#5FA8E0', '#6FA8D6']
const flowPieIdx = ref(0)
let flowPieTimer = null

const flowPieOption = computed(() => {
  const list = [
    ...flowGroups.value.map((g) => ({ name: g.n, out: g.out, inn: g.inn })),
    ...riverFlows.value.map((r) => ({ name: r.n, out: r.out, inn: r.inn }))
  ]
  const idx = list.length ? flowPieIdx.value % list.length : 0
  const cur = list[idx] || { name: '', out: 0, inn: 0 }
  const mk = (key) => list.map((d, i) => ({
    name: d.name,
    value: +d[key].toFixed(3),
    itemStyle: { color: FLOW_PIE_COLORS[i % FLOW_PIE_COLORS.length] }
  }))
  return {
    title: [
      { text: '出水量', left: '25%', top: 0, textAlign: 'center', textStyle: { fontSize: 11, color: '#5b6b7b', fontWeight: 600 } },
      { text: '入水量', left: '75%', top: 0, textAlign: 'center', textStyle: { fontSize: 11, color: '#5b6b7b', fontWeight: 600 } },
      { text: `${fmtWan(cur.out)}万m³`, left: '25%', top: '46%', textAlign: 'center', textStyle: { fontSize: 12, fontWeight: 700, color: '#33475b' } },
      { text: cur.name, left: '25%', top: '59%', textAlign: 'center', textStyle: { fontSize: 10, color: '#8a94a3' } },
      { text: `${fmtWan(cur.inn)}万m³`, left: '75%', top: '46%', textAlign: 'center', textStyle: { fontSize: 12, fontWeight: 700, color: '#33475b' } },
      { text: cur.name, left: '75%', top: '59%', textAlign: 'center', textStyle: { fontSize: 10, color: '#8a94a3' } }
    ],
    tooltip: {
      trigger: 'item',
      formatter: (p) => `${p.seriesName}<br/>${p.name}：<b>${fmtWan(p.value)}</b> 万m³（${p.percent}%）`
    },
    series: [
      {
        name: '出水量', type: 'pie', center: ['25%', '54%'], radius: ['48%', '76%'],
        label: { show: false }, labelLine: { show: false },
        itemStyle: { borderColor: '#fff', borderWidth: 1 }, data: mk('out')
      },
      {
        name: '入水量', type: 'pie', center: ['75%', '54%'], radius: ['48%', '76%'],
        label: { show: false }, labelLine: { show: false },
        itemStyle: { borderColor: '#fff', borderWidth: 1 }, data: mk('inn')
      }
    ]
  }
})

onMounted(() => {
  flowPieTimer = setInterval(() => { flowPieIdx.value += 1 }, 2400)
})
onBeforeUnmount(() => { clearInterval(flowPieTimer) })

function exportCsv() {
  if (isFlow.value) {
    const head = ['序号', '位置', '站名', '入水量(万m³)', '出水量(万m³)']
    const lines = tableRows.value.map((r, i) => [i + 1, r.location, r.name, fmtWan(r.innW), fmtWan(r.outW)])
    downloadCsv(`水资源量一张图_进出水量_${flowRange.value[0]}_${flowRange.value[1]}.csv`, head, lines)
    return
  }
  const head = ['序号', primaryCol.value, `${metricName.value}(亿m³)`, '占比(%)']
  const lines = tableRows.value.map((r, i) => [i + 1, r.name, r.value.toFixed(2), r.share])
  downloadCsv(`水资源量一张图_${topicName.value}_${year.value}.csv`, head, lines)
}

const mapWrap = ref(null)
function tipAt(e) {
  if (!mapWrap.value) return
  const r = mapWrap.value.getBoundingClientRect()
  tip.value = { x: e.clientX - r.left + 14, y: e.clientY - r.top + 12 }
}

/* ---------------- 缩放 / 平移 ---------------- */
const mapRef = ref(null)
const view = reactive({ x: 0, y: 0, w: MW, h: MH })
const vb = computed(() => `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`)
const scaleK = computed(() => Number((view.w / MW).toFixed(4)))
const ZMIN = 0.12

const px = reactive({ w: 0, h: 0 })
function measure() {
  const el = mapWrap.value
  if (!el) return
  const r = el.getBoundingClientRect()
  px.w = r.width
  px.h = r.height
}
function viewAR() { return px.w && px.h ? px.w / px.h : MW / MH }
function fitScale() { return px.w && px.h ? Math.min(px.w / view.w, px.h / view.h) : 1 }
// 允许把地图拖出边界一点，否则缩到最小时会完全拖不动
const PAN_PAD = 0.18
function clampAxis(v, size, box) {
  const pad = size * PAN_PAD
  if (size <= box) return Math.min(Math.max(-pad, v), box - size + pad)
  return Math.min(Math.max(box - size - pad, v), pad)
}
function clampView() {
  view.x = clampAxis(view.x, view.w, MW)
  view.y = clampAxis(view.y, view.h, MH)
}
function fitView() {
  const ar = viewAR()
  let w = MW * 0.94
  let h = w / ar
  if (h < MH * 0.94) { h = MH * 0.94; w = h * ar }
  view.w = w
  view.h = h
  view.x = (MW - w) / 6
  view.y = (MH - h) / 2
}

function onWheel(e) {
  const el = mapRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const s = fitScale()
  const ox = (r.width - view.w * s) / 2
  const oy = (r.height - view.h * s) / 2
  const cx = view.x + (e.clientX - r.left - ox) / s
  const cy = view.y + (e.clientY - r.top - oy) / s
  const ar = viewAR()
  const wmax = Math.max(MW, MH * ar)
  const nw = Math.min(wmax, Math.max(MW * ZMIN, view.w * (e.deltaY < 0 ? 0.82 : 1.22)))
  const f = nw / view.w
  if (Math.abs(f - 1) < 1e-4) return
  view.x = cx - (cx - view.x) * f
  view.y = cy - (cy - view.y) * f
  view.w = nw
  view.h = nw / ar
  clampView()
}

const dragging = ref(false)
const drag = { sx: 0, sy: 0, vx: 0, vy: 0 }
function onDown(e) {
  if (e.button !== 0) return
  dragging.value = true
  drag.sx = e.clientX
  drag.sy = e.clientY
  drag.vx = view.x
  drag.vy = view.y
}
function onMove(e) {
  if (!dragging.value) return
  const s = fitScale()
  view.x = drag.vx - (e.clientX - drag.sx) / s
  view.y = drag.vy - (e.clientY - drag.sy) / s
  clampView()
}
function onUp() { dragging.value = false }

/* ---------------- 底图瓦片（跟随视图） ---------------- */
const tileErr = ref(0)
function onTileError() { tileErr.value += 1 }

const tileZ = computed(() => {
  const v = Math.log2(((fitScale() * MW) / XS) * (WORLD / 256))
  return Math.max(3, Math.min(17, Math.ceil(v)))
})

/** 底图放大到 12 级后，才在站点旁标出具体水量 */
const showStaVals = computed(() => tileZ.value >= 12)

const tiles = computed(() => {
  const z = tileZ.value
  const n = 2 ** z
  const t = WORLD / n
  const HALF = 20037508.342787
  const out = []
  const gx0 = X0 + (view.x / MW) * XS
  const gx1 = X0 + ((view.x + view.w) / MW) * XS
  const gy1 = Y0 - (view.y / MH) * YS
  const gy0 = Y0 - ((view.y + view.h) / MH) * YS
  const c0 = Math.floor((gx0 + HALF) / t)
  const c1 = Math.floor((gx1 + HALF) / t)
  const r0 = Math.floor((HALF - gy1) / t)
  const r1 = Math.floor((HALF - gy0) / t)
  const bw = (t / XS) * MW
  const bh = (t / YS) * MH
  for (let cr = Math.max(0, r0); cr <= Math.min(n - 1, r1); cr++) {
    for (let cc = Math.max(0, c0); cc <= Math.min(n - 1, c1); cc++) {
      out.push({
        k: `${z}/${cr}/${cc}`,
        url: tileUrl(z, cr, cc),
        x: (((cc * t - HALF) - X0) / XS) * MW,
        y: ((Y0 - (HALF - cr * t)) / YS) * MH,
        w: bw + 0.4,
        h: bh + 0.4
      })
    }
  }
  return out
})

let ro = null
onMounted(async () => {
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  measure()
  fitView()
  if (window.ResizeObserver && mapWrap.value) {
    ro = new ResizeObserver(() => { measure() })
    ro.observe(mapWrap.value)
  }

  // 行政区 / 水利片边界：2000 城建坐标（米）
  try {
    const [xzq, slp, rivers] = await Promise.all([
      fetch(`${import.meta.env.BASE_URL}data/xzq2000.json`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${import.meta.env.BASE_URL}data/slp2000.json`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${import.meta.env.BASE_URL}data/黄浦江苏州河2000.json`).then((r) => (r.ok ? r.json() : null))
    ])
    if (xzq && xzq.features) {
      const m = {}
      xzq.features.forEach((f) => {
        const name = String((f.properties && f.properties.name) || '').trim()
        if (name) m[name] = toRings(f.geometry)
      })
      XZQ.value = m
    }
    if (slp && slp.features) {
      const m = {}
      slp.features.forEach((f) => {
        const name = String((f.properties && (f.properties.NAME || f.properties.name)) || '').trim()
        if (name) m[name] = toRings(f.geometry)
      })
      SLP.value = m
    }
    if (rivers && rivers.features) {
      const m = {}
      rivers.features.forEach((f) => {
        const name = String((f.properties && (f.properties.ENNM || f.properties.name)) || '').trim()
        if (name) m[name] = toRings(f.geometry)
      })
      RIVERS.value = m
    }
  } catch (e) { /* 矢量不可用时只显示底图 */ }
})

onBeforeUnmount(() => {
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
  if (ro) ro.disconnect()
})
</script>

<style scoped>
.wm { display: flex; height: 100%; background: #f2f4f7; position: relative; }

/* ---------- 地图 ---------- */
.wm-map { flex: 1; min-width: 0; position: relative; background: #e9eef4; }
.wm-map svg { width: 100%; height: 100%; display: block; }
.wm-map image { filter: saturate(1.12) brightness(1.02); }

/* 地图中间上方的标题：右侧面板展开时，按剩余可视区域居中 */
.map-title {
  position: absolute; left: 50%; top: 16px; transform: translateX(-50%); z-index: 6;
  pointer-events: none; white-space: nowrap;
  background: rgba(255, 255, 255, .98);
  border: 1px solid rgba(1, 125, 228, .3); border-radius: 20px;
  padding: 9px 30px; font-size: 18px; font-weight: 700; color: #17324a;
  letter-spacing: .5px;
  box-shadow: 0 6px 20px rgba(23, 50, 74, .18);
}
.wm.side-open .map-title { left: calc(50% - 245px); }

/* 收起 / 展开右侧表格 */
.wm .side-tab { right: 10px; }
.wm.side-open .side-tab { right: 490px; }
.rg { cursor: pointer; }
.rg:hover { filter: brightness(1.06); }
.fp { cursor: pointer; }
.fgrp { cursor: pointer; }
.fgline { cursor: pointer; }

.wm-title {
  position: absolute; left: 12px; top: 12px; pointer-events: none;
  background: rgba(255, 255, 255, .95); border: 1px solid rgba(1, 125, 228, .22);
  border-left: 3px solid #017de4; border-radius: 6px; padding: 9px 14px;
  box-shadow: 0 3px 14px rgba(23, 50, 74, .12);
}
.wm-title .t1 { font-size: 15px; font-weight: 700; color: #17324a; }
.wm-title .t2 { margin-top: 3px; font-size: 11px; color: #8296a8; }

.wm-legend {
  position: absolute; left: 12px; bottom: 12px;
  background: rgba(255, 255, 255, .95); border: 1px solid rgba(1, 125, 228, .22);
  border-radius: 6px; padding: 8px 11px; box-shadow: 0 2px 10px rgba(23, 50, 74, .1);
}
.wm-legend .lg-hd { font-size: 12px; font-weight: 700; color: #35506a; margin-bottom: 5px; }
.wm-legend .lg-bar { display: flex; width: 180px; height: 10px; border-radius: 2px; overflow: hidden; }
.wm-legend .lg-bar i { flex: 1; }
.wm-legend .lg-tick { display: flex; justify-content: space-between; margin-top: 3px; font-size: 10.5px; color: #8296a8; }
.wm-legend .lg-row { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: #5b6b7b; line-height: 1.9; }
.wm-legend .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.wm-legend .dot.out { background: #017de4; }
.wm-legend .dot.in { background: #26a869; }

.wm-tip {
  position: absolute; pointer-events: none; z-index: 20;
  background: #fff; border: 1px solid #dcdfe6; border-radius: 4px;
  padding: 7px 10px; font-size: 12px; color: #38495a; line-height: 1.7;
  box-shadow: 0 6px 18px rgba(23, 50, 74, .16);
}

/* ---------- 左侧专题（图标 + 胶囊） ---------- */
.wm-topics {
  position: absolute; left: 16px; top: 20px; z-index: 8;
  display: flex; flex-direction: column; gap: 12px;
}
.wm-topics .tp {
  display: flex; align-items: center;
  cursor: pointer; user-select: none;
  transition: transform .12s;
}
.wm-topics .tp:hover { transform: translateX(2px); }
.wm-topics .badge {
  width: 36px; height: 36px; border-radius: 50%; flex: none;
  display: flex; align-items: center; justify-content: center;
  background: #fff; color: #2b7fd4; font-size: 18px;
  z-index: 2; box-shadow: 0 2px 6px rgba(23, 50, 74, .2);
}
.wm-topics .pill {
  margin-left: 6px; height: 36px; display: flex; align-items: center;
  padding: 0 20px; border-radius: 18px;
  background: rgba(0,0,0,0.5); color: #fff; font-size: 14px; letter-spacing: .3px; white-space: nowrap;
  box-shadow: 0 2px 6px rgba(23, 50, 74, .2);
  transition: background .15s;
}
.wm-topics .tp.on .badge { color: #0b8ff0; }
.wm-topics .tp.on .pill { background: #0b8ff0; }

/* ---------- 右侧表格（对齐「站网一张图」） ---------- */
/* 与「站网一张图」一致：面板四周内缩 10px，悬浮在地图之上，不顶到边缘 */
.wm-side {
  position: absolute; top: 10px; right: 10px; bottom: 10px; z-index: 10;
  width: 480px; background: #fff; border: 1px solid var(--bnd); border-radius: 5px;
  box-shadow: -2px 0 14px rgba(20, 50, 80, .12);
  display: flex; flex-direction: column; min-height: 0; overflow: hidden;
}
.side-hd {
  flex: none; display: flex; align-items: center; gap: 10px;
  height: 38px; padding: 0 12px; background: #fafafa;
  border-bottom: 1px solid #ebeef5; border-left: 3px solid #017de4;
}
.side-hd b { font-size: 14px; font-weight: 700; color: #303133; }
.side-hd .cnt { margin-left: auto; font-size: 13px; color: #909399; font-weight: 400; }

.side-toolbar {
  flex: none; display: flex; align-items: center; gap: 12px;
  padding: 7px 12px; border-bottom: 1px solid #ebeef5;
}
.side-toolbar .tb-tip { font-size: 13px; color: #909399; }
.side-toolbar .tb-tip b { color: #303133; }
.side-toolbar .tb-ops { margin-left: auto; display: flex; align-items: center; gap: 8px; }

/* 维度切换（行政区 / 水利片） */
.side-toolbar .seg {
  display: inline-flex; flex: none; padding: 2px; border-radius: 8px;
  background: #eef2f7; border: 1px solid #e6ebf2;
}
.side-toolbar .seg span {
  min-width: 74px; height: 26px; display: flex; align-items: center; justify-content: center;
  font-size: 13px; color: #5b6b7b; border-radius: 6px; cursor: pointer; user-select: none;
  transition: background .15s, color .15s;
}
.side-toolbar .seg span:hover { color: #0b6bb5; }
.side-toolbar .seg span.on {
  background: #fff; color: #017de4; font-weight: 700;
  box-shadow: 0 1px 4px rgba(23, 50, 74, .16);
}

/* 年份 */
.side-toolbar .yr {
  flex: none; height: 30px; padding: 0 26px 0 10px;
  border: 1px solid #dfe5ec; border-radius: 6px;
  font-size: 13px; font-family: inherit; color: #303133;
  background-color: #fff; background-repeat: no-repeat;
  background-position: right 9px center; background-size: 10px 6px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%238093a6' stroke-width='1.4' stroke-linecap='round'/%3E%3C/svg%3E");
  outline: none; cursor: pointer; appearance: none; -webkit-appearance: none;
  transition: border-color .15s;
}
.side-toolbar .yr:hover { border-color: #9cc6ee; }
.side-toolbar .yr:focus { border-color: #017de4; }

/* 进出水量：日期区间 */
.side-toolbar .dtin {
  flex: none; width: 128px; height: 30px; padding: 0 6px;
  border: 1px solid #dfe5ec; border-radius: 6px;
  font-size: 12.5px; font-family: inherit; color: #303133; background: #fff;
  outline: none; transition: border-color .15s;
}
.side-toolbar .dtin:focus { border-color: #017de4; }
.side-toolbar .dtsep { font-size: 12px; color: #909399; }

/* 图表：柱状图 / 饼图 */
.wm-chart { flex: none; padding: 4px 10px 0; border-bottom: 1px solid #ebeef5; }
.wm-chart .ch-hd { display: flex; justify-content: flex-end; margin-bottom: 2px; }
.wm-chart .ch-type { display: inline-flex; padding: 2px; border-radius: 6px; background: #eef2f7; border: 1px solid #e6ebf2; }
.wm-chart .ch-type span {
  padding: 2px 10px; font-size: 12px; color: #5b6b7b; border-radius: 4px;
  cursor: pointer; user-select: none; transition: background .15s, color .15s;
}
.wm-chart .ch-type span.on { background: #fff; color: #017de4; font-weight: 600; box-shadow: 0 1px 3px rgba(23, 50, 74, .14); }

.side-table { flex: 1; min-height: 0; overflow: auto; }
.side-table table.dt { font-size: 14px; }
.side-table table.dt th { padding: 8px 6px; font-weight: 700; }
.side-table table.dt td { padding: 7px 6px; }
.side-table table.dt tbody tr { cursor: pointer; }
.side-table table.dt .nm b { font-weight: 700; }
/* 合计行吸底 */
.side-table table.dt tfoot td {
  position: sticky; bottom: 0; background: #f6f9fc;
  border-top: 1px solid #e4eef8; font-weight: 700; color: #17324a;
}

</style>
