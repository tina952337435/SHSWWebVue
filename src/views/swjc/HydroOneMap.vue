<template>
  <div class="realtime hydro-one" :class="{ 'side-open': sideOpen }">
    <!-- ============ 地图（上海「一张图」OneMap 实景底图） ============ -->
    <div class="mapwrap" ref="mapWrap">
      <svg
        ref="mapRef"
        :viewBox="vb"
        preserveAspectRatio="xMidYMid meet"
        :style="{ cursor: dragging ? 'grabbing' : 'grab' }"
        @wheel.prevent="onWheel"
        @mousedown.prevent="onDown"
        @click="onMapClick"
        @dblclick="resetView"
      >
        <defs>
          <radialGradient id="stGlow">
            <stop offset="0%" stop-color="#3ba4f2" stop-opacity=".4" />
            <stop offset="45%" stop-color="#3ba4f2" stop-opacity=".13" />
            <stop offset="100%" stop-color="#3ba4f2" stop-opacity="0" />
          </radialGradient>
        </defs>

        <rect :width="MW" :height="MH" fill="#e9eef4" />
        <image
          v-for="t in tiles"
          :key="t.k"
          :href="t.url"
          :x="t.x"
          :y="t.y"
          :width="t.w"
          :height="t.h"
          preserveAspectRatio="none"
          @load="onTileLoad"
          @error="onTileError"
        />

        <!-- 水利片区边界 -->
        <g v-for="p in SLP" :key="p.n">
          <path
            :d="slpPath[p.n]"
            :fill="slpFill(p.n)"
            :stroke="slpStroke(p.n)"
            :stroke-width="slpWidth(p.n)"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
          <path
            v-if="slpOn(p.n)"
            :d="slpPath[p.n]"
            fill="none"
            stroke="#4aa9f0"
            stroke-width="1.3"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
            class="slp-flow"
          />
        </g>

        <g v-if="FS.dim === 'adm'">
          <path
            v-for="name in admSel"
            :key="name"
            :d="distPath[name]"
            fill="rgba(1,125,228,.14)"
            stroke="#017de4"
            stroke-width="1.6"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
        </g>

        <text
          v-for="l in slpLabels"
          :key="l.n"
          :x="l.x.toFixed(1)"
          :y="l.y.toFixed(1)"
          fill="#245c85"
          :font-size="8.5 * scaleK"
          text-anchor="middle"
          style="paint-order: stroke; stroke: #fff; stroke-width: 2.6px; pointer-events: none"
        >{{ l.n }}</text>

        <!-- 站点 -->
        <g
          v-for="(d, i) in rendered"
          :key="d.st.nm"
          style="cursor: pointer"
          :transform="`translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) scale(${scaleK}) translate(${(-d.x).toFixed(1)} ${(-d.y).toFixed(1)})`"
          @mouseenter="showTip(d.st, $event)"
          @mouseleave="hideTip"
          @click.stop="openStation(d.st)"
        >
          <circle :cx="d.x.toFixed(1)" :cy="d.y.toFixed(1)" :r="d.r + 8" fill="transparent" />

          <circle
            :cx="d.x.toFixed(1)"
            :cy="d.y.toFixed(1)"
            :r="(d.r * 2.4).toFixed(1)"
            fill="url(#stGlow)"
            class="st-glow"
            :style="{ animationDelay: ((i % 7) * 0.28).toFixed(2) + 's' }"
            pointer-events="none"
          />

          <!-- 流向箭头（勾选流量时显示） -->
          <g
            v-if="d.arrowRot != null"
            :transform="`translate(${d.x.toFixed(1)},${d.y.toFixed(1)}) rotate(${d.arrowRot})`"
            pointer-events="none"
          >
            <path :d="`M0,${-d.r - 1} L0,-20`" :stroke="d.c" stroke-width="4.2" stroke-linecap="round" opacity=".14" />
            <path class="fi-dash" :d="`M0,${-d.r - 1} L0,-20`" :stroke="d.c" stroke-width="1.6" stroke-linecap="round" />
            <path d="M0,-24 L3.1,-18.4 L-3.1,-18.4 Z" :fill="d.c" />
          </g>

          <!-- 到报率低：闪动橙色圆圈 -->
          <circle
            v-if="d.lowReport"
            :cx="d.x.toFixed(1)"
            :cy="d.y.toFixed(1)"
            :r="d.r + 5"
            fill="none"
            stroke="#e6a23c"
            stroke-width="1.6"
            pointer-events="none"
          >
            <animate attributeName="r" :values="`${d.r + 2};${d.r + 8};${d.r + 2}`" dur="1.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;.2;1" dur="1.6s" repeatCount="indefinite" />
          </circle>

          <circle
            v-if="d.on"
            :cx="d.x.toFixed(1)"
            :cy="d.y.toFixed(1)"
            :r="d.r + 5"
            fill="none"
            stroke="#017de4"
            stroke-width="1.4"
            opacity=".9"
          >
            <animate attributeName="r" :values="`${d.r + 3};${d.r + 8};${d.r + 3}`" dur="1.8s" repeatCount="indefinite" />
          </circle>

          <!-- 数据异常：图标闪动 -->
          <g :class="{ 'blink-icon': d.bad }">
            <path v-if="d.kind === 'hydro'" :d="triShape(d.x, d.y, d.r)" :fill="d.c" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" />
            <path v-else-if="d.kind === 'level'" :d="triShape(d.x, d.y, d.r)" :fill="d.over ? d.c : '#fff'" :stroke="d.c" stroke-width="1.7" stroke-linejoin="round" />
            <path v-else-if="d.kind === 'wq'" :d="diaShape(d.x, d.y, d.r)" :fill="d.c" stroke="#fff" stroke-width="1.2" stroke-linejoin="round" />
            <g v-else-if="d.kind === 'gw'">
              <rect :x="(d.x - d.r).toFixed(1)" :y="(d.y - d.r).toFixed(1)" :width="(d.r * 2).toFixed(1)" :height="(d.r * 2).toFixed(1)" rx="1" :fill="d.over ? d.c : '#fff'" :stroke="d.c" stroke-width="1.6" />
              <circle :cx="d.x.toFixed(1)" :cy="d.y.toFixed(1)" :r="Math.max(1, d.r * 0.32).toFixed(1)" :fill="d.over ? '#fff' : d.c" />
            </g>
            <circle v-else-if="d.kind === 'other'" :cx="d.x.toFixed(1)" :cy="d.y.toFixed(1)" :r="d.r" :fill="d.over ? d.c : '#fff'" :stroke="d.c" stroke-width="1.6" />
            <circle v-else :cx="d.x.toFixed(1)" :cy="d.y.toFixed(1)" :r="d.r" :fill="d.c" stroke="#fff" stroke-width="1.2" />
          </g>

        </g>
      </svg>

      <!-- 水文要素开关（浮在地图上，竖排，一个要素一行） -->
      <div class="map-elems">
        <button
          v-for="e in ELEM_DEFS"
          :key="e.k"
          type="button"
          class="tg-row"
          :class="{ on: active.includes(e.k) }"
          :title="`${e.n}（${e.unit}）`"
          @click="toggleElem(e.k)"
        >
          <span class="tg-track"><i class="tg-knob"></i></span>
          <span class="tg-nm">{{ e.n }}</span>
        </button>
      </div>

      <!-- 图例：按站类展示（默认展开） -->
      <div class="map-legend" :class="{ open: legendOpen }" @click.stop="legendOpen = !legendOpen">
        <div class="tl">图例 <span class="ar">{{ legendOpen ? '▾' : '▸' }}</span></div>
        <div v-show="legendOpen" class="lg-body">
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><polygon points="7,12 1.5,2.5 12.5,2.5" fill="#017de4" /></svg> 水文站
          </div>
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><polygon points="7,11.6 2,3 12,3" fill="none" stroke="#1fb58f" stroke-width="1.6" stroke-linejoin="round" /></svg> 水位站
          </div>
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><circle cx="7" cy="7" r="4.4" fill="#26a869" /></svg> 降水站
          </div>
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><polygon points="7,1.5 12.5,7 7,12.5 1.5,7" fill="#8e6fd8" /></svg> 水质站
          </div>
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><rect x="2.2" y="2.2" width="9.6" height="9.6" rx="1" fill="none" stroke="#4a6785" stroke-width="1.5" /><circle cx="7" cy="7" r="1.7" fill="#4a6785" /></svg> 地下水站
          </div>
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><circle cx="7" cy="7" r="4.2" fill="none" stroke="#8a94a3" stroke-width="1.5" /></svg> 其他站
          </div>
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><polygon points="7,12 1.5,2.5 12.5,2.5" fill="#e6a23c" /></svg> 超警戒
          </div>
          <div class="row">
            <svg class="lg-ic lg-blink" viewBox="0 0 14 14"><polygon points="7,12 1.5,2.5 12.5,2.5" fill="#f56c6c" /></svg> 数据异常
          </div>
          <div class="row">
            <svg class="lg-ic" viewBox="0 0 14 14"><circle cx="7" cy="7" r="4" fill="#017de4" /><circle class="lg-ring" cx="7" cy="7" r="6" fill="none" stroke="#e6a23c" stroke-width="1.4" /></svg> 到报率低
          </div>
        </div>
      </div>

      <div class="map-north" title="正北"><i></i><span>N</span></div>

      <!-- 悬停提示：展示所有勾选要素 -->
      <div v-if="tip.show" class="map-tip" :style="{ left: tip.left + 'px', top: tip.top + 'px', display: 'block' }">
        <b>{{ tip.st.nm }}</b> <span style="opacity: .7">{{ tip.st.riv || '—' }}</span>
        <span v-if="tip.st.alarm" class="tip-alarm" :class="tip.st.alarmTone">{{ tip.st.alarm }}</span>
        <br />
        <template v-for="e in tipDefs" :key="e.k">
          {{ e.n }} <b>{{ fmtElem(tip.st, e) }}</b> {{ e.unit }}<br />
        </template>
      </div>

      <!-- 右侧明细表伸缩按钮 -->
      <button
        class="side-tab"
        type="button"
        :title="sideOpen ? '收起明细表' : '展开明细表'"
        @click.stop="sideOpen = !sideOpen"
      >
        <span class="ico">{{ sideOpen ? '›' : '‹' }}</span>
        <span class="lb">{{ sideOpen ? '收起' : '明细' }}</span>
      </button>
    </div>

    <StationDetailPopup :open="popOpen" :st="popSt" default-tab="zproc" @close="closePop" />

    <!-- ============ 右侧：统一面板（参考站网一张图） ============ -->
    <aside class="side-panel hydro-side" v-show="sideOpen">
      <div class="side-hd">
        <b>实时监测明细</b>
        <span class="hd-time" title="监测时间"><span class="hd-time-in">{{ MONITOR_TIME }}</span></span>
        <span class="hd-ops"><ExportButton @export="exportCsv" /></span>
      </div>

      <div class="side-overview">
        <div class="so-hd" @click="summaryOpen = !summaryOpen">
          <span class="so-ico">◈</span>
          <span class="so-t">综合情况</span>
          <span class="so-ar" :class="{ open: summaryOpen }"></span>
        </div>
        <div v-show="summaryOpen">
          <p class="sum-lead">
            <template v-for="(p, i) in summary.leadParts" :key="i">
              <button v-if="p.key" type="button" class="sum-num" @click="openDetail(p.key)">{{ p.n }}</button>
              <span v-else>{{ p.t }}</span>
            </template>
          </p>
          <ul class="sum-list">
            <li v-for="it in summary.items" :key="it.k">
              <span class="sum-k">{{ it.k }}：</span>
              <span class="sum-v">
                <template v-for="(p, i) in it.parts" :key="i">
                  <button v-if="p.key" type="button" class="sum-num" @click="openDetail(p.key)">{{ p.n }}</button>
                  <span v-else>{{ p.t }}</span>
                </template>
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div class="side-filters">
        <div class="filter-head">
          <span class="ft">筛选条件</span>
          <div class="sc-tabs dimsw">
            <span
              v-for="d in DIMS"
              :key="d.k"
              class="sc-item"
              :class="{ on: FS.dim === d.k }"
              @click="setDim(d.k)"
            >{{ d.n }}</span>
          </div>
          <span class="fr" @click="resetFilter">重置</span>
        </div>

        <div class="filter-body">
          <div class="f-row">
            <span class="f-lb">{{ FS.dim === 'adm' ? '行政区' : '水利片区' }}</span>
            <div class="ms" :class="{ open: openMs === 'dim' }">
              <button class="ms-btn" type="button" @click.stop="toggleMs('dim')">{{ dimBtnText }} <i>▾</i></button>
              <div class="ms-panel">
                <label v-for="o in dimOptions" :key="o" class="ms-item">
                  <input type="checkbox" :checked="curSel.includes(o)" @change="toggleFilter(o)" />
                  <span>{{ o }}</span>
                </label>
                <label v-if="!dimOptions.length" class="ms-item muted">
                  <span>{{ FS.dim === 'slp' ? '片区边界加载中…' : '暂无数据' }}</span>
                </label>
              </div>
            </div>
          </div>

          <div class="f-row">
            <span class="f-lb">管理单位</span>
            <div class="ms" :class="{ open: openMs === 'unit' }">
              <button class="ms-btn" type="button" @click.stop="toggleMs('unit')">{{ unitBtnText }} <i>▾</i></button>
              <div class="ms-panel">
                <label v-for="u in UNIT_OPTIONS" :key="u" class="ms-item">
                  <input type="checkbox" :checked="FS.unit.includes(u)" @change="toggleUnit(u)" />
                  <span>{{ u }}</span>
                </label>
              </div>
            </div>
          </div>

          <div class="f-row">
            <span class="f-lb">搜索</span>
            <input v-model="FS.kw" class="f-inp" type="text" placeholder="站名 / 站码 / 河道" />
          </div>
        </div>
      </div>

      <div class="side-table">
        <table class="dt">
          <thead>
            <tr>
              <th style="width: 46px">序号</th>
              <th>测站名称</th>
              <th v-for="e in activeDefs" :key="e.k" class="num">{{ e.k === 'rain' ? '雨量(近24h)' : e.n }}({{ e.unit }})</th>
              <th style="width: 62px">状态</th>
              <th>所在河道</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, i) in visible" :key="s.nm" :class="{ sel: FS.sel === s.nm }" @click="selectRow(s.nm)">
              <td class="muted">{{ i + 1 }}</td>
              <td class="nm"><b>{{ s.nm }}</b></td>
              <td
                v-for="e in activeDefs"
                :key="e.k"
                class="num"
                :class="{ warn: alarmCell(s, e) }"
              >{{ fmtElem(s, e) }}</td>
              <td>
                <span v-if="s.alarm" class="badge" :class="s.alarmTone">{{ s.alarm }}</span>
                <span v-else class="muted">正常</span>
              </td>
              <td class="riv">{{ s.riv || '—' }}</td>
            </tr>
            <tr v-if="!visible.length">
              <td :colspan="4 + activeDefs.length" class="muted" style="padding: 24px">暂无符合条件的测站</td>
            </tr>
          </tbody>
        </table>
      </div>

    </aside>

    <!-- 综合情况下钻弹窗（样式与地图站点弹窗一致） -->
    <div v-if="detail.open" class="pop-mask" @click.self="detail.open = false">
      <div class="pop det-pop">
        <div class="pop-hd">
          <div class="pop-title"><b>{{ detail.title }}</b></div>
          <button class="pop-x" type="button" title="关闭" @click="detail.open = false">×</button>
        </div>
        <div class="pop-body det-body">
          <div class="dt-scroll">
            <table class="dt">
              <thead>
                <tr>
                  <th style="width: 56px">序号</th>
                  <th>测站名称</th>
                  <th style="width: 100px">站码</th>
                  <th style="width: 100px">行政区</th>
                  <th style="width: 80px">站别</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in detail.rows" :key="r.code + '-' + i">
                  <td class="muted">{{ i + 1 }}</td>
                  <td><b>{{ r.nm }}</b></td>
                  <td>{{ r.code }}</td>
                  <td>{{ r.dist }}</td>
                  <td>{{ r.cls }}</td>
                  <td>{{ r.info }}</td>
                </tr>
                <tr v-if="!detail.rows.length">
                  <td colspan="6" style="padding: 24px" class="muted">暂无符合条件的测站</td>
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
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { STN } from '@/data/stations'
import { DIST } from '@/data/districts'
import { stationMeta, stationSnapshot, STEP } from '@/data/hydroQuery'
import { hashStr, STATIONS } from '@/data/stationNetwork'
import ExportButton from '@/components/ExportButton.vue'
import StationDetailPopup from '@/views/zw/components/StationDetailPopup.vue'
import BarChart from '@/components/BarChart.vue'
import { downloadCsv } from '@/utils/csv'
import {
  X0, Y0, XS, YS, MW, MH, proj, cjX, cjY, cjLon, cjLat,
  WORLD, WORLD_HALF, tileUrl, fallbackUrl, nextTileBase
} from '@/utils/mapProj'

