<template>
  <div class="ew">
    <!-- 查询条件：一行主条件 -->
    <div class="io-cond">
      <div class="io-fld">
        <label>监测日期</label>
        <input v-model="date" type="date" min="2024-01-01" max="2026-12-31" style="width: 150px" />
      </div>
      <div class="io-fld">
        <label>行政区</label>
        <select v-model="dist" style="width: 128px">
          <option value="">全部</option>
          <option v-for="d in DISTRICTS" :key="d" :value="d">{{ d }}</option>
        </select>
      </div>
      <div class="io-fld">
        <label>站点</label>
        <input v-model="kw" type="text" placeholder="站名 / 站码 / 河道" style="width: 200px" />
      </div>
      <div class="io-fld q-ops" style="margin-left:auto">
        <span class="q-tip">{{ date }} 监测数据 · 共 <b>{{ rows.length }}</b> 条 · 达标 {{ goodCount }} 条 · 超标 {{ exceedCount }} 条</span>
        <button class="adv-btn" type="button" :class="{ open: advOpen, active: advCount > 0 }" @click="advOpen = !advOpen">
          高级筛选<template v-if="advCount"><b>{{ advCount }}</b></template>
          <span class="ar">{{ advOpen ? '▴' : '▾' }}</span>
        </button>
        <ExportButton @export="exportCsv" />
      </div>
    </div>

    <!-- 高级筛选（默认收起） -->
    <div v-show="advOpen" class="io-cond adv-panel">
      <div class="io-fld adv-row">
        <label>站点类型</label>
        <div class="sc-tabs">
          <span class="sc-item" :class="{ on: stype === '' }" @click="stype = ''">全部</span>
          <span class="sc-item" :class="{ on: stype === 'auto' }" @click="stype = 'auto'">自动</span>
          <span class="sc-item" :class="{ on: stype === 'manual' }" @click="stype = 'manual'">人工</span>
        </div>
      </div>
      <div class="io-fld adv-row">
        <label>综合类别</label>
        <div class="sc-tabs">
          <span class="sc-item" :class="{ on: level === '' }" @click="level = ''">全部</span>
          <span v-for="c in WQ_CLASSES" :key="c.k" class="sc-item" :class="{ on: level === c.k }" @click="level = c.k">{{ c.n }}</span>
        </div>
      </div>
      <div class="io-fld adv-row">
        <label>评价标准</label>
        <select v-model="std" style="width: 250px">
          <option v-for="s in WQ_STANDARDS" :key="s.k" :value="s.k">{{ s.n }}</option>
        </select>
      </div>
      <div class="io-fld adv-row">
        <label>参评指标</label>
        <div class="f-opts">
          <span
            v-for="p in WQ_PARAMS"
            :key="p.k"
            class="opt"
            :class="{ on: evalParams.includes(p.k) }"
            @click="toggleParam(p.k)"
          >{{ p.n }}</span>
          <span class="opt link" @click="allParams">全选</span>
        </div>
      </div>
    </div>

    <div class="ew-body">
      <div class="card q-table">
        <div class="bd">
          <table class="dt q-dt">
            <thead>
              <tr>
                <th style="width:56px">序号</th>
                <th style="width:130px">测站名称</th>
                <th style="width:92px">行政区</th>
                <th style="width:110px">河道</th>
                <th style="width:130px">监测时间</th>
                <th style="width:86px">综合评价</th>
                <th v-for="p in WQ_PARAMS" :key="p.k">{{ p.n }}<template v-if="p.unit"><br />（{{ p.unit }}）</template></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in rows" :key="r.st.code">
                <td>{{ i + 1 }}</td>
                <td class="nm"><b class="st-link" @click="openStation(r.st)">{{ r.st.nm }}</b></td>
                <td>{{ r.st.dist }}</td>
                <td class="riv">{{ r.st.riv }}</td>
                <td>{{ date }} 08:00</td>
                <td><span class="wq-badge" :class="'c' + r.cls">{{ WQ_CLASS_MAP[r.cls].n }}</span></td>
                <td
                  v-for="p in r.per"
                  :key="p.k"
                  class="val"
                  :class="{ off: !p.active }"
                  :style="{ color: p.active ? inkOf(p.cls) : '#9aa3ad' }"
                  :title="`${p.n}：${p.value}${p.unit}（${WQ_CLASS_MAP[p.cls].n}）${p.active ? '' : ' · 未参评'}`"
                >{{ p.value }}</td>
              </tr>
              <tr v-if="!rows.length">
                <td :colspan="6 + WQ_PARAMS.length" class="empty">无符合条件的监测数据</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 点击站名：单站弹窗（与「水质一张图」同一个组件） -->
    <StationPopup v-model="popOpen" :station="popStation" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import ExportButton from '@/components/ExportButton.vue'
import StationPopup from './components/StationPopup.vue'
import { downloadCsv } from '@/utils/csv'
import {
  WQ_STATIONS, WQ_PARAMS, WQ_CLASSES, WQ_CLASS_MAP, WQ_STANDARDS, DISTRICTS,
  dailyValue, classify, wqClassInk
} from '@/data/waterQuality'

const date = ref('2026-10-31')
const stype = ref('')
const level = ref('')
const dist = ref('')
const kw = ref('')
/** 评价标准 */
const std = ref('gb3838')
/** 参评指标（不勾选的不参与综合评价，数值仍显示） */
const evalParams = ref(WQ_PARAMS.map((p) => p.k))
/** 高级筛选展开状态 */
const advOpen = ref(false)

