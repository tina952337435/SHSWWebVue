<template>
  <div class="ew">
    <div class="io-cond">
      <div class="io-fld">
        <label>站点</label>
        <select v-model="code" style="width: 160px">
          <option v-for="s in WC_STATIONS" :key="s.code" :value="s.code">{{ s.nm }}</option>
        </select>
      </div>
      <div class="io-fld" style="margin-left: 12px">
        <label>统计年份</label>
        <select v-model.number="year" style="width: 96px">
          <option v-for="y in YEARS" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
      <div class="io-fld" style="margin-left: 12px">
        <button class="btn-line" type="button" @click="importData">导入季度数据</button>
      </div>
    </div>

    <div class="ew-body">
      <div class="io-stats">
        <div class="io-stat"><div class="st-l">水保站总数</div><div class="st-v">{{ overview.total }}</div></div>
        <div class="io-stat"><div class="st-l">畅通率</div><div class="st-v">{{ overview.rate }}<span class="st-u">%</span></div></div>
        <div class="io-stat"><div class="st-l">待审核</div><div class="st-v">{{ toAudit }}</div></div>
        <div class="io-stat"><div class="st-l">本月通量合计</div><div class="st-v">{{ overview.flux }}<span class="st-u">t</span></div></div>
      </div>

      <div class="card">
        <div class="hd">批量数据审核（水保站）</div>
        <div class="bd">
          <div class="wc-toolbar">
            <span class="wc-tip">共 {{ WC_STATIONS.length }} 站 · 待审核 {{ toAudit }} 站</span>
            <span class="wc-ops">
              <button class="btn-line" type="button" @click="batchAudit('已审核')">批量通过</button>
              <button class="btn-line gray" type="button" @click="batchAudit('已退回')">批量退回</button>
            </span>
          </div>
          <table class="dt">
            <thead>
              <tr>
                <th style="width:48px"><el-checkbox v-model="allSel" @change="toggleAll" /></th>
                <th style="width:60px">序号</th>
                <th>站名</th>
                <th>行政区</th>
                <th>监测类型</th>
                <th style="width:90px">运行状态</th>
                <th style="width:90px">审核状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(s, i) in WC_STATIONS" :key="s.code">
                <td><el-checkbox v-model="selMap[s.code]" /></td>
                <td>{{ i + 1 }}</td>
                <td class="nm"><b>{{ s.nm }}</b><span class="sub">{{ s.code }}</span></td>
                <td>{{ s.dist }}</td>
                <td>{{ s.type }}</td>
                <td><span class="st-badge" :class="s.status === '在线' ? 'green' : 'gray'">{{ s.status }}</span></td>
                <td><span class="st-badge" :class="auditMap[s.code] === '已审核' ? 'green' : auditMap[s.code] === '已退回' ? 'purple' : 'blue'">{{ auditMap[s.code] || '待审核' }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="wc-grid">
        <div class="card">
          <div class="hd">污染物通量（泥沙 · 逐月）</div>
          <div class="bd"><BarChart :option="fluxOption" :height="230" /></div>
        </div>
        <div class="card">
          <div class="hd">监测项目与降雨关联曲线（暴雨过程）</div>
          <div class="bd"><BarChart :option="rainOption" :height="230" /></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import BarChart from '@/components/BarChart.vue'
import { WC_STATIONS, wcOverview, wcFluxSeries, wcRainEvent } from '@/data/waterConservation'

const YEARS = [2024, 2025, 2026]
const code = ref(WC_STATIONS[0] ? WC_STATIONS[0].code : '')
const year = ref(2026)

const cur = computed(() => WC_STATIONS.find((s) => s.code === code.value) || WC_STATIONS[0])
const overview = computed(() => wcOverview(year.value, 10))

const auditMap = ref({})
const selMap = ref({})
const allSel = ref(false)

const toAudit = computed(() => WC_STATIONS.filter((s) => (auditMap.value[s.code] || '待审核') === '待审核').length)

function toggleAll(v) {
  WC_STATIONS.forEach((s) => { selMap.value[s.code] = v })
}
function batchAudit(status) {
  const sel = WC_STATIONS.filter((s) => selMap.value[s.code])
  if (!sel.length) { ElMessage.info('请先勾选站点'); return }
  sel.forEach((s) => { auditMap.value[s.code] = status })
  ElMessage.success(`已批量${status} ${sel.length} 站`)
}
function importData() {
  ElMessage.success('已导入本季度水保监测数据（自动监测 + 人工调查）')
}

const fluxOption = computed(() => {
  const list = wcFluxSeries(cur.value, year.value)
  return {
    grid: { left: 52, right: 20, top: 30, bottom: 30 },
    tooltip: { trigger: 'axis', formatter: (ps) => `${list[ps[0].dataIndex].label}<br/>通量：<b>${list[ps[0].dataIndex].flux}</b> t<br/>泥沙浓度：${list[ps[0].dataIndex].ss} mg/L` },
    xAxis: { type: 'category', data: list.map((r) => r.label), axisTick: { show: false }, axisLine: { lineStyle: { color: '#dcdfe6' } }, axisLabel: { fontSize: 11, color: '#606266' } },
    yAxis: { type: 'value', name: '通量（t）', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { fontSize: 11, color: '#606266' } },
    series: [{ type: 'bar', data: list.map((r) => r.flux), barMaxWidth: 18, itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] } }]
  }
})