const SZ = STN.filter((s) => s.sz)
const MONITOR_TIME = (SZ[0] && SZ[0].tm) || '2026-11-05 10:50:00'

/* ================= 实时要素快照（基于站网与确定性序列） ================= */
const HOUR = 3600000
const END_MS = (() => {
  const d = new Date(String(MONITOR_TIME).replace(' ', 'T'))
  return Math.floor((isNaN(d.getTime()) ? Date.now() : d.getTime()) / STEP) * STEP
})()
const START_24H = END_MS - 24 * HOUR

const ELEM_DEFS = [
  { k: 'level', n: '水位', unit: 'm', dec: 2, field: 'z', color: '#017de4' },
  { k: 'rain', n: '雨量', unit: 'mm', dec: 1, field: 'rain24h', color: '#16b8b0' },
  { k: 'flow', n: '流量', unit: 'm³/s', dec: 2, field: 'flow', color: '#26a869' },
  { k: 'vel', n: '流速', unit: 'm/s', dec: 3, field: 'vel', color: '#8e6fd8' }
]
// 默认展示：水位、雨量（近24小时）、流量
const active = ref(['level', 'rain', 'flow'])
const activeDefs = computed(() => ELEM_DEFS.filter((e) => active.value.includes(e.k)))
const mainElem = computed(() => activeDefs.value[0] || ELEM_DEFS[0])
function toggleElem(k) {
  const i = active.value.indexOf(k)
  if (i >= 0) {
    if (active.value.length === 1) return
    active.value.splice(i, 1)
  } else {
    active.value = ELEM_DEFS.filter((e) => e.k === k || active.value.includes(e.k)).map((e) => e.k)
  }
}
function nf(v, d = 2) { return (v == null || isNaN(v)) ? '—' : Number(v).toFixed(d) }
function fmtElem(st, e) { return nf(st[e.field], e.dec) }