/** 点击站名打开单站弹窗 */
const popOpen = ref(false)
const popStation = ref(null)
function openStation(st) {
  popStation.value = st
  popOpen.value = true
}
/** 高级筛选里改过的项数（按钮上显示） */
const advCount = computed(() => {
  let n = 0
  if (stype.value) n++
  if (level.value !== '') n++
  if (std.value !== 'gb3838') n++
  if (evalParams.value.length < WQ_PARAMS.length) n++
  return n
})

const inkOf = wqClassInk

function toggleParam(k) {
  if (evalParams.value.includes(k)) {
    if (evalParams.value.length > 1) evalParams.value = evalParams.value.filter((x) => x !== k)
  } else {
    evalParams.value = [...evalParams.value, k]
  }
}
function allParams() { evalParams.value = WQ_PARAMS.map((p) => p.k) }

function dateParts(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''))
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : { y: 2026, m: 10, d: 31 }
}

/** 全站监测记录：一行一个站，六项指标横向展开，按综合评价从差到好 */
const rows = computed(() => {
  const { y, m, d } = dateParts(date.value)
  const q = kw.value.trim()
  return WQ_STATIONS
    .filter((s) => {
      if (dist.value && s.dist !== dist.value) return false
      if (stype.value === 'auto' && s.type !== '在线监测站') return false
      if (stype.value === 'manual' && s.type === '在线监测站') return false
      if (q && !(s.nm.includes(q) || s.code.includes(q) || s.riv.includes(q))) return false
      return true
    })
    .map((st) => {
      const per = WQ_PARAMS.map((p) => {
        const v = dailyValue(st, p.k, y, m, d)
        return {
          k: p.k,
          n: p.n,
          unit: p.unit,
          value: v,
          cls: classify(p.k, v, st.body, std.value),
          active: evalParams.value.includes(p.k)
        }
      })
      // 综合评价只取参评指标里最差的一类
      const active = per.filter((x) => x.active)
      return { st, per, cls: Math.max(...active.map((x) => x.cls)) }
    })
    .filter((r) => !level.value || r.cls === level.value)
    .sort((a, b) => b.cls - a.cls || a.st.code.localeCompare(b.st.code))
})

const goodCount = computed(() => rows.value.filter((r) => r.cls <= 3).length)
const exceedCount = computed(() => rows.value.filter((r) => r.cls > 3).length)

function exportCsv() {
  const head = ['序号', '测站名称', '行政区', '河道', '监测时间', '综合评价',
    ...WQ_PARAMS.map((p) => p.n + (p.unit ? `（${p.unit}）` : ''))]
  const lines = rows.value.map((r, i) => [
    i + 1, r.st.nm, r.st.dist, r.st.riv, `${date.value} 08:00`, WQ_CLASS_MAP[r.cls].n,
    ...r.per.map((p) => p.value)
  ])
  downloadCsv(`水质数据查询_${date.value}.csv`, head, lines)
}
</script>

<style scoped>
.io-cond { flex-wrap: wrap; row-gap: 10px; }
.q-ops { gap: 10px; }
.q-tip { font-size: 12.5px; color: #7f8a99; white-space: nowrap; }
.q-tip b { color: #017de4; }

/* 高级筛选：折叠面板 + 触发展开按钮 */
.adv-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 14px;
  border: 1px solid #d6dfe9;
  border-radius: 4px;
  background: #fff;
  color: #5b6b7b;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: border-color .15s, color .15s, background .15s;
}
.adv-btn:hover { border-color: #017de4; color: #017de4; }
.adv-btn.open { border-color: #017de4; color: #017de4; background: #f5faff; }
.adv-btn.active { border-color: #017de4; color: #017de4; }
.adv-btn b {
  min-width: 16px;
  height: 16px;
  line-height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: #017de4;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}
.adv-btn .ar { font-size: 10px; color: #93a4b5; }
.adv-panel { background: #fafcff; }
.adv-row { flex: 1 1 100%; }
.f-opts { display: flex; flex-wrap: wrap; gap: 4px; }

.opt {
  font-size: 12.5px;
  line-height: 24px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 12px;
  color: #5b6b7b;
  cursor: pointer;
  white-space: nowrap;
}
.opt:hover { background: #f2f8ff; color: #017de4; }
.opt.on { background: #017de4; color: #fff; }
.opt.all.on { background: #eaf0f6; color: #35506a; }

.q-table { flex: 1; min-height: 0; }
.q-table .bd { padding: 0; }
.q-dt .nm b { font-weight: 700; }
.q-dt .st-link { color: #017de4; cursor: pointer; }
.q-dt .st-link:hover { text-decoration: underline; }
.q-dt .riv { color: #5b6b7b; }
.q-dt td.val { font-variant-numeric: tabular-nums; font-weight: 600; }
.q-dt td.val.off { font-weight: 400; }
.opt.link { color: #017de4; text-decoration: underline; text-underline-offset: 2px; }
.opt.link:hover { background: transparent; }

.wq-badge {
  display: inline-block;
  min-width: 44px;
  text-align: center;
  font-size: 12px;
  line-height: 20px;
  padding: 0 8px;
  border-radius: 10px;
  color: #fff;
}
.wq-badge.c1 { background: #8AE6D2; color: #0F6E5C; }
.wq-badge.c2 { background: #3ED06B; }
.wq-badge.c3 { background: #2E9BE8; }
.wq-badge.c4 { background: #F4D03F; color: #6B5200; }
.wq-badge.c5 { background: #FB7D45; }
.wq-badge.c6 { background: #E8402F; }
</style>
