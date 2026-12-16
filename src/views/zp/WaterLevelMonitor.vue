<template>
  <div class="realtime" :class="{ 'side-open': sideOpen }">
    <!-- ============ 地图 ============ -->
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
          <radialGradient id="wlGlow">
            <stop offset="0%" stop-color="#017de4" stop-opacity=".4" />
            <stop offset="45%" stop-color="#017de4" stop-opacity=".13" />
            <stop offset="100%" stop-color="#017de4" stop-opacity="0" />
          </radialGradient>
          <radialGradient id="wlWarnGlow">
            <stop offset="0%" stop-color="#e5484d" stop-opacity=".45" />
            <stop offset="50%" stop-color="#e5484d" stop-opacity=".15" />
            <stop offset="100%" stop-color="#e5484d" stop-opacity="0" />
          </radialGradient>
          <filter id="wlMark" x="-60%" y="-60%" width="220%" height="220%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.1" flood-color="#17324a" flood-opacity="0.3" />
          </filter>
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

        <!-- 站点 -->
        <g
          v-for="(d, i) in rendered"
          :key="d.s.name"
          style="cursor: pointer"
          :transform="`translate(${d.x.toFixed(1)} ${d.y.toFixed(1)}) scale(${scaleK}) translate(${(-d.x).toFixed(1)} ${(-d.y).toFixed(1)})`"
          @mouseenter="showTip(d.s, $event)"
          @mouseleave="hideTip"
          @click.stop="openAnnual(d.s.name)"
        >
          <!-- 外发光 -->
          <circle
            :cx="d.x.toFixed(1)"
            :cy="d.y.toFixed(1)"
            :r="(d.r * 2.5).toFixed(1)"
            :fill="d.warn ? 'url(#wlWarnGlow)' : 'url(#wlGlow)'"
            class="st-glow"
            :style="{ animationDelay: ((i % 7) * 0.3).toFixed(2) + 's' }"
            pointer-events="none"
          />

          <!-- 低于目标：填充扩散脉冲 + 外圈 -->
          <g v-if="d.warn" pointer-events="none">
            <circle :cx="d.x.toFixed(1)" :cy="d.y.toFixed(1)" fill="rgba(229,72,77,.20)" :r="(d.r + 2).toFixed(1)">
              <animate attributeName="r" :values="`${d.r};${d.r + 16};${d.r}`" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values=".85;0;.85" dur="1.6s" repeatCount="indefinite" />
            </circle>
            <circle :cx="d.x.toFixed(1)" :cy="d.y.toFixed(1)" fill="none" stroke="#e5484d" stroke-width="1.6" :r="(d.r + 2).toFixed(1)">
              <animate attributeName="r" :values="`${d.r + 2};${d.r + 16};${d.r + 2}`" dur="1.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" values=".95;0;.95" dur="1.6s" repeatCount="indefinite" />
            </circle>
          </g>

          <!-- 选中圈 -->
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

          <!-- 点：国家重点河湖用菱形，上海市重点河道用圆 -->
          <template v-if="d.diamond">
            <rect
              :x="(d.x - d.r).toFixed(1)"
              :y="(d.y - d.r).toFixed(1)"
              :width="(d.r * 2).toFixed(1)"
              :height="(d.r * 2).toFixed(1)"
              :fill="d.c"
              stroke="#fff"
              stroke-width="1.2"
              filter="url(#wlMark)"
              :transform="`rotate(45 ${d.x.toFixed(1)} ${d.y.toFixed(1)})`"
            />
          </template>
          <circle v-else :cx="d.x.toFixed(1)" :cy="d.y.toFixed(1)" :r="d.r" :fill="d.c" stroke="#fff" stroke-width="1.2" filter="url(#wlMark)" />

          <!-- 标签 -->
          <g v-if="d.label" pointer-events="none">
            <rect
              :x="d.label[0].toFixed(1)"
              :y="(d.label[1] - 1).toFixed(1)"
              :width="d.w.toFixed(1)"
              :height="d.h"
              rx="2"
              :fill="d.on ? 'rgba(255,255,255,.97)' : 'rgba(255,255,255,.92)'"
              :stroke="d.warn ? 'rgba(229,72,77,.5)' : d.on ? '#017de4' : 'rgba(1,125,228,.28)'"
              :stroke-width="d.on ? 1 : .6"
            />
            <text :x="(d.label[0] + 3.5).toFixed(1)" :y="(d.label[1] + 8.5).toFixed(1)" font-size="8" fill="#17324a">{{ d.s.name }}</text>
            <text v-if="d.val != null" :x="(d.label[0] + 3.5).toFixed(1)" :y="(d.label[1] + 18.5).toFixed(1)" font-size="8" :fill="d.warn ? '#d43d42' : '#0b6bb5'">{{ d.val }}</text>
          </g>
        </g>
      </svg>

      <!-- 顶部统计（翻牌样式） -->
      <div class="map-stats">
        <div class="ms-card">
          <div class="ms-k">控制断面</div>
          <div class="ms-flap"><span :key="`c-${allStations.length}`" class="ms-v">{{ allStations.length }}<i>个</i></span></div>
        </div>
        <div class="ms-card">
          <div class="ms-k">达标</div>
          <div class="ms-flap"><span :key="`m-${meetCount}`" class="ms-v" style="color:#26a869">{{ meetCount }}<i>个</i></span></div>
        </div>
        <div class="ms-card">
          <div class="ms-k">低于目标</div>
          <div class="ms-flap"><span :key="`w-${warnCount}`" class="ms-v" style="color:#e5484d">{{ warnCount }}<i>个</i></span></div>
        </div>
        <div class="ms-card">
          <div class="ms-k">年度平均保障率</div>
          <div class="ms-flap"><span :key="`r-${annualRate}`" class="ms-v" style="color:#017de4">{{ annualRate }}<i>%</i></span></div>
        </div>
      </div>

      <!-- 图例 -->
      <div class="map-legend" :class="{ open: legendOpen }" @click.stop="legendOpen = !legendOpen">
        <div class="tl">图例 <span class="ar">{{ legendOpen ? '▾' : '▸' }}</span></div>
        <div v-show="legendOpen" class="lg-body">
          <div class="row"><i class="eco"></i> 跨省河湖</div>
          <div class="row"><i class="alloc"></i> 跨省江湖</div>
          <div class="row"><i class="sh"></i> 上海市重点河道</div>
          <div class="row"><i class="warn"></i> 低于目标</div>
        </div>
      </div>

      <div class="map-north" title="正北"><i></i><span>N</span></div>
      <div v-if="scaleBar" class="map-scale">
        <span class="num">{{ scaleBar.label }}</span>
        <i :style="{ width: scaleBar.w + 'px' }"></i>
      </div>

      <!-- 悬停提示 -->
      <div v-if="tip.show" class="map-tip" :style="{ left: tip.left + 'px', top: tip.top + 'px', display: 'block' }">
        <b>{{ tip.s.name }}</b> <span style="opacity: .7">{{ tip.s.district || tip.s.note || '—' }}</span><br />
        <template v-if="tip.m">
          {{ tip.m.kind === 'z' ? '水位' : '日均流量' }}
          <b :style="{ color: tip.m.below ? '#d43d42' : '#017de4' }">{{ fmt(tip.m.cur, tip.m.kind === 'q' ? 0 : 2) }} {{ tip.m.unit }}</b>
          （目标 {{ fmt(tip.m.tgt, tip.m.kind === 'q' ? 0 : 2) }} {{ tip.m.unit }}）<br />
          <span :style="tip.m.below ? 'color:#d43d42' : 'color:#26a869'">{{ tip.m.below ? '▼ 低于目标' : '▲ 达标' }}</span>
          <template v-if="tip.s.cl != null">　·　氯离子 <b>{{ fmt(tip.s.cl, 0) }} mg/L</b></template>
        </template>
      </div>

      <!-- 明细表伸缩按钮 -->
      <button class="side-tab" type="button" :title="sideOpen ? '收起明细表' : '展开明细表'" @click.stop="sideOpen = !sideOpen">
        <span class="ico">{{ sideOpen ? '›' : '‹' }}</span>
        <span class="lb">{{ sideOpen ? '收起' : '明细' }}</span>
      </button>

      <!-- 断面弹窗：过程线 / 质控数据 -->
      <div v-if="annual.show" class="an-mask" @click.self="closeAnnual">
        <div class="an-pop" @click.stop>
          <div class="an-hd">
            <div>
              <div class="an-title">{{ annual.name }}</div>
            </div>
            <button class="an-x" type="button" @click="closeAnnual">×</button>
          </div>

          <!-- 页签 -->
          <div class="an-tabs">
            <span :class="{ on: annualTab === 'line' }" @click="annualTab = 'line'">过程线</span>
            <span :class="{ on: annualTab === 'qc' }" @click="annualTab = 'qc'">质控数据</span>
            <span :class="{ on: annualTab === 'dispatch' }" @click="annualTab = 'dispatch'">调度记录</span>
          </div>

          <div v-if="annualTab === 'line' && annualData" class="an-bd">
            <div class="an-stats">
              <div class="an-stat">
                <span>期间均值</span>
                <b>{{ fmt(annualData.avg, annualData.isQ ? 0 : 2) }}<i>{{ annualData.unit }}</i></b>
              </div>
              <div class="an-stat">
                <span>期间最低</span>
                <b>{{ fmt(annualData.lo, annualData.isQ ? 0 : 2) }}<i>{{ annualData.unit }}</i></b>
              </div>
              <div class="an-stat">
                <span>低于目标天数</span>
                <b>{{ annualData.lowDays }}<i>天</i></b>
              </div>
              <div class="an-stat">
                <span>年度保障率</span>
                <b>{{ annualData.rate.toFixed(1) }}<i>%</i></b>
              </div>
            </div>

            <div class="an-chart">
              <BarChart v-if="annualOption" :option="annualOption" :height="0" />
            </div>
          </div>

          <!-- 质控数据页签 -->
          <div v-else-if="annualTab === 'qc'" class="an-qc">
            <div class="qc-cond">
              <label>月份</label>
              <input v-model="qcMonth" type="month" />
              <span class="qc-sp"></span>
              <button class="qc-ok" type="button" @click="confirmQcMonth">确认提交</button>
            </div>
            <div class="qc-cal-wrap">
              <QualityCalendar :station="qcStation" :month="qcMonth" />
            </div>
          </div>

          <!-- 调度记录页签 -->
          <div v-else-if="annualTab === 'dispatch'" class="an-dispatch">
            <div class="dp-bar">
              <span class="dp-t">共 {{ dispatchRows.length }} 条</span>
              <button class="dp-add" type="button" @click="dispatchModal = true">＋ 添加</button>
            </div>
            <div class="dp-scroll">
              <table class="dt">
                <thead>
                  <tr>
                    <th style="width: 56px">序号</th>
                    <th style="width: 160px">填写时间</th>
                    <th class="num" style="width: 120px">预降水位(m)</th>
                    <th>情况说明</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in dispatchRows" :key="r.id">
                    <td class="muted">{{ i + 1 }}</td>
                    <td>{{ r.time }}</td>
                    <td class="num">{{ r.level || '—' }}</td>
                    <td class="desc">{{ r.desc }}</td>
                  </tr>
                  <tr v-if="!dispatchRows.length">
                    <td colspan="4" class="empty">暂无调度记录</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <WarnPublishModal
          v-model="dispatchModal"
          :default-section="annual.name"
        />
      </div>

      <!-- 操作提示 toast -->
      <div v-if="toast.show" class="wl-toast">{{ toast.text }}</div>
    </div>

    <!-- ============ 右侧明细表 ============ -->
    <div class="rt-side" v-show="sideOpen">
      <!-- 综合情况（与明细表同版面，可收起） -->
      <div class="card sum-card" style="flex: none">
        <div class="hd hd-toggle" @click="summaryOpen = !summaryOpen">
          综合情况
          <span class="hd-time" title="监测时间"><span class="hd-time-in">{{ WL_TIME }}</span></span>
          <span class="hd-ar" :class="{ open: summaryOpen }"></span>
        </div>
        <div v-show="summaryOpen" class="bd sum-bd">
          <p class="sum-lead">{{ summary.lead }}</p>
          <ul class="sum-list">
            <li v-for="s in summary.items" :key="s.k">
              <span class="sum-k">{{ s.k }}：</span><span class="sum-v">{{ s.v }}</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- 明细表 -->
      <!-- 1. 跨省河湖生态流量(水位)管控断面 -->
      <div class="card eco-card" style="flex: none">
        <div class="hd hd-toggle" @click="cardOpen.eco = !cardOpen.eco">
          {{ WL_CAT.eco }}
          <span class="hd-ar" :class="{ open: cardOpen.eco }"></span>
        </div>
        <div v-show="cardOpen.eco" class="bd eco-bd">
          <table class="dt eco-tbl">
            <thead>
              <tr>
                <th style="width: 5%">序号</th>
                <th style="width: 15%">水资源<br />一级区</th>
                <th style="width: 17%">河湖</th>
                <th style="width: 20%">主要控制断面</th>
                <th style="width: 9%">指标</th>
                <th class="num" style="width: 12%">当前值</th>
                <th class="num" style="width: 12%">目标值</th>
                <th style="width: 10%">状态</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(r, i) in ecoList" :key="`${r.key}-${i}`"
                :class="{ sel: FS.sel === r.key }"
                @click="openAnnual(r.key)"
              >
                <td v-if="r.span" :rowspan="r.span" class="muted">{{ r.seq }}</td>
                <td v-if="r.span" :rowspan="r.span" class="zone">
                  <span>{{ r.zone }}</span><span>{{ r.zoneSub }}</span>
                </td>
                <td v-if="r.span" :rowspan="r.span" class="river" :title="r.river">{{ r.river }}</td>
                <td v-if="r.secSpan" :rowspan="r.secSpan" class="sec-text" :title="r.text">{{ r.text }}</td>
                <td class="ind">{{ r.indicator }}</td>
                <td class="num">
                  {{ r.metric ? `${fmt(r.metric.cur, r.metric.kind === 'z' ? 2 : 0)} ${r.metric.unit}` : '—' }}
                </td>
                <td class="num">
                  {{ r.metric ? `${fmt(r.metric.tgt, r.metric.kind === 'z' ? 2 : 0)} ${r.metric.unit}` : '—' }}
                </td>
                <td><span :class="['tag', r.below ? 'warn' : 'ok']">{{ r.below ? '不达标' : '达标' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 2. 跨省江湖水量分配控制 -->
      <div class="card" style="flex: none">
        <div class="hd hd-toggle" @click="cardOpen.alloc = !cardOpen.alloc">
          {{ WL_CAT.alloc }}
          <span class="hd-ar" :class="{ open: cardOpen.alloc }"></span>
        </div>
        <div v-show="cardOpen.alloc" class="bd eco-bd" style="padding: 0">
          <table class="dt eco-tbl alloc-tbl">
            <thead>
              <tr>
                <th style="width: 5%">序号</th>
                <th style="width: 15%">所属流域</th>
                <th style="width: 13%">河流名称</th>
                <th style="width: 21%">主要控制断面</th>
                <th style="width: 11%">指标</th>
                <th class="num" style="width: 12%">当前值</th>
                <th class="num" style="width: 13%">目标值</th>
                <th style="width: 10%">状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(a, i) in allocList" :key="`${a.key}-${i}`" :class="{ sel: FS.sel === a.key }" @click="openAnnual(a.key)">
                <td v-if="a.span" :rowspan="a.span" class="muted">{{ a.seq }}</td>
                <td v-if="a.span" :rowspan="a.span" class="river" :title="a.basin">{{ a.basin }}</td>
                <td v-if="a.span" :rowspan="a.span" class="river" :title="a.river">{{ a.river }}</td>
                <td class="sec-text" :title="a.text">{{ a.text }}</td>
                <td class="ind">{{ a.indicator }}</td>
                <td class="num">
                  {{ a.metric ? `${fmt(a.metric.cur, a.metric.kind === 'z' ? 2 : 0)} ${a.metric.unit}` : '—' }}
                </td>
                <td class="num">
                  {{ a.metric ? `${fmt(a.metric.tgt, a.metric.kind === 'z' ? 2 : 0)} ${a.metric.unit}` : '—' }}
                </td>
                <td><span :class="['tag', a.below ? 'warn' : 'ok']">{{ a.below ? '不达标' : '达标' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 3. 上海市重点河道控制断面 -->
      <div class="card" :style="{ flex: cardOpen.sh ? 1 : 'none' }">
        <div class="hd hd-toggle" @click="cardOpen.sh = !cardOpen.sh">
          {{ WL_CAT.sh }}
          <span class="hd-ar" :class="{ open: cardOpen.sh }"></span>
        </div>
        <div v-show="cardOpen.sh" class="bd eco-bd" style="padding: 0">
          <table class="dt eco-tbl sh-tbl">
            <thead>
              <tr>
                <th style="width: 6%">序号</th>
                <th style="width: 12%">行政区</th>
                <th style="width: 14%">河道名称</th>
                <th style="width: 23%">控制断面</th>
                <th class="num" style="width: 15%">当前值</th>
                <th class="num" style="width: 15%">目标值</th>
                <th style="width: 15%">状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in shList" :key="r.name" :class="{ sel: FS.sel === r.name }" @click="openAnnual(r.name)">
                <td class="muted">{{ r.idx }}</td>
                <td>{{ r.district }}</td>
                <td class="river" :title="r.river">{{ r.river }}</td>
                <td class="sh-name">
                  <b>{{ r.name }}</b>
                  <span v-if="r.dual" class="dual-tag">双控</span>
                </td>
                <td class="num" :class="{ 'below-val': r.below }">
                  {{ r.metric ? `${fmt(r.metric.cur, 2)} ${r.metric.unit}` : '—' }}
                </td>
                <td class="num">{{ r.metric ? `${fmt(r.metric.tgt, 2)} ${r.metric.unit}` : '—' }}</td>
                <td>
                  <span v-if="r.below" class="tag warn">低于目标</span>
                  <span v-else class="tag ok">达标</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  WL_TIME, isBelow, stationMetric,
  WL_ECO_GROUPS, WL_ALLOC_GROUPS, WL_SH_LIST, stationByName, WL_CAT,
  ecoRows, allocRows, shRows
} from '@/data/waterLevel'
import BarChart from '@/components/BarChart.vue'
import { ECO_SECTIONS } from '@/data/ecoFlow'
import { levelOf, flowOf, listDays, latestOverview } from '@/data/ecoWarn'
import { tileUrl, nextTileBase } from '@/utils/mapProj'
import { confirmMonth } from '@/store/ecoConfirm'
import QualityCalendar from './components/QualityCalendar.vue'
import WarnPublishModal from './components/WarnPublishModal.vue'
import { records as dispatchRecords } from '@/store/ecoWarnRecords'

/* ================= 投影：上海2000 城建坐标（与一张图瓦片格网一致） ================= */
const CJ = { ax: 95192.4, bx: -28.79, cx: -11561907.8, ay: 50.97, by: 110872.1, cy: -3469339.4 }
const CJ_DET = CJ.ax * CJ.by - CJ.bx * CJ.ay
const cjX = (lon, lat) => CJ.ax * lon + CJ.bx * lat + CJ.cx
const cjY = (lon, lat) => CJ.ay * lon + CJ.by * lat + CJ.cy
const cjLon = (x, y) => (CJ.by * (x - CJ.cx) - CJ.bx * (y - CJ.cy)) / CJ_DET
const cjLat = (x, y) => (CJ.ax * (y - CJ.cy) - CJ.ay * (x - CJ.cx)) / CJ_DET

const BBOX = { x0: -88000, x1: 82500, y0: -76000, y1: 79500 }
const MW = 1000
const X0 = BBOX.x0
const Y0 = BBOX.y1
const XS = BBOX.x1 - X0
const YS = Y0 - BBOX.y0
const MH = Math.round((MW * YS) / XS)

function proj(lon, lat) {
  return [((cjX(lon, lat) - X0) / XS) * MW, ((Y0 - cjY(lon, lat)) / YS) * MH]
}

/* ================= OneMap 底图瓦片（统一走 utils/mapProj） ================= */
const WORLD = 40075016.69
const WORLD_HALF = 20037508.342787
const TILE_FALLBACK = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile'
const fallbackUrl = (z, x, y) => `${TILE_FALLBACK}/${z}/${y}/${x}`
const tileErr = ref(0)
const tileOk = ref(false)
const tileVer = ref(0) // 切换瓦片源后自增，触发瓦片重算
const useFallback = computed(() => !tileOk.value && tileErr.value >= 3)
/** 瓦片连续失败：先尝试切换到下一个瓦片源（同源反代 → 直连），全部失败才退到备用底图 */
function onTileError() {
  if (tileOk.value) return
  tileErr.value += 1
  if (tileErr.value >= 3 && nextTileBase()) {
    tileErr.value = 0
    tileVer.value += 1
  }
}
function onTileLoad() { tileOk.value = true }

/* ================= 缩放 / 平移 ================= */
const mapRef = ref(null)
const mapWrap = ref(null)
const sideOpen = ref(true)
const legendOpen = ref(true)
/** 综合情况折叠状态 */
const summaryOpen = ref(true)
/** 右侧三张分类卡片的展开/收起（客户最关注上海市重点河道，其余两项默认收起） */
const cardOpen = reactive({ eco: false, alloc: false, sh: true })
const view = reactive({ x: 0, y: 0, w: MW, h: MH })
const vb = computed(() => `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`)
const scaleK = computed(() => Number((view.w / MW).toFixed(4)))
const scaleBar = computed(() => {
  if (!px.w || !view.w) return null
  const mPerPx = ((XS / MW) * view.w) / px.w
  if (!isFinite(mPerPx) || mPerPx <= 0) return null
  const steps = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000, 100000, 200000]
  let best = steps[0]
  for (const s of steps) if (Math.abs(s / mPerPx - 90) < Math.abs(best / mPerPx - 90)) best = s
  return { w: Math.max(44, Math.round(best / mPerPx)), label: best >= 1000 ? `${best / 1000} km` : `${best} m` }
})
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
function viewAR() { return px.w && px.h ? px.w / px.h : MW / MH }
let fitted = false
/* 默认视角（客户确认的初始视野）：未被明细表遮挡的区域 = 市域宽度的 97%，中心略偏西北 */
const HOME = { visibleW: 0.97, cx: 0.5085, cy: 0.486 }
/** 地图铺满内容区，右侧明细表悬浮其上；返回未被遮挡的地图宽度（px） */
function visibleMapWidth() {
  if (!sideOpen.value || !mapWrap.value) return px.w
  const panel = mapWrap.value.parentElement?.querySelector('.rt-side')
  if (panel) {
    const wr = mapWrap.value.getBoundingClientRect()
    const pr = panel.getBoundingClientRect()
    const v = pr.left - wr.left - 2
    if (v > 200) return v
  }
  return Math.max(320, px.w - 622)
}
function fitView() {
  const ar = viewAR()
  const visW = visibleMapWidth()
  // view.w 覆盖整幅地图（含被明细表遮住的部分），可见区正好呈现市域宽度的 97%
  const w = MW * HOME.visibleW * (px.w / visW)
  const h = w / ar
  view.w = w
  view.h = h
  view.x = MW * HOME.cx - (visW / px.w) * w / 2
  view.y = MH * HOME.cy - h / 2
  clampView()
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
// 允许把地图拖出边界一点，否则默认视角下某个方向会完全拖不动
const PAN_PAD = 0.5
function clampAxis(v, size, box) {
  const pad = size * PAN_PAD
  if (size <= box) return Math.min(Math.max(-pad, v), box - size + pad)
  return Math.min(Math.max(box - size - pad, v), pad)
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
  tileVer.value // 依赖瓦片源版本，切换源后重新生成 URL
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

/* ================= 站点渲染 ================= */
// 地图上 = 跨省河湖（菱形绿）+ 跨省江湖（菱形紫）+ 上海市重点河道（圆形蓝）
const ecoStations = WL_ECO_GROUPS.flatMap((g) => g.sections.map((sec) => stationByName(sec.key))).filter(Boolean)
const allocStations = WL_ALLOC_GROUPS.flatMap((g) => g.sections.map((sec) => stationByName(sec.key))).filter(Boolean)
const shStations = WL_SH_LIST.map((x) => stationByName(x.key)).filter(Boolean)
// 同一断面可能跨两类（如松浦大桥），地图只画一个点，按「跨省江湖 > 跨省河湖 > 上海河道」优先取色
const stationSeen = new Set()
const allStations = [
  ...allocStations.map((s) => ({ ...s, cat: 'alloc' })),
  ...ecoStations.map((s) => ({ ...s, cat: 'eco' })),
  ...shStations.map((s) => ({ ...s, cat: 'sh' }))
].filter((s) => {
  if (stationSeen.has(s.name)) return false
  stationSeen.add(s.name)
  return true
})
const CAT_COLOR = { eco: '#26a869', alloc: '#8A63D2', sh: '#017de4' }

/* 右侧三张分类表 */
const ecoList = ecoRows()
const allocList = allocRows()
const shList = shRows()

const FS = reactive({ sel: null })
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

function textW(s) {
  let w = 0
  for (const ch of s) w += ch.charCodeAt(0) > 255 ? 8 : 4.6
  return w
}

const meetCount = allStations.filter((s) => !isBelow(s)).length
const warnCount = allStations.filter((s) => isBelow(s)).length

const rendered = computed(() => {
  const k = view.w / MW
  const showVal = view.w <= MW * 1.6
  const placed = []
  const tryPlace = (x, y, w, h, skip) => {
    for (let i = 0; i < placed.length; i++) {
      if (i === skip) continue
      const r = placed[i]
      if (x < r.x + r.w + 5 && x + w + 5 > r.x && y < r.y + r.h + 4 && y + h + 4 > r.y) return false
    }
    placed.push({ x, y, w, h }); return true
  }
  const pts = allStations.map((s) => {
    const [x, y] = proj(s.lon, s.lat)
    return { s, x, y }
  })
  for (const p of pts) {
    const rr = (p.s.cat !== 'sh' ? 4 : 3.6) + 6
    placed.push({ x: p.x - rr * k, y: p.y - rr * k, w: rr * 2 * k, h: rr * 2 * k })
  }
  return pts.map(({ s, x, y }, idx) => {
    const m = stationMetric(s)
    const warn = !!m && m.below
    const diamond = s.cat !== 'sh'
    const c = warn ? '#e5484d' : (CAT_COLOR[s.cat] || '#017de4')
    const on = FS.sel === s.name
    const r = on ? 5 : diamond ? 4 : 3.6
    const val = m ? `${fmt(m.cur, m.kind === 'q' ? 0 : 2)} ${m.unit}` : null
    const nmw = textW(s.name) + 7
    const vw = showVal && val ? textW(val) + 7 : 0
    const w = Math.max(nmw, vw)
    const h = showVal && val ? 23 : 13
    const bw = w * k
    const bh = h * k
    const g = on ? 2 : 0
    const cands = [
      { ox: 7 + g, oy: -15 - g },
      { ox: -w - 7 - g, oy: -15 - g },
      { ox: 7 + g, oy: 5 + g },
      { ox: -w - 7 - g, oy: 5 + g }
    ]
    let pos = null
    for (const c of cands) {
      if (tryPlace(x + c.ox * k, y + c.oy * k, bw, bh, idx)) { pos = c; break }
    }
    if (!pos && on) pos = cands[0]
    const label = pos ? [x + pos.ox, y + pos.oy] : null
    return { s, x, y, c, r, on, warn, diamond, val: (showVal ? val : null), w, h, label }
  })
})

function fmt(v, d = 2) { return (v == null || isNaN(v)) ? '—' : Number(v).toFixed(d) }

function onMapClick() {
  if (drag.moved) { drag.moved = false; return }
  clearSel()
}

/* ================= 年度过程线 + 年度平均保障率 ================= */
const WL_DATE = WL_TIME.slice(0, 10)          // '2026-11-12'
const WL_START = `${WL_DATE.slice(0, 4)}-01-01`
const AUX_ECO_NAME = { '淀山湖·元荡': '元荡' }
/** 地图站名 → ECO_SECTIONS 下标（9 个重点河道同名，国家重点河湖「淀山湖·元荡」在 ECO 里叫「元荡」） */
function ecoIndex(name) {
  const n = AUX_ECO_NAME[name] || name
  return ECO_SECTIONS.findIndex((s) => s.name === n)
}

const annual = reactive({ show: false, name: '', idx: -1 })

const annualData = computed(() => {
  if (annual.idx < 0) return null
  const s = ECO_SECTIONS[annual.idx]
  const isQ = s.metric === 'q'
  const target = isQ ? s.q : s.z
  const unit = isQ ? 'm³/s' : 'm'
  const days = listDays(WL_START, WL_DATE)
  const series = days.map((d) => ({
    label: `${d.m}/${d.d}`,
    value: isQ ? flowOf(annual.idx, d.y, d.m, d.d) : levelOf(annual.idx, d.y, d.m, d.d)
  }))
  let sum = 0
  let lo = Infinity
  let met = 0
  series.forEach((p) => {
    sum += p.value
    if (p.value < lo) lo = p.value
    if (p.value >= target) met += 1
  })
  return {
    name: annual.name,
    isQ,
    target,
    unit,
    series,
    days: series.length,
    avg: sum / series.length,
    lo,
    lowDays: series.length - met,
    rate: (met / series.length) * 100
  }
})

const annualOption = computed(() => {
  const d = annualData.value
  if (!d) return null
  const vals = d.series.map((p) => p.value)
  const lo = Math.min(...vals, d.target)
  const hi = Math.max(...vals, d.target)
  const pad = Math.max((hi - lo) * 0.18, d.isQ ? 2 : 0.02)
  return {
    grid: { left: 66, right: 24, top: 34, bottom: 30 },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const p = d.series[ps[0].dataIndex]
        if (!p) return ''
        const diff = p.value - d.target
        const tip = diff >= 0
          ? `高于目标 ${fmt(diff, d.isQ ? 0 : 2)} ${d.unit}`
          : `低于目标 ${fmt(Math.abs(diff), d.isQ ? 0 : 2)} ${d.unit}`
        return `${d.name} ${p.label}<br/>${d.isQ ? '日均流量' : '日均水位'}：<b>${fmt(p.value, d.isQ ? 0 : 2)}</b> ${d.unit}<br/>${tip}`
      }
    },
    xAxis: {
      type: 'category',
      data: d.series.map((p) => p.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { fontSize: 10, color: '#909399', margin: 8, hideOverlap: true }
    },
    yAxis: {
      type: 'value',
      min: Number((lo - pad).toFixed(d.isQ ? 0 : 2)),
      max: Number((hi + pad).toFixed(d.isQ ? 0 : 2)),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#606266', formatter: (v) => fmt(v, d.isQ ? 0 : 2) },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: [
      {
        name: d.isQ ? '日均流量' : '日均水位',
        type: 'line',
        smooth: 0.2,
        showSymbol: false,
        symbolSize: 4,
        lineStyle: { width: 2, color: '#017de4' },
        itemStyle: { color: '#017de4' },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(1,125,228,.22)' },
              { offset: 1, color: 'rgba(1,125,228,.02)' }
            ]
          }
        },
        data: d.series.map((p) => p.value),
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#26a869', type: 'dashed', width: 1.5 },
          label: {
            formatter: `生态目标 ${fmt(d.target, d.isQ ? 0 : 2)} ${d.unit}`,
            position: 'insideEndTop',
            color: '#26a869',
            fontSize: 11
          },
          data: [{ yAxis: d.target }]
        }
      }
    ]
  }
})