const rainOption = computed(() => {
  const list = wcRainEvent(cur.value)
  return {
    grid: { left: 46, right: 46, top: 30, bottom: 30 },
    tooltip: { trigger: 'axis' },
    legend: { top: 0, right: 6, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 11, color: '#606266' } },
    xAxis: { type: 'category', data: list.map((r) => r.t), axisTick: { show: false }, axisLine: { lineStyle: { color: '#dcdfe6' } }, axisLabel: { fontSize: 11, color: '#606266', interval: 3 } },
    yAxis: [
      { type: 'value', name: '雨量（mm）', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { fontSize: 11, color: '#606266' } },
      { type: 'value', name: '泥沙（mg/L）', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { fontSize: 11, color: '#606266' } }
    ],
    series: [
      { name: '降雨量', type: 'bar', data: list.map((r) => r.rain), barMaxWidth: 10, itemStyle: { color: '#16b8b0' } },
      { name: '泥沙浓度', type: 'line', yAxisIndex: 1, smooth: true, symbol: 'none', data: list.map((r) => r.ss), lineStyle: { color: '#7b8cff', width: 2 } }
    ]
  }
})
</script>

<style scoped>
.wc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.wc-toolbar { display: flex; align-items: center; padding: 6px 0; }
.wc-tip { font-size: 14px; color: var(--txt3); }
.wc-ops { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.btn-line {
  height: 26px;
  padding: 0 10px;
  border: 1px solid #017de4;
  border-radius: 3px;
  background: #fff;
  color: #017de4;
  font-size: 12px;
  cursor: pointer;
}
.btn-line:hover { background: #f2f8ff; }
.btn-line.gray { border-color: #d6dfe9; color: #5b6b7b; }
.btn-line.gray:hover { background: #f7f9fb; }

.st-badge { display: inline-block; font-size: 12px; line-height: 20px; padding: 0 9px; border-radius: 10px; }
.st-badge.green { background: #eef8f2; color: #26a869; }
.st-badge.gray { background: #f4f5f7; color: #8a94a3; }
.st-badge.blue { background: #eef6fe; color: #017de4; }
.st-badge.purple { background: #eef1ff; color: #5a6bd8; }

table.dt .nm b { font-weight: 700; }
table.dt .sub { display: block; font-size: 11px; color: #93a4b5; font-weight: 400; }
</style>
