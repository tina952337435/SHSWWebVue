<template>
  <div class="rp">
    <div class="io-cond">
      <div class="io-fld">
        <label>报表类型</label>
        <div class="sc-tabs">
          <span v-for="t in REPORT_TYPES" :key="t.k" class="sc-item" :class="{ on: rtype === t.k }" @click="rtype = t.k">{{ t.n }}</span>
        </div>
      </div>
      <div class="io-fld" style="margin-left: 12px">
        <label>年份</label>
        <select v-model.number="year" style="width: 96px">
          <option v-for="y in YEARS" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
      <div class="io-fld">
        <label>月份</label>
        <select v-model.number="month" style="width: 72px">
          <option v-for="m in 12" :key="m" :value="m">{{ m }}月</option>
        </select>
      </div>
      <div class="io-fld" style="margin-left: 12px">
        <button class="btn-line" type="button" @click="generate">生成报表</button>
      </div>
    </div>

    <div class="rp-body">
      <div v-if="!gen" class="rp-empty">
        <div class="rp-empty-ico">🗎</div>
        <div>请选择报表类型与统计时段，点击「生成报表」</div>
      </div>

      <template v-else>
        <div class="rp-toolbar">
          <span class="rp-t">{{ reportTitle }} · {{ year }}年{{ month }}月</span>
          <span class="rp-ops"><button class="btn-line" type="button" @click="download">下载文档</button></span>
        </div>
        <div class="rp-viewer">
          <div class="paper">
            <div class="p-head"><img class="p-logo" :src="logoUrl" alt="上海水文" /><h1>{{ reportTitle }}</h1></div>
            <div class="p-issue">{{ year }}年{{ month }}月</div>

            <h3>一、总体情况</h3>
            <p>
              {{ year }}年{{ month }}月，全市纳入评价的水质监测断面共 <b>{{ rows.length }}</b> 个，
              其中达到地表水环境质量标准 III 类及以上（优良）的断面 <b>{{ goodCount }}</b> 个，
              优良率 <b>{{ goodRate }}%</b>；主要超标项目为{{ factorText }}。
            </p>

            <h3>二、评价结果</h3>
            <table class="p-tbl">
              <thead>
                <tr>
                  <th style="width:44px">序号</th>
                  <th style="width:86px">水体属性</th>
                  <th style="width:110px">河道</th>
                  <th>断面</th>
                  <th v-for="p in WQ_PARAMS" :key="p.k" style="width:62px">{{ p.n }}</th>
                  <th style="width:66px">综合类别</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(r, i) in rows" :key="r.st.code">
                  <td>{{ i + 1 }}</td>
                  <td>{{ r.st.body }}</td>
                  <td>{{ r.st.riv }}</td>
                  <td>{{ r.st.nm }}</td>
                  <td v-for="p in r.per" :key="p.k">{{ WQ_CLASS_MAP[p.cls].n }}</td>
                  <td><b>{{ WQ_CLASS_MAP[r.overall].n }}</b></td>
                </tr>
              </tbody>
            </table>
            <p class="p-note">注：按《地表水环境质量标准》（GB 3838-2002）评价；综合类别取各参评项目最差类别。湖泊 / 水库的总磷、总氮按相应标准评价。</p>

            <h3>三、类别统计</h3>
            <p>{{ classText }}</p>

            <div class="p-foot">
              <div>上海市水文总站 · {{ nextMonth }}月5日</div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- 打印副本：仅打印时输出 -->
    <Teleport to="body">
      <div class="print-root">
        <div v-if="gen" class="paper">
          <div class="p-head"><img class="p-logo" :src="logoUrl" alt="上海水文" /><h1>{{ reportTitle }}</h1></div>
          <div class="p-issue">{{ year }}年{{ month }}月</div>
          <h3>一、总体情况</h3>
          <p>{{ year }}年{{ month }}月，全市纳入评价的水质监测断面共 <b>{{ rows.length }}</b> 个，其中达到地表水环境质量标准 III 类及以上（优良）的断面 <b>{{ goodCount }}</b> 个，优良率 <b>{{ goodRate }}%</b>；主要超标项目为{{ factorText }}。</p>
          <h3>二、评价结果</h3>
          <table class="p-tbl">
            <thead>
              <tr>
                <th style="width:44px">序号</th>
                <th style="width:86px">水体属性</th>
                <th style="width:110px">河道</th>
                <th>断面</th>
                <th v-for="p in WQ_PARAMS" :key="p.k" style="width:62px">{{ p.n }}</th>
                <th style="width:66px">综合类别</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in rows" :key="r.st.code">
                <td>{{ i + 1 }}</td>
                <td>{{ r.st.body }}</td>
                <td>{{ r.st.riv }}</td>
                <td>{{ r.st.nm }}</td>
                <td v-for="p in r.per" :key="p.k">{{ WQ_CLASS_MAP[p.cls].n }}</td>
                <td><b>{{ WQ_CLASS_MAP[r.overall].n }}</b></td>
              </tr>
            </tbody>
          </table>
          <p class="p-note">注：按《地表水环境质量标准》（GB 3838-2002）评价；综合类别取各参评项目最差类别。湖泊 / 水库的总磷、总氮按相应标准评价。</p>
          <h3>三、类别统计</h3>
          <p>{{ classText }}</p>
          <div class="p-foot"><div>上海市水文总站 · {{ nextMonth }}月5日</div></div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  WQ_STATIONS, WQ_PARAMS, WQ_CLASSES, WQ_CLASS_MAP, evaluate, keyFactors
} from '@/data/waterQuality'