/** 今年以来平均保障率：12 个断面「年初至今」保障率的均值 */
const annualRate = computed(() => {
  const ov = latestOverview(WL_DATE)
  if (!ov.length) return '—'
  return (ov.reduce((a, r) => a + r.rate, 0) / ov.length).toFixed(1)
})

/** 综合情况：先给结论，再分项说明（客户口径） */
const summary = computed(() => {
  const metricText = (st) => {
    const m = stationMetric(st)
    if (!m) return '—'
    return `${fmt(m.cur, m.kind === 'z' ? 2 : 0)} ${m.unit}`
  }
  const statOf = (arr) => {
    const bad = arr.filter((st) => isBelow(st))
    return {
      n: arr.length,
      ok: arr.length - bad.length,
      bad,
      badText: bad.map((st) => `${st.name}（${metricText(st)}）`).join('、'),
      badNames: bad.map((st) => st.name).join('、')
    }
  }
  const all = statOf(allStations)
  const eco = statOf(ecoStations)
  const sh = statOf(shStations)
  const a1 = allocStations[0]
  const am = a1 ? stationMetric(a1) : null
  const rateNum = Number(annualRate.value)
  const rate = Number.isFinite(rateNum) ? rateNum : annualRate.value

  const lead = all.bad.length
    ? `全市 ${all.n} 个控制断面，达标 ${all.ok} 个，低于目标 ${all.bad.length} 个，其中，${all.badText}低于目标值，需重点关注。具体情况如下：`
    : `全市 ${all.n} 个控制断面全部达标。具体情况如下：`

  return {
    lead,
    items: [
      {
        k: '跨省河湖',
        v: eco.bad.length
          ? `共 ${eco.n} 个断面，达标 ${eco.ok} 个，低于目标 ${eco.bad.length} 个（${eco.badNames}）。`
          : `${eco.n} 个断面全部达标。`
      },
      {
        k: '跨省江湖',
        v: a1 && am
          ? `${a1.name}${isBelow(a1) ? '未达标' : '达标'}（净泄流量 ${metricText(a1)}，目标 ${fmt(am.tgt, 0)} ${am.unit}）。`
          : '—'
      },
      {
        k: '上海市重点河道',
        v: sh.bad.length
          ? `${sh.n} 个断面，达标 ${sh.ok} 个，低于目标 ${sh.bad.length} 个（${sh.badNames}）。`
          : `${sh.n} 个断面全部达标。`
      },
      {
        k: '年度保障率',
        v: `今年以来，各控制断面平均年度保障率 ${rate}%。`
      }
    ]
  }
})