/* 站类：与图例/标记符号一致 */
const KIND_COLOR = {
  hydro: '#017de4',
  level: '#1fb58f',
  rain: '#26a869',
  wq: '#8e6fd8',
  gw: '#4a6785',
  other: '#8a94a3'
}
function kindOf(st) {
  if (st.cat === '水质') return 'wq'
  if (st.cat === '地下水') return 'gw'
  if (st.cat === '降水') return 'rain'
  if (st.cat === '水文') return 'hydro'
  if (st.cat === '水位') return 'level'
  return 'other'
}

function triShape(x, y, r) {
  return `M${x.toFixed(1)},${(y + r * 1.05).toFixed(1)} L${(x - r * 1.1).toFixed(1)},${(y - r * 0.85).toFixed(1)} L${(x + r * 1.1).toFixed(1)},${(y - r * 0.85).toFixed(1)} Z`
}
function diaShape(x, y, r) {
  return `M${x.toFixed(1)},${(y - r * 1.25).toFixed(1)} L${(x + r * 1.05).toFixed(1)},${y.toFixed(1)} L${x.toFixed(1)},${(y + r * 1.25).toFixed(1)} L${(x - r * 1.05).toFixed(1)},${y.toFixed(1)} Z`
}

const DATA = STATIONS.map((st) => {
  const meta = stationMeta(st)
  const elems = st.elems || []
  const hasLevel = elems.includes('水位') || elems.includes('潮位') || st.cat === '水文' || st.cat === '水位'
  const hasRain = elems.includes('雨量') || (st.cat !== '水质' && st.cat !== '地下水')
  const hasFlow = elems.includes('流速') || st.q != null
  const snap = stationSnapshot(st, END_MS, { rain: hasRain })
  const z = hasLevel ? snap.level : null
  const rain24h = hasRain ? snap.rain24h : null
  const flow = hasFlow ? (st.q != null ? Number(st.q) : snap.flow) : null
  const vel = hasFlow ? snap.velRep : null
  const bad = hashStr(st.code + '|bad') % 29 === 0
  const offline = st.status ? st.status !== '在线' : hashStr(st.code + '|off') % 41 === 0
  const synthWrz = Math.round((meta.base + meta.amp * 0.55 + 0.32) * 100) / 100
  const synthGrz = Math.round((synthWrz + 0.4) * 100) / 100
  // 少量站点演示超警戒状态（当前水位略高于警戒水位）
  const isOver = z != null && hashStr(st.code + '|wrzx') % 43 === 0
  const wrz = isOver ? Math.round((z - 0.12) * 100) / 100 : (st.seed && st.wrz != null ? st.wrz : synthWrz)
  const grz = isOver ? Math.round((wrz + 0.4) * 100) / 100 : (st.seed && st.grz != null ? st.grz : synthGrz)
  const lowReport = hashStr(st.code + '|report90') % 50 === 0
  const deg = hasFlow ? (st.deg != null ? st.deg : hashStr(st.code + '|deg') % 360) : null

  let alarm = ''
  let alarmTone = ''
  let alarmKey = ''
  if (offline) { alarm = '离线'; alarmTone = 'muted'; alarmKey = 'offline' }
  else if (z != null && z >= grz) { alarm = '超保证'; alarmTone = 'danger'; alarmKey = 'grz' }
  else if (z != null && z >= wrz) { alarm = '超警戒'; alarmTone = 'warn'; alarmKey = 'wrz' }
  else if (bad) { alarm = '数据异常'; alarmTone = 'danger'; alarmKey = 'abnormal' }

  return {
    ...st,
    deg, z, rain24h, flow, vel, wrz, grz,
    alarm, alarmTone, alarmKey, bad, offline, lowReport, kind: kindOf(st)
  }
})