const REPORT_TYPES = [
  { k: 'yearbook', n: '年报整编格式' },
  { k: 'backbone', n: '骨干河湖分析报告' },
  { k: 'unit', n: '按管理单位导出' }
]
const YEARS = [2024, 2025, 2026]

const rtype = ref('yearbook')
const year = ref(2026)
const month = ref(10)
const gen = ref(false)

const logoUrl = `${import.meta.env.BASE_URL}images/logo.png`

const reportTitle = computed(() => {
  return { yearbook: '上海市地表水资源质量年报', backbone: '上海市骨干河湖水质分析报告', unit: '上海市水质评价分类统计' }[rtype.value]
})

const baseStations = computed(() => {
  if (rtype.value === 'backbone') return WQ_STATIONS.filter((s) => s.riv === '黄浦江' || s.riv === '苏州河')
  return WQ_STATIONS
})

const rows = computed(() => baseStations.value.map((st) => evaluate(st, WQ_PARAMS.map((p) => p.k), year.value, month.value)))

const goodCount = computed(() => rows.value.filter((r) => r.overall <= 3).length)
const goodRate = computed(() => rows.value.length ? Math.round((goodCount.value / rows.value.length) * 1000) / 10 : 0)

const factors = computed(() => keyFactors(baseStations.value, WQ_PARAMS.map((p) => p.k), year.value, month.value))
const factorText = computed(() => factors.value.length ? factors.value.slice(0, 3).map((f) => f.n).join('、') : '无')

const classText = computed(() => {
  const parts = []
  WQ_CLASSES.forEach((c) => {
    const n = rows.value.filter((r) => r.overall === c.k).length
    if (n) parts.push(`${c.n} ${n} 个`)
  })
  return `各类别断面数：${parts.join('、')}。`
})

const nextMonth = computed(() => (month.value === 12 ? year.value + 1 + '年1' : year.value + '年' + (month.value + 1)))

function generate() { gen.value = true }
function download() { window.print() }
</script>

<style scoped>
.rp { display: flex; flex-direction: column; height: 100%; background: #f2f4f7; }
.rp-body { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 10px; }
.rp-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #93a4b5; font-size: 13px; gap: 8px; }
.rp-empty-ico { font-size: 40px; color: #c9d6e4; }
.rp-toolbar { flex: none; display: flex; align-items: center; height: 42px; padding: 0 12px; background: #fff; border: 1px solid var(--bnd); border-radius: 4px 4px 0 0; border-bottom: none; }
.rp-t { font-size: 14px; font-weight: 700; color: #303133; }
.rp-ops { margin-left: auto; }
.rp-viewer { flex: 1; min-height: 0; overflow: auto; background: #e8ecf1; border: 1px solid var(--bnd); border-radius: 0 0 4px 4px; padding: 16px; display: flex; justify-content: center; }
.rp-viewer .paper { max-width: 794px; }
.btn-line {
  height: 26px;
  padding: 0 12px;
  border: 1px solid #017de4;
  border-radius: 3px;
  background: #fff;
  color: #017de4;
  font-size: 12px;
  cursor: pointer;
}
.btn-line:hover { background: #f2f8ff; }
</style>