function openAnnual(name) {
  if (drag.moved) { drag.moved = false; return } // 拖图松手这次 click 不弹窗
  const idx = ecoIndex(name)
  if (idx < 0) return
  setSel(name)
  annual.name = name
  annual.idx = idx
  annual.show = true
  annualTab.value = 'line'
  prepareQc()
}
function closeAnnual() { annual.show = false }

/* ---------- 弹窗内的「质控数据」页签 ---------- */
const annualTab = ref('line')
const qcMonth = ref('')
/** 弹窗内质控使用的断面名（ECO_SECTIONS 口径，如 淀山湖·元荡 → 元荡） */
const qcStation = computed(() => (annual.idx >= 0 ? ECO_SECTIONS[annual.idx].name : ''))

function prepareQc() {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - 1)
  qcMonth.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function confirmQcMonth() {
  if (!qcStation.value) return
  confirmMonth(qcStation.value, qcMonth.value)
  showToast(`已提交 ${qcStation.value} ${qcMonth.value} 质控数据`)
}

/* ---------- 弹窗内的「调度记录」页签 ---------- */
const dispatchModal = ref(false)
const dispatchRows = computed(() =>
  dispatchRecords.value.filter((r) => r.section === annual.name)
)

const toast = reactive({ show: false, text: '' })
let toastTimer = null
function showToast(text) {
  toast.text = text
  toast.show = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.show = false }, 2400)
}

