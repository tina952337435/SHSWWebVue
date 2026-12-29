<template>
  <div class="ss">
    <div class="ss-cond">
      <span class="lb">统计年度</span>
      <span class="year">2025 年</span>
      <span class="lb">船舶名称</span>
      <select v-model="ship">
        <option value="">全部</option>
        <option v-for="s in SHIP_IDS" :key="s" :value="s">{{ s }}</option>
      </select>
      <div class="ss-ops">
        <button class="btn-line" type="button" @click="exportReport">导出航行统计</button>
      </div>
    </div>

    <div class="io-stats">
      <div class="io-stat"><div class="st-l">航行任务</div><div class="st-v">{{ stat.trips }}<span class="st-u">次</span></div></div>
      <div class="io-stat"><div class="st-l">累计航行时长</div><div class="st-v">{{ stat.hours }}<span class="st-u">小时</span></div></div>
      <div class="io-stat"><div class="st-l">累计里程</div><div class="st-v">{{ stat.km }}<span class="st-u">公里</span></div></div>
      <div class="io-stat"><div class="st-l">累计加油量</div><div class="st-v">{{ stat.fuel }}<span class="st-u">升</span></div></div>
    </div>

    <div class="ss-grid">
      <div class="card">
        <div class="hd">月度航行次数与里程</div>
        <div class="bd"><BarChart :option="monthOpt" :height="260" /></div>
      </div>
      <div class="card">
        <div class="hd">各船舶航行与用油情况</div>
        <div class="bd" style="padding: 0">
          <table class="dt">
            <thead>
              <tr><th>序号</th><th>船舶名称</th><th>航行次数</th><th>航行时长(h)</th><th>里程(km)</th><th>耗油(升)</th><th>加油(升)</th></tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in byShip" :key="r.ship">
                <td class="muted">{{ i + 1 }}</td>
                <td>{{ r.ship }}</td>
                <td class="num">{{ r.trips }}</td>
                <td class="num">{{ r.hours }}</td>
                <td class="num">{{ r.km }}</td>
                <td class="num">{{ r.oil }}</td>
                <td class="num">{{ r.fuel }}</td>
              </tr>
              <tr class="tot">
                <td colspan="2">合计</td>
                <td class="num">{{ stat.trips }}</td>
                <td class="num">{{ stat.hours }}</td>
                <td class="num">{{ stat.km }}</td>
                <td class="num">{{ stat.oil }}</td>
                <td class="num">{{ stat.fuel }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { SHIPS } from '@/data/ships'
import { shipLogs } from '@/store/shipLog'
import BarChart from '@/components/BarChart.vue'
import { downloadCsv } from '@/utils/csv'

const SHIP_IDS = SHIPS.map((s) => s.id)
const year = 2025
const ship = ref('')

const rows = computed(() => shipLogs.value.filter((r) => r.date.startsWith(String(year)) && (!ship.value || r.ship === ship.value)))

const stat = computed(() => {
  const sum = (k) => Math.round(rows.value.reduce((a, b) => a + (Number(b[k]) || 0), 0) * 100) / 100
  return {
    trips: rows.value.filter((r) => r.type !== '加油').length,
    hours: sum('hours'),
    km: sum('km'),
    oil: sum('oil'),
    fuel: rows.value.filter((r) => r.fuelDir === '加油' || r.fuelDir === '转入').reduce((a, b) => a + (Number(b.fuel) || 0), 0)
  }
})

const byShip = computed(() => {
  const ids = ship.value ? [ship.value] : SHIP_IDS.filter((id) => rows.value.some((r) => r.ship === id))
  return ids.map((id) => {
    const list = rows.value.filter((r) => r.ship === id)
    const sum = (k) => Math.round(list.reduce((a, b) => a + (Number(b[k]) || 0), 0) * 100) / 100
    return {
      ship: id,
      trips: list.filter((r) => r.type !== '加油').length,
      hours: sum('hours'),
      km: sum('km'),
      oil: sum('oil'),
      fuel: list.filter((r) => r.fuelDir === '加油' || r.fuelDir === '转入').reduce((a, b) => a + (Number(b.fuel) || 0), 0)
    }
  })
})

const monthOpt = computed(() => {
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
  const times = months.map((m) => rows.value.filter((r) => r.month === m && r.type !== '加油').length)
  const kms = months.map((m) => rows.value.filter((r) => r.month === m).reduce((a, b) => a + (Number(b.km) || 0), 0))
  return {
    grid: { left: 44, right: 46, top: 34, bottom: 28 },
    tooltip: { trigger: 'axis' },
    legend: { top: 6, itemWidth: 10, itemHeight: 8, textStyle: { fontSize: 11, color: '#5b6b7b' } },
    xAxis: {
      type: 'category',
      data: months.map((m) => `${m}月`),
      axisLabel: { fontSize: 10, color: '#8a9aab' },
      axisLine: { lineStyle: { color: '#dfe6ee' } },
      axisTick: { show: false }
    },
    yAxis: [
      { type: 'value', name: '次', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { lineStyle: { color: '#eef2f6' } } },
      { type: 'value', name: '公里', nameTextStyle: { fontSize: 10, color: '#8a9aab' }, axisLabel: { fontSize: 10, color: '#8a9aab' }, splitLine: { show: false } }
    ],
    series: [
      { name: '航行次数', type: 'bar', data: times, barMaxWidth: 20, itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] } },
      { name: '里程', type: 'line', yAxisIndex: 1, data: kms, smooth: true, symbolSize: 5, lineStyle: { color: '#26a869', width: 1.8 }, itemStyle: { color: '#26a869' } }
    ]
  }
})

function exportReport() {
  const head = ['月份', '航行次数', '航行时长(h)', '里程(km)', '耗油(升)']
  const lines = Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
    const list = rows.value.filter((r) => r.month === m)
    const sum = (k) => list.reduce((a, b) => a + (Number(b[k]) || 0), 0)
    return [`${m}月`, list.filter((r) => r.type !== '加油').length, sum('hours'), sum('km'), sum('oil')]
  })
  lines.push(['合计', stat.value.trips, stat.value.hours, stat.value.km, stat.value.oil])
  downloadCsv(`船舶航行统计_${year}.csv`, head, lines)
}
</script>

<style scoped>
.ss { display: flex; flex-direction: column; gap: 10px; }
.ss-cond { flex: none; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; padding: 9px 12px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ss-cond .lb { font-size: 12.5px; color: #7a8fa5; }
.ss-cond select { height: 28px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 6px; font-size: 12.5px; outline: none; background: #fff; }
.ss-cond .year { font-size: 13px; color: #17324a; font-weight: 700; }
.ss-ops { margin-left: auto; }
.btn-line { height: 30px; padding: 0 12px; border: 1px solid #017de4; border-radius: 3px; background: #fff; color: #017de4; font-size: 13px; cursor: pointer; }
.btn-line:hover { background: #f2f8ff; }
.ss-grid { flex: 1; min-height: 0; display: grid; grid-template-columns: 1.15fr 1fr; gap: 10px; }
.ss-grid .card .bd { overflow: auto; }
.ss-grid .card:first-child .bd { padding: 2px 8px 0; }
tr.tot td { background: #f7fafd; font-weight: 700; }
</style>