function alarmCell(st, e) {
  if (st.alarmKey === 'abnormal' && e.k === 'level') return true
  if (e.k === 'level' && st.z != null && st.z >= st.wrz) return true
  return false
}

/* ================= 综合情况（水情综述） ================= */
const alertFilter = ref('')
const summaryOpen = ref(true)
const ALERT_NAMES = { wrz: '超警戒', grz: '超保证', abnormal: '数据异常', offline: '离线' }
const alertName = computed(() => ALERT_NAMES[alertFilter.value] || '')
function toggleAlert(k) { alertFilter.value = alertFilter.value === k ? '' : k }

const SUMMARY_LISTS = computed(() => {
  const basicsAll = STATIONS.filter((s) => s.cls === '基本站')
  const basics = basicsAll.slice(0, 64)
  const important = STATIONS.filter((s) => /重点/.test(s.mgmt || '')).slice(0, 8)
  if (important.length < 8) {
    for (const s of basics) {
      if (important.length >= 8) break
      if (!important.includes(s)) important.push(s)
    }
  }
  return {
    all: STATIONS,
    basics,
    important,
    levelSt: STATIONS.filter((s) => s.elems.includes('水位')),
    rainSt: STATIONS.filter((s) => s.cat === '降水'),
    overWarn: DATA.filter((s) => s.alarmKey === 'wrz' || s.alarmKey === 'grz'),
    midRain: DATA.filter((s) => s.cat === '降水' && s.rain24h >= 10),
    abnLevel: STATIONS.filter((s) => s.elems.includes('水位') && hashStr(s.code + '|abn_z') % 50 === 0),
    abnFlow: STATIONS.filter((s) => s.elems.includes('流速') && hashStr(s.code + '|abn_q') % 70 === 0),
    lowReport: STATIONS.filter((s) => hashStr(s.code + '|report90') % 50 === 0),
    faulty: DATA.filter((s) => s.offline || s.bad)
  }
})

const summary = computed(() => {
  const L = SUMMARY_LISTS.value
  return {
    leadParts: [
      { t: '全市现有水文监测站(点)' }, { n: L.all.length, key: 'all' },
      { t: '处，其中国家基本水文测站' }, { n: 64, key: 'basic' },
      { t: '处(含国家重要水文站' }, { n: 8, key: 'important' },
      { t: '处)。' }
    ],
    items: [
      {
        k: '水情',
        parts: [
          { t: '全市' }, { n: L.levelSt.length, key: 'levelSt' },
          { t: '个水位测站中，' }, { n: L.overWarn.length, key: 'overWarn' },
          { t: '个站点超警戒水位。' }
        ]
      },
      {
        k: '雨情',
        parts: [
          { t: '全市' }, { n: L.rainSt.length, key: 'rainSt' },
          { t: '个降水站中，' }, { n: L.midRain.length, key: 'midRain' },
          { t: '个中雨以上站点。' }
        ]
      },
      {
        k: '数据异常',
        parts: [
          { t: '水位' }, { n: L.abnLevel.length, key: 'abnLevel' },
          { t: '个站，流量' }, { n: L.abnFlow.length, key: 'abnFlow' },
          { t: '个站。' }
        ]
      },
      { k: '到报率', parts: [{ t: '今日数据到报率低于90%的有' }, { n: L.lowReport.length, key: 'lowReport' }, { t: '个。' }] },
      { k: '故障站点', parts: [{ n: L.faulty.length, key: 'faulty' }, { t: '个。' }] }
    ]
  }
})