function onKey(e) {
  if (e.key !== 'Escape') return
  if (annual.show) { closeAnnual(); return }
  clearSel()
}
function onDocClick(e) { if (!e.target.closest('.ms')) openMs.value = null }
const openMs = ref(null)

let ro = null
onMounted(() => {
  document.addEventListener('click', onDocClick)
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  window.addEventListener('keydown', onKey)
  measure()
  if (window.ResizeObserver && mapRef.value) {
    ro = new ResizeObserver(measure)
    ro.observe(mapRef.value)
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
  window.removeEventListener('keydown', onKey)
  if (selTimer) { clearTimeout(selTimer); selTimer = null }
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null }
  if (ro) ro.disconnect()
})

// 悬停提示
const tip = reactive({ show: false, left: 0, top: 0, s: null, m: null })
function showTip(s, e) {
  tip.s = s
  tip.m = stationMetric(s)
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
/* 右侧面板加宽：容纳「跨省河湖」8 列表格 */
.rt-side { width: 600px; }
.realtime.side-open .side-tab { right: 600px; }
.realtime.side-open .map-north,
.realtime.side-open .map-scale { right: 612px; }

/* 地图顶部统计：翻牌卡片 */
.map-stats {
  position: absolute; top: 12px; left: calc(50% - 300px); transform: translateX(-50%);
  z-index: 7; display: flex; gap: 10px; pointer-events: none;
}
.ms-card {
  width: 140px; padding: 8px 14px 6px; border-radius: 6px;
  text-align: center;
  background: #fff; border: 1px solid rgba(23, 50, 74, .12);
  box-shadow: 0 4px 14px rgba(23, 50, 74, .12);
}
.ms-k { font-size: 12px; color: #7f8a99; text-align: center; }
.ms-flap {
  position: relative; height: 36px; margin-top: 2px; overflow: hidden;
  display: flex; align-items: center; justify-content: center; perspective: 220px;
}
.ms-v {
  display: inline-flex; align-items: baseline; gap: 2px;
  font-size: 24px; font-weight: 800; line-height: 1; color: #17324a;
  font-variant-numeric: tabular-nums;
  animation: msFlip .55s cubic-bezier(.3, .7, .4, 1);
}
.ms-v i { font-style: normal; font-size: 12px; font-weight: 500; color: #7f8a99; }
@keyframes msFlip {
  0% { transform: rotateX(-90deg); opacity: 0; }
  60% { transform: rotateX(8deg); opacity: 1; }
  100% { transform: rotateX(0); opacity: 1; }
}

/* 分类卡片：标题行可点击展开 / 收起，右侧圆形箭头按钮 */
.card > .hd.hd-toggle { cursor: pointer; user-select: none; }
.card > .hd.hd-toggle:hover { background: #f1f5fa; }
.card > .hd .hd-ar {
  margin-left: auto; width: 18px; height: 18px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 50%; background: #eaf1f9;
  transition: background .15s;
}
.card > .hd .hd-ar::before {
  content: ''; width: 6px; height: 6px;
  border-right: 1.5px solid #4a6785; border-bottom: 1.5px solid #4a6785;
  transform: rotate(45deg) translate(-1px, -1px);
  transition: transform .2s;
}
.card > .hd .hd-ar.open::before {
  transform: rotate(-135deg) translate(-1px, -1px);
}
.card > .hd.hd-toggle:hover .hd-ar { background: #dceafa; }

/* 跨省河湖表格：固定列宽，不出横向滚动条；过长断面名省略并悬停显示 */
.eco-card .bd.eco-bd { padding: 0; overflow-y: auto; overflow-x: hidden; }
.eco-tbl { width: 100%; table-layout: fixed; font-size: 12.5px; }
.eco-tbl th { padding: 6px 4px; white-space: nowrap; text-align: center; font-size: 12.5px; }
.eco-tbl td {
  padding: 6px 4px; font-size: 12.5px; text-align: center;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.eco-tbl td.num { white-space: nowrap; }
.eco-tbl .zone {
  /* color: #5b6b7b;  */
  font-size: 12.5px; line-height: 1.5;
}
.eco-tbl .zone span { display: block; }
.eco-tbl .river {
  /* color: #35506a;  */
  font-size: 12.5px; line-height: 1.5;
}
.eco-tbl .sec-text { text-align: center; }

/* 上海市重点河道：名称类列靠左对齐，数值 / 状态保持居中 */
.sh-tbl thead tr > th:nth-child(-n + 4),
.sh-tbl tbody tr > td:nth-child(-n + 4) { text-align: left; padding-left: 10px; }
.sh-tbl thead tr > th:nth-child(1),
.sh-tbl tbody tr > td:nth-child(1) { padding-left: 6px; }
/* 低于目标的当前值统一用警示红，与状态列「低于目标」同色 */
.sh-tbl tbody tr > td.below-val { color: #d43d42; font-weight: 700; }

/* 上海市重点河道：控制断面 + 双控标签 */
.sh-tbl .sh-name { text-align: left; white-space: nowrap; }
.dual-tag {
  display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 8px;
  font-size: 11px; line-height: 16px; color: #b06a1a; background: #fdf3e4;
  vertical-align: 1px;
}
.eco-tbl .ind { text-align: center; color: #35506a; font-size: 12.5px; }
.eco-tbl .tag { padding: 1px 6px; font-size: 11.5px; }

/* 年度过程线弹窗 */
.an-mask {
  position: absolute; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center;
  padding: 22px; background: rgba(13, 35, 58, .36);
}
/* 尺寸参考【站网一张图】的站点弹窗：1020 宽、82% 高 */
.an-pop {
  width: min(1020px, 96%);
  height: 82%; max-height: calc(100% - 24px);
  overflow: hidden; background: #fff;
  border-radius: 8px; box-shadow: 0 18px 48px rgba(10, 35, 60, .38);
  display: flex; flex-direction: column;
}

/* 弹窗页签 */
.an-tabs {
  flex: none; display: flex; gap: 4px; padding: 0 18px;
  border-bottom: 1px solid #e6ebf2;
}
.an-tabs span {
  padding: 8px 16px; font-size: 14px; color: #5b6b7b; cursor: pointer; user-select: none;
  border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.an-tabs span:hover { color: #017de4; }
.an-tabs span.on { color: #017de4; border-bottom-color: #017de4; font-weight: 700; }

/* 质控页签 */
.an-qc { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 10px 16px 10px; gap: 8px; }
.qc-cond { flex: none; display: flex; align-items: center; gap: 10px; }
.qc-cond label { font-size: 13px; color: #5b6b7b; }
.qc-cond input[type="month"] {
  height: 32px; padding: 0 10px; border: 1px solid #dbe2ea; border-radius: 6px;
  font-size: 13.5px; font-family: inherit; color: #303133; outline: none; background: #fff;
}
.qc-cond input:focus { border-color: #017de4; }
.qc-sp { flex: 1; }
.qc-ok {
  height: 32px; padding: 0 16px; border: none; border-radius: 6px;
  background: #017de4; color: #fff; font-size: 13.5px; font-weight: 600;
  font-family: inherit; cursor: pointer;
}
.qc-ok:hover { background: #0b6bb5; }
.qc-cal-wrap { flex: 1; min-height: 0; display: flex; }

/* 调度记录页签 */
.an-dispatch { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 12px 18px 0; gap: 10px; }
.dp-bar { flex: none; display: flex; align-items: center; }
.dp-t { font-size: 13px; color: #8296a8; }
.dp-add {
  margin-left: auto; height: 32px; padding: 0 16px; border: 1px solid #017de4;
  border-radius: 6px; background: #fff; color: #017de4; font-size: 13.5px;
  font-family: inherit; cursor: pointer;
}
.dp-add:hover { background: #eaf4fe; }
.dp-scroll { flex: 1; min-height: 0; overflow: auto; }
.dp-scroll table.dt td { height: 40px; }
.dp-scroll .desc { text-align: left; max-width: 520px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.an-hd {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  padding: 18px 22px 14px; background: linear-gradient(135deg, #1c86e8, #005db8); color: #fff;
}
.an-title { font-size: 17px; font-weight: 700; }
.an-sub { font-size: 12px; opacity: .85; margin-top: 4px; }
.an-x {
  width: 28px; height: 28px; padding: 0; flex: none;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 50%;
  background: rgba(255, 255, 255, .12); color: #fff; font-size: 18px; line-height: 1; cursor: pointer;
}
.an-x:hover { background: rgba(255, 255, 255, .28); }
.an-bd {
  flex: 1; min-height: 0; overflow: auto; padding: 18px 22px 18px;
  display: flex; flex-direction: column;
}
.an-stats { display: flex; gap: 10px; }
.an-stat {
  flex: 1; padding: 9px 12px; border: 1px solid #dde8f7; border-radius: 6px;
  background: linear-gradient(180deg, #f5f9ff, #eaf2fd);
}
.an-stat > span { display: block; font-size: 12px; color: #7f8a99; }
.an-stat > b {
  display: block; margin-top: 2px; font-size: 20px; line-height: 1.25;
  color: #1a7ae0; font-variant-numeric: tabular-nums;
}
.an-stat > b i { font-size: 12px; font-weight: 400; font-style: normal; margin-left: 3px; opacity: .8; }
.an-chart { flex: 1; min-height: 260px; margin-top: 12px; }
.an-ft { display: flex; justify-content: flex-end; gap: 12px; padding: 10px 22px 20px; }
.an-btn {
  height: 36px; padding: 0 24px; border: 1px solid #dcdfe6; border-radius: 6px;
  background: #fff; color: #5b6b7b; font-size: 14px; cursor: pointer;
}
.an-btn:hover { border-color: #017de4; color: #017de4; }

/* 综合情况（与明细表同版面） */
.sum-card .bd.sum-bd { padding: 12px 14px; overflow-y: auto; max-height: 300px; }

/* 标题栏右侧：监测时间（横向滚动） */
.sum-card .hd .hd-time {
  margin-left: auto; margin-right: 10px;
  width: 168px; height: 18px; overflow: hidden; position: relative;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%);
}
.sum-card .hd .hd-time-in {
  position: absolute; top: 0; left: 0;
  white-space: nowrap; font-size: 12px; line-height: 18px; color: #8a94a3;
  font-variant-numeric: tabular-nums;
  animation: hdTick 10s linear infinite;
}
.sum-card .hd .hd-ar { margin-left: 0; }
/* 滚入 → 停留可读 → 滚出 → 循环 */
@keyframes hdTick {
  0% { transform: translateX(170px); }
  14% { transform: translateX(14px); }
  72% { transform: translateX(14px); }
  100% { transform: translateX(-150px); }
}
.sum-lead { font-size: 13px; line-height: 1.85; color: #4a5b6d; text-align: justify; }
.sum-list { margin-top: 4px; }
.sum-list li {
  position: relative; padding-left: 13px;
  font-size: 13px; line-height: 1.85; color: #4a5b6d; text-align: justify;
}
.sum-list li::before {
  content: '·'; position: absolute; left: 1px; top: 0;
  color: #017de4; font-weight: 700; font-size: 16px; line-height: 1.4;
}
.sum-list .sum-k { color: #1d6cbf; font-weight: 700; }
.sum-v { color: #4a5b6d; }

/* 三张分类表：表头统一弱化，不与上方标题抢视觉 */
.eco-tbl thead th {
  background: #fcfdfe; color: #98a4b2; font-weight: 500; font-size: 12px;
  border-bottom: 1px solid #eef2f6;
}

/* 图例补充配色 */
.map-legend i.sh { background: #017de4; box-shadow: 0 0 0 2px rgba(1, 125, 228, .14); }
.map-legend i.warn { background: #e5484d; box-shadow: 0 0 0 2px rgba(229, 72, 77, .16); }
.map-legend i.eco,
.map-legend i.alloc {
  width: 9px; height: 9px; border-radius: 0; transform: rotate(45deg); margin: 1px;
}
.map-legend i.eco { background: #26a869; box-shadow: 0 0 0 2px rgba(38, 168, 105, .16); }
.map-legend i.alloc { background: #8A63D2; box-shadow: 0 0 0 2px rgba(138, 99, 210, .16); }

/* 国家重点河湖：站点名后的氯离子指标（同格内显示，不另占一行） */
.cl-inline {
  margin-left: 6px; padding: 0 6px; border-radius: 8px;
  font-size: 11px; line-height: 16px; color: #7b8794; background: #eef2f7;
  white-space: nowrap;
}
.cl-inline.warn { color: #b06a1a; background: #fdf3e4; }

/* 表格状态标签 */
.tag.warn,
.tag.ok {
  display: inline-block; padding: 1px 8px; border-radius: 10px;
  font-size: 12px; line-height: 1.6; font-weight: 500;
}
.tag.warn { color: #d43d42; background: #fdecec; }
.tag.ok { color: #1f9d62; background: #e8f6ee; }

/* 预警发布按钮 */
.wl-pub {
  position: absolute; right: 10px; top: 58px; z-index: 6;
  display: flex; align-items: center; gap: 4px; height: 30px; padding: 0 15px;
  background: linear-gradient(180deg, #f5584e, #e5484d); color: #fff;
  font-size: 13px; font-weight: 700; border: none; border-radius: 15px; cursor: pointer;
  box-shadow: 0 3px 10px rgba(229, 72, 77, .35);
  transition: filter .15s ease;
}
.wl-pub:hover { filter: brightness(1.06); }

/* 预警发布弹窗 */
.wl-mask {
  position: absolute; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center;
  padding: 22px; background: rgba(13, 35, 58, .36);
}
.wl-pop {
  width: min(580px, 96%); overflow: hidden; background: #fff;
  border-radius: 10px; box-shadow: 0 24px 60px rgba(10, 35, 60, .4);
}
.wl-pop-hd {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  padding: 20px 24px 16px;
  background: linear-gradient(135deg, #f5594f, #d9382f);
  color: #fff;
}
.wl-pop-title { font-size: 18px; font-weight: 700; letter-spacing: .5px; }
.wl-pop-sub { font-size: 12px; opacity: .85; margin-top: 5px; line-height: 1.5; }
.wl-x {
  width: 28px; height: 28px; padding: 0; flex: none;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 50%;
  background: rgba(255, 255, 255, .12); color: #fff; font-size: 18px; line-height: 1; cursor: pointer;
}
.wl-x:hover { background: rgba(255, 255, 255, .28); }
.wl-pop-bd { padding: 24px 24px 6px; display: flex; flex-direction: column; gap: 18px; }
.wl-field { display: flex; align-items: flex-start; gap: 14px; }
.wl-field label { flex: none; width: 72px; padding-top: 8px; font-size: 14px; color: #3a4a5a; font-weight: 500; }
.wl-field select, .wl-field input, .wl-field textarea {
  flex: 1; border: 1px solid #dcdfe6; border-radius: 6px; padding: 8px 12px;
  font-size: 14px; font-family: inherit; color: #303133; outline: none; background: #fff;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.wl-field select, .wl-field input { height: 40px; }
.wl-field textarea { resize: vertical; line-height: 1.6; min-height: 92px; }
.wl-field select:focus, .wl-field input:focus, .wl-field textarea:focus {
  border-color: #017de4; box-shadow: 0 0 0 3px rgba(1, 125, 228, .12);
}
.wl-unit { align-self: center; color: #8296a8; font-size: 14px; }
.wl-pop-ft { display: flex; justify-content: flex-end; gap: 12px; padding: 18px 24px 24px; }
.wl-btn {
  height: 40px; padding: 0 30px; border: 1px solid #dcdfe6; border-radius: 6px;
  background: #fff; color: #5b6b7b; font-size: 14px; cursor: pointer;
}
.wl-btn.primary {
  border-color: #e5484d; background: linear-gradient(180deg, #f5584e, #e5484d);
  color: #fff; font-weight: 600; box-shadow: 0 4px 14px rgba(229, 72, 77, .32);
}
.wl-btn.primary:disabled { opacity: .5; cursor: not-allowed; box-shadow: none; }

/* toast */
.wl-toast {
  position: absolute; left: 50%; top: 16px; transform: translateX(-50%); z-index: 50;
  background: rgba(23, 50, 74, .92); color: #fff; font-size: 13px;
  padding: 8px 16px; border-radius: 4px; box-shadow: 0 6px 18px rgba(23, 50, 74, .28);
}
</style>