/* 综合情况数字下钻：点击数字弹出对应测站明细 */
const detail = reactive({ open: false, title: '', rows: [] })
function openDetail(key) {
  const L = SUMMARY_LISTS.value
  let list = L.all
  let title = ''
  let info = () => '—'
  switch (key) {
    case 'all':
      title = '全市现有水文监测站(点)'; list = L.all; info = (s) => s.cat || '—'; break
    case 'basic':
      title = '国家基本水文测站'; list = L.basics; info = () => '国家基本水文测站'; break
    case 'important':
      title = '国家重要水文站'; list = L.important; info = () => '国家重要水文站'; break
    case 'levelSt':
      title = '全市水位测站'; list = L.levelSt; info = (s) => (s.elems || []).join(' / ') || '水位测站'; break
    case 'overWarn':
      title = '超警戒水位站点'; list = L.overWarn
      info = (s) => `当前水位 ${s.z != null ? s.z.toFixed(2) : '—'} m，警戒 ${s.wrz != null ? s.wrz.toFixed(2) : '—'} m`
      break
    case 'rainSt':
      title = '全市降水站'; list = L.rainSt; info = () => '降水站'; break
    case 'midRain':
      title = '近24小时中雨以上站点'; list = L.midRain
      info = (s) => `近24h雨量 ${s.rain24h != null ? s.rain24h.toFixed(1) : '—'} mm`
      break
    case 'abnLevel':
      title = '水位数据异常站点'; list = L.abnLevel; info = () => '水位数据异常'; break
    case 'abnFlow':
      title = '流量数据异常站点'; list = L.abnFlow; info = () => '流量数据异常'; break
    case 'lowReport':
      title = '今日到报率低于90%的站点'; list = L.lowReport; info = () => '今日到报率低于90%'; break
    case 'faulty':
      title = '故障站点'; list = L.faulty; info = (s) => (s.offline ? '离线' : '数据异常'); break
    default:
      return
  }
  detail.title = `${title}（共 ${list.length} 个）`
  detail.rows = list.map((s) => ({
    nm: s.nm,
    code: s.code,
    dist: s.dist || '—',
    cls: s.cls || (s.seed ? '基本站' : '—'),
    info: info(s)
  }))
  detail.open = true
}

/* 投影与瓦片配置见 src/utils/mapProj.js（站网GIS 共用） */
function pathOf(ring) {
  let d = ''
  ring.forEach((p, i) => {
    const xy = proj(p[0], p[1])
    d += (i ? 'L' : 'M') + xy[0].toFixed(2) + ',' + xy[1].toFixed(2)
  })
  return d + 'Z'
}

const tileErr = ref(0)
const tileOk = ref(false)
const useFallback = computed(() => !tileOk.value && tileErr.value >= 3)
function onTileError() {
  if (tileOk.value) return
  tileErr.value += 1
  if (tileErr.value >= 3 && nextTileBase()) tileErr.value = 0
}
function onTileLoad() { tileOk.value = true }

/* ================= 地图缩放 / 平移 ================= */
const mapRef = ref(null)
const mapWrap = ref(null)
const sideOpen = ref(true)
const legendOpen = ref(true)
const view = reactive({ x: 0, y: 0, w: MW, h: MH })
const vb = computed(() => `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`)
const scaleK = computed(() => Number((view.w / MW).toFixed(4)))
const ZMIN = 0.15
const dragging = ref(false)
const drag = { sx: 0, sy: 0, vx: 0, vy: 0, moved: false }

const px = reactive({ w: 0, h: 0 })
function measure() {
  const el = mapRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  px.w = r.width
  px.h = r.height
  if (!fitted && px.w && px.h) { fitted = true; fitView() } else if (fitted) setAspect()
}
function viewAR() {
  if (!px.w || !px.h) return MW / MH
  return px.w / px.h
}
let fitted = false
function fitView() {
  const ar = viewAR()
  const pad = 0.9
  let w = MW * pad
  let h = w / ar
  if (h < MH * pad) { h = MH * pad; w = h * ar }
  view.w = w
  view.h = h
  view.x = (MW - w) / 6
  view.y = (MH - h) / 2
}
function setAspect() {
  const ar = viewAR()
  const cx = view.x + view.w / 2
  const cy = view.y + view.h / 2
  view.h = view.w / ar
  view.x = cx - view.w / 2
  view.y = cy - view.h / 2
  clampView()
}
function fitScale() {
  if (!px.w || !px.h) return 1
  return Math.min(px.w / view.w, px.h / view.h)
}
function clampAxis(v, size, box) {
  if (size <= box) return Math.min(Math.max(0, v), box - size)
  return Math.min(Math.max(box - size, v), 0)
}
function clampView() {
  view.x = clampAxis(view.x, view.w, MW)
  view.y = clampAxis(view.y, view.h, MH)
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
function onDown(e) {
  if (e.button !== 0) return
  dragging.value = true
  drag.sx = e.clientX; drag.sy = e.clientY
  drag.vx = view.x; drag.vy = view.y
  drag.moved = false
}
function onMove(e) {
  if (!dragging.value) return
  const dx = e.clientX - drag.sx
  const dy = e.clientY - drag.sy
  if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return
  drag.moved = true
  const s = fitScale()
  view.x = drag.vx - dx / s
  view.y = drag.vy - dy / s
  clampView()
}
function onUp() { dragging.value = false }
function resetView() { fitView() }

const tileZ = computed(() => {
  const v = Math.log2(((fitScale() * MW) / XS) * (WORLD / 256))
  return Math.max(3, Math.min(17, Math.ceil(v)))
})
function viewBoxCJ() {
  const gx0 = X0 + (view.x / MW) * XS
  const gx1 = X0 + ((view.x + view.w) / MW) * XS
  const gy1 = Y0 - (view.y / MH) * YS
  const gy0 = Y0 - ((view.y + view.h) / MH) * YS
  return { gx0, gx1, gy0, gy1 }
}
const tiles = computed(() => {
  const z = tileZ.value
  const n = 2 ** z
  const out = []
  const { gx0, gx1, gy0, gy1 } = viewBoxCJ()

  if (useFallback.value) {
    const toLon = (c) => (c / n) * 360 - 180
    const toLat = (r) => {
      const m = 0.5 - r / n
      return (Math.atan(Math.sinh(m * 2 * Math.PI)) * 180) / Math.PI
    }
    const mX = (lon) => (lon + 180) / 360
    const mY = (lat) => {
      const s = Math.sin((lat * Math.PI) / 180)
      return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)
    }
    const lonW = cjLon(gx0, (gy0 + gy1) / 2)
    const lonE = cjLon(gx1, (gy0 + gy1) / 2)
    const latN = cjLat((gx0 + gx1) / 2, gy1)
    const latS = cjLat((gx0 + gx1) / 2, gy0)
    const tx0 = Math.floor(mX(lonW) * n)
    const tx1 = Math.floor(mX(lonE) * n)
    const ty0 = Math.floor(mY(latN) * n)
    const ty1 = Math.floor(mY(latS) * n)
    for (let ty = Math.max(0, ty0); ty <= Math.min(n - 1, ty1); ty++) {
      for (let tx = Math.max(0, tx0); tx <= Math.min(n - 1, tx1); tx++) {
        const lonL = toLon(tx), lonR = toLon(tx + 1)
        const latT = toLat(ty), latB = toLat(ty + 1)
        const mLon = (lonL + lonR) / 2, mLat = (latT + latB) / 2
        const xL = cjX(lonL, mLat), xR = cjX(lonR, mLat)
        const yT = cjY(mLon, latT), yB = cjY(mLon, latB)
        out.push({
          k: `f${z}/${tx}/${ty}`,
          url: fallbackUrl(z, tx, ty),
          x: ((xL - X0) / XS) * MW,
          y: ((Y0 - yT) / YS) * MH,
          w: ((xR - xL) / XS) * MW + 0.4,
          h: ((yT - yB) / YS) * MH + 0.4
        })
      }
    }
    return out
  }

  const t = WORLD / n
  const c0 = Math.floor((gx0 + WORLD_HALF) / t)
  const c1 = Math.floor((gx1 + WORLD_HALF) / t)
  const r0 = Math.floor((WORLD_HALF - gy1) / t)
  const r1 = Math.floor((WORLD_HALF - gy0) / t)
  const bw = (t / XS) * MW
  const bh = (t / YS) * MH
  for (let cr = Math.max(0, r0); cr <= Math.min(n - 1, r1); cr++) {
    for (let cc = Math.max(0, c0); cc <= Math.min(n - 1, c1); cc++) {
      out.push({
        k: `${z}/${cr}/${cc}`,
        url: tileUrl(z, cr, cc),
        x: (((cc * t - WORLD_HALF) - X0) / XS) * MW,
        y: ((Y0 - (WORLD_HALF - cr * t)) / YS) * MH,
        w: bw + 0.4,
        h: bh + 0.4
      })
    }
  }
  return out
})

/* ================= 水利片区 ================= */
const SLP = ref([])
const slpPath = computed(() => {
  const m = {}
  for (const p of SLP.value) m[p.n] = pathOf(p.r)
  return m
})
function inRing(ring, lon, lat) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi)) inside = !inside
  }
  return inside
}
const slpIndex = computed(() => {
  const map = {}
  if (!SLP.value.length) return map
  const cents = SLP.value.map((p) => {
    const n = p.r.length - 1
    let sx = 0, sy = 0
    for (let i = 0; i < n; i++) { sx += p.r[i][0]; sy += p.r[i][1] }
    return [sx / n, sy / n]
  })
  for (const s of DATA) {
    if (s.lon == null || s.lat == null) continue
    let name = null
    for (const p of SLP.value) {
      if (inRing(p.r, s.lon, s.lat)) { name = p.n; break }
    }
    if (!name) {
      let bd = Infinity
      SLP.value.forEach((p, i) => {
        const d = Math.hypot(cents[i][0] - s.lon, cents[i][1] - s.lat)
        if (d < bd) { bd = d; name = p.n }
      })
    }
    map[s.nm] = name
  }
  return map
})
const SLPS = computed(() => SLP.value.map((p) => p.n))
const slpLabels = computed(() => {
  const k = view.w / MW
  const zoomed = view.w <= MW * 0.5
  const placed = []
  const out = []
  for (const p of SLP.value) {
    if (!zoomed && !slpOn(p.n)) continue
    const n = p.r.length - 1
    let sx = 0, sy = 0
    for (let i = 0; i < n; i++) { sx += p.r[i][0]; sy += p.r[i][1] }
    const [x, y] = proj(sx / n, sy / n)
    const w = (p.n.length * 11 + 8) * k
    const h = 14 * k
    let ok = true
    for (const r of placed) {
      if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) { ok = false; break }
    }
    if (!ok) continue
    placed.push({ x, y, w, h })
    out.push({ n: p.n, x, y })
  }
  return out
})
const slpOn = (n) => FS.dim === 'slp' && FS.slp.includes(n)
function slpFill(n) { return slpOn(n) ? 'rgba(1,125,228,.14)' : 'transparent' }
function slpStroke(n) {
  if (FS.dim === 'slp' && FS.slp.length) return slpOn(n) ? '#017de4' : 'rgba(1,125,228,.12)'
  return 'rgba(1,125,228,.26)'
}
function slpWidth(n) { return slpOn(n) ? 1.8 : 1 }
const admSel = computed(() => (FS.dim === 'adm' ? FS.adm.filter((n) => DIST[n]) : []))
const distPath = {}
for (const [name, ring] of Object.entries(DIST)) distPath[name] = pathOf(ring)

const DOT_COLOR = '#017de4'

/* ================= 筛选 ================= */
const ADMS = Array.from(new Set(STATIONS.map((s) => s.dist).filter(Boolean))).sort()
const DIMS = [{ k: 'adm', n: '行政区' }, { k: 'slp', n: '水利片区' }]
const FS = reactive({ dim: 'adm', adm: [], slp: [], unit: [], kw: '', sel: null })

/* 管理单位（与站网一张图口径一致） */
const ZONGDUI_TEAMS = ['松浦监测中队', '吴淞监测中队', '苏州河监测中队']
const DISTRICT_UNITS = [
  '浦东新区水文水资源管理事务中心',
  '闵行区水文站', '宝山区水文站', '嘉定区水文站', '金山区水文站',
  '松江区水文站', '青浦区水文勘测队', '奉贤区水文站', '崇明区水文站'
]
const UNIT_OPTIONS = [...ZONGDUI_TEAMS, ...DISTRICT_UNITS]
const DISTRICT_UNIT_MAP = {
  浦东新区: '浦东新区水文水资源管理事务中心',
  闵行区: '闵行区水文站',
  宝山区: '宝山区水文站',
  嘉定区: '嘉定区水文站',
  金山区: '金山区水文站',
  松江区: '松江区水文站',
  青浦区: '青浦区水文勘测队',
  奉贤区: '奉贤区水文站',
  崇明区: '崇明区水文站'
}
function unitOf(s) {
  const du = DISTRICT_UNIT_MAP[s.dist]
  const h = hashStr(s.code + 'mgmt')
  if (du && h % 5 < 3) return du
  return ZONGDUI_TEAMS[h % 3]
}
const unitBtnText = computed(() => {
  const n = FS.unit.length
  return n ? `已选 ${n} 项` : '全部'
})
function toggleUnit(u) {
  const i = FS.unit.indexOf(u)
  if (i >= 0) FS.unit.splice(i, 1)
  else FS.unit.push(u)
}

function resetFilter() {
  FS.kw = ''
  FS.adm.splice(0)
  FS.slp.splice(0)
  FS.unit.splice(0)
  openMs.value = null
  alertFilter.value = ''
}

function setDim(k) {
  if (FS.dim === k) return
  FS.dim = k
  FS.adm.splice(0)
  FS.slp.splice(0)
  openMs.value = null
}
const curSel = computed(() => (FS.dim === 'adm' ? FS.adm : FS.slp))
const dimOptions = computed(() => (FS.dim === 'adm' ? ADMS : SLPS.value))
const dimBtnText = computed(() => {
  const n = curSel.value.length
  return n ? `已选 ${n} 项` : '全部'
})
const visible = computed(() => DATA.filter((s) => {
  // 只展示当前勾选要素中有数据的测站（例如只有流量的站，取消勾选流量后不再显示）
  if (!activeDefs.value.some((e) => s[e.field] != null)) return false
  if (alertFilter.value && s.alarmKey !== alertFilter.value) return false
  if (FS.dim === 'adm' && FS.adm.length && !FS.adm.includes(s.dist)) return false
  if (FS.dim === 'slp' && FS.slp.length && !FS.slp.includes(slpIndex.value[s.nm])) return false
  if (FS.unit.length && !FS.unit.includes(unitOf(s))) return false
  if (FS.kw) {
    const k = FS.kw.toLowerCase()
    const hit = s.nm.toLowerCase().includes(k)
      || String(s.code).includes(k)
      || (s.riv || '').toLowerCase().includes(k)
    if (!hit) return false
  }
  return true
}))
const mapStations = computed(() => visible.value.filter((s) => s.lon != null && s.lat != null))

const rendered = computed(() => {
  void view.w
  return mapStations.value.map((st) => {
    const [x, y] = proj(st.lon, st.lat)
    const over = st.alarmKey === 'wrz' || st.alarmKey === 'grz'
    const c = over ? '#e6a23c' : (KIND_COLOR[st.kind] || '#8a94a3')
    const on = FS.sel === st.nm
    const hasAny = activeDefs.value.some((e) => st[e.field] != null)
    const r = on ? 5 : (hasAny ? 3.2 : 2.6)
    const arrowRot = active.value.includes('flow') && st.flow != null && st.deg != null ? st.deg : null
    return { st, x, y, c, r, on, arrowRot, kind: st.kind, alarm: !!st.alarm, over, bad: !!st.bad, lowReport: !!st.lowReport }
  })
})

const openMs = ref(null)
function toggleMs(k) { openMs.value = openMs.value === k ? null : k }
function toggleFilter(v) {
  const arr = curSel.value
  const i = arr.indexOf(v)
  if (i >= 0) arr.splice(i, 1)
  else arr.push(v)
}

const SEL_MS = 3000
let selTimer = null
function clearSel() {
  if (selTimer) { clearTimeout(selTimer); selTimer = null }
  FS.sel = null
}
function setSel(nm) {
  if (selTimer) { clearTimeout(selTimer); selTimer = null }
  FS.sel = FS.sel === nm ? null : nm
  if (FS.sel != null) selTimer = setTimeout(() => { FS.sel = null; selTimer = null }, SEL_MS)
}

/* ================= 点击站点：与站网一张图共用的详情弹窗 ================= */
const popOpen = ref(false)
const popSt = ref(null)
function openStation(st) {
  if (drag.moved) { drag.moved = false; return }
  tip.show = false
  popSt.value = st
  popOpen.value = true
  setSel(st.nm)
}
function closePop() { popOpen.value = false }
function onMapClick() {
  if (drag.moved) { drag.moved = false; return }
  clearSel()
}
function selectRow(nm) { setSel(nm) }
function onKey(e) {
  if (e.key !== 'Escape') return
  if (popOpen.value) { closePop(); return }
  clearSel()
}
function exportCsv() {
  const head = ['序号', '断面名称', ...activeDefs.value.map((e) => `${e.n}（${e.unit}）`), '状态', '所在河道']
  const lines = visible.value.map((s, i) => [
    i + 1, s.nm, ...activeDefs.value.map((e) => fmtElem(s, e)), s.alarm || '正常', s.riv || '—'
  ])
  downloadCsv('水文一张图实时监测明细.csv', head, lines)
}
function onDocClick(e) {
  if (!e.target.closest('.ms')) openMs.value = null
}

let ro = null
onMounted(async () => {
  document.addEventListener('click', onDocClick)
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  window.addEventListener('keydown', onKey)
  measure()
  if (window.ResizeObserver && mapRef.value) {
    ro = new ResizeObserver(measure)
    ro.observe(mapRef.value)
  }
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/slp.json`)
    if (res.ok) SLP.value = await res.json()
  } catch (e) { /* 片区边界不可用时地图照常工作 */ }
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
  window.removeEventListener('keydown', onKey)
  if (selTimer) { clearTimeout(selTimer); selTimer = null }
  if (ro) ro.disconnect()
})

const tip = reactive({ show: false, left: 0, top: 0, st: null })
const tipDefs = computed(() => activeDefs.value.filter((e) => tip.st && tip.st[e.field] != null))
function showTip(st, e) {
  tip.st = st
  tip.show = true
  const wr = mapWrap.value.getBoundingClientRect()
  let left = e.clientX - wr.left + 14
  let top = e.clientY - wr.top + 12
  if (left + 230 > wr.width) left = e.clientX - wr.left - 230
  tip.left = left
  tip.top = top
}
function hideTip() { tip.show = false }
</script>

<style scoped>
.hydro-one .map-legend .lg-ic { width: 14px; height: 14px; flex: none; display: block; }
.hydro-one .lg-blink { animation: rpBlink 1s ease-in-out infinite; }
.hydro-one .lg-ring { animation: rpRingPulse 1.6s ease-in-out infinite; transform-origin: 7px 7px; }
@keyframes rpBlink {
  0%, 100% { opacity: 1; }
  50% { opacity: .22; }
}
@keyframes rpRingPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: .25; transform: scale(1.18); }
}
.hydro-one .blink-icon { animation: rpBlink 1s ease-in-out infinite; }
.hydro-one .map-legend i.wn { background: #e6a23c; box-shadow: 0 0 0 2px rgba(230, 162, 60, .18); }
.hydro-one .map-legend i.dg { background: #e05252; box-shadow: 0 0 0 2px rgba(224, 82, 82, .18); }
.tip-alarm { margin-left: 6px; padding: 1px 5px; border-radius: 3px; font-size: 11px; font-weight: 700; }
.tip-alarm.warn { background: #fdf1e0; color: #d48806; }
.tip-alarm.danger { background: #fdeaea; color: #d94646; }
.tip-alarm.muted { background: #eef0f3; color: #7b8794; }

/* ---- 水文要素开关：浮在地图右侧，浅色竖排，一个要素一行 ---- */
.map-elems {
  position: absolute; z-index: 12; right: 12px; bottom: 12px;
  transition: right .18s ease;
  display: flex; flex-direction: column; gap: 6px;
  padding: 8px 10px; border-radius: 5px;
  background: rgba(255, 255, 255, .94); border: 1px solid rgba(1, 125, 228, .22);
  box-shadow: 0 2px 10px rgba(23, 50, 74, .12);
}
.hydro-one.side-open .map-elems { right: 552px; }
.tg-row {
  display: flex; align-items: center; gap: 8px; padding: 0;
  border: none; background: none; cursor: pointer; font-family: inherit;
}
.tg-track {
  position: relative; flex: none; width: 34px; height: 19px; border-radius: 10px;
  background: #c3cbd5; transition: background .18s;
}
.tg-row.on .tg-track { background: #12b8a6; }
.tg-knob {
  position: absolute; top: 2px; left: 2px; width: 15px; height: 15px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .18); transition: transform .18s;
}
.tg-row.on .tg-knob { transform: translateX(15px); }
.tg-nm { font-size: 13px; color: #60707f; white-space: nowrap; }
.tg-row.on .tg-nm { color: #17324a; font-weight: 600; }

/* ---- 右侧统一面板（参考站网一张图） ---- */
.side-panel.hydro-side { width: 540px; }
.realtime.hydro-one.side-open .side-tab { right: 540px; }
.realtime.hydro-one.side-open .map-north,
.realtime.hydro-one.side-open .map-scale { right: 552px; }
.side-hd .hd-time {
  margin-left: auto; margin-right: 4px; flex: none;
  width: 168px; height: 18px; overflow: hidden; position: relative;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%);
}
.hd-time-in {
  position: absolute; top: 0; left: 0;
  white-space: nowrap; font-size: 12px; line-height: 18px; color: #8a94a3;
  font-weight: 400; font-variant-numeric: tabular-nums;
  animation: hdTick 10s linear infinite;
}
@keyframes hdTick {
  0% { transform: translateX(170px); }
  14% { transform: translateX(14px); }
  72% { transform: translateX(14px); }
  100% { transform: translateX(-150px); }
}
.side-hd .hd-ops { flex: none; }
.side-hd .hd-ops :deep(.btn-exp) { height: 26px; padding: 0 10px; font-size: 12.5px; }

.side-overview {
  flex: none; margin: 10px 12px 0; padding: 10px 12px 8px;
  background: linear-gradient(180deg, #f3f9ff 0%, #ffffff 100%);
  border: 1px solid #cfe3f8; border-radius: 5px;
  box-shadow: 0 1px 4px rgba(1, 125, 228, .06);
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
.sum-lead { font-size: 12.5px; line-height: 1.85; color: #35506a; text-align: justify; margin: 0; }
.sum-list { margin-top: 2px; }
.sum-list li {
  position: relative; padding-left: 13px;
  font-size: 12.5px; line-height: 1.85; color: #35506a; text-align: justify;
}
.sum-list li::before {
  content: '·'; position: absolute; left: 1px; top: 0;
  color: #017de4; font-weight: 700; font-size: 16px; line-height: 1.4;
}
.sum-list .sum-k { color: #1d6cbf; font-weight: 700; }
.sum-v { color: #35506a; }
.sum-num {
  border: none;
  background: none;
  padding: 0 1px;
  font-family: inherit;
  font-size: inherit;
  font-weight: 700;
  color: #017de4;
  cursor: pointer;
  text-decoration: underline dotted;
  line-height: inherit;
}
.sum-num:hover { color: #015fb0; text-decoration: underline; }
/* 下钻弹窗：沿用地图站点弹窗样式 */
.pop-mask {
  position: fixed; inset: 0; z-index: 2000;
  display: flex; align-items: center; justify-content: center;
  padding: 24px; background: rgba(13, 35, 58, .3);
}
.pop {
  width: 900px; max-width: 94%; max-height: 86vh;
  background: #fff; border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
  display: flex; flex-direction: column; overflow: hidden;
}
.pop-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 20px; background: linear-gradient(135deg, #1c86e8, #005db8); color: #fff;
}
.pop-title b { font-size: 17px; font-weight: 700; color: #fff; }
.pop-x {
  width: 28px; height: 28px; padding: 0; flex: none;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 50%;
  background: rgba(255, 255, 255, .12); color: #fff;
  font-size: 18px; line-height: 1; cursor: pointer;
}
.pop-x:hover { background: rgba(255, 255, 255, .28); }
.pop-body { flex: 1; min-height: 0; overflow: hidden; padding: 0; }
.det-body { padding: 14px 18px 18px; overflow: auto; }
.dt-scroll { max-height: 60vh; overflow: auto; border: 1px solid #edf1f6; border-radius: 4px; }

.side-filters { flex: none; padding: 10px 14px 8px; border-bottom: 1px solid #ebeef5; background: #fff; }
.filter-head { display: flex; align-items: center; gap: 10px; padding-bottom: 6px; border-bottom: 1px solid #f0f4f8; }
.filter-head .ft { font-size: 13px; font-weight: 700; color: #303133; white-space: nowrap; }
.filter-head .fb-note { margin-left: auto; font-size: 12px; color: #909399; white-space: nowrap; }
.filter-head .fr { font-size: 12px; color: #017de4; cursor: pointer; white-space: nowrap; }
.filter-head .fr:hover { text-decoration: underline; }
.filter-head .dimsw { flex: none; }
.filter-body { padding-top: 4px; }
.f-row { display: flex; align-items: center; gap: 8px; padding: 4px 0; }
.f-lb { flex: none; width: 52px; font-size: 12.5px; color: #95a3b3; white-space: nowrap; }
.f-row .ms { flex: 1; }
.f-inp {
  flex: 1; height: 28px; border: 1px solid #dcdfe6; border-radius: 3px;
  padding: 0 8px; font-size: 12.5px; font-family: inherit; color: #303133; outline: none; background: #fff;
}
.f-inp:focus { border-color: #017de4; }

.side-table table.dt { font-size: 12.5px; }
.side-table table.dt th { padding: 7px 4px; font-weight: 700; }
.side-table table.dt td { padding: 6px 4px; }
.side-table table.dt tbody tr { cursor: pointer; }
.side-table table.dt .nm { max-width: 104px; overflow: hidden; text-overflow: ellipsis; }
.side-table table.dt .riv { max-width: 70px; overflow: hidden; text-overflow: ellipsis; }
.al-lnk {
  border: none; background: none; padding: 0 2px; cursor: pointer; font-family: inherit;
  font-size: inherit; font-weight: 700; text-decoration: underline dotted;
}
.al-lnk.warn { color: #d48806; }
.al-lnk.danger { color: #e05252; }
.al-lnk.muted { color: #7b8794; }
.al-lnk.sel { background: rgba(1, 125, 228, .12); border-radius: 2px; }
.ap-hint { margin-top: 7px; font-size: 11px; color: var(--nav); display: flex; align-items: center; gap: 8px; }
.ap-hint button { border: none; background: none; color: var(--nav); cursor: pointer; text-decoration: underline; font-size: 11px; padding: 0; }

/* ---- 明细表告警高亮 ---- */
table.dt td.warn { color: #e05252; font-weight: 700; }
.badge { display: inline-block; padding: 1px 6px; border-radius: 3px; font-size: 11px; font-weight: 700; }
.badge.warn { background: #fdf1e0; color: #d48806; }
.badge.danger { background: #fdeaea; color: #d94646; }
.badge.muted { background: #eef0f3; color: #7b8794; }
</style>
