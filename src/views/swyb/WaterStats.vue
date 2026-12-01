<template>
  <div class="sw-page">
    <div class="sw-cond">
      <label>统计年份</label>
      <select v-model.number="year">
        <option v-for="y in YEARS" :key="y" :value="y">{{ y }} 年</option>
      </select>
      <label>统计指标</label>
      <div class="sc-tabs">
        <span class="sc-item" :class="{ on: metric === 'rain' }" @click="metric = 'rain'">降雨量</span>
        <span class="sc-item" :class="{ on: metric === 'level' }" @click="metric = 'level'">平均水位</span>
      </div>
      <span class="sw-cond-right">数据口径：全市代表站平均</span>
    </div>

    <div class="sw-cards">
      <div v-for="c in cards" :key="c.l" class="io-stat">
        <div class="st-l">{{ c.l }}</div>
        <div class="st-v">{{ c.v }}<span class="st-u">{{ c.u }}</span></div>
        <div class="st-d">{{ c.d }}</div>
      </div>
    </div>

    <div class="card">
      <div class="hd">{{ metric === 'rain' ? '逐月降雨量' : '逐月平均水位' }}<span class="tag">{{ year }} 年</span></div>
      <div class="bd">
        <BarChart :option="chartOption" :height="236" />
      </div>
    </div>

    <div class="card sw-table">
      <div class="hd">月度水情统计表<span class="tag">{{ year }} 年 · 12 个月</span></div>
      <div class="sw-toolbar">
        <div class="ops"><ExportButton @export="exportCsv" /></div>
      </div>
      <div class="bd">
        <table class="dt">
          <thead>
            <tr>
              <th>序号</th><th>月份</th><th>降雨量(mm)</th><th>平均水位(m)</th>
              <th>最高水位(m)</th><th>超警天数</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="r.m">
              <td>{{ i + 1 }}</td>
              <td>{{ year }} 年 {{ r.m }} 月</td>
              <td class="num">{{ r.rain.toFixed(1) }}</td>
              <td class="num">{{ r.avg.toFixed(2) }}</td>
              <td class="num">{{ r.max.toFixed(2) }}</td>
              <td class="num">{{ r.overDays }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="tot">
              <td colspan="2">合计 / 平均</td>
              <td class="num">{{ sumRain.toFixed(1) }}</td>
              <td class="num">{{ avgLevel.toFixed(2) }}</td>
              <td class="num">{{ maxLevel.toFixed(2) }}</td>
              <td class="num">{{ sumOver }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import BarChart from '@/components/BarChart.vue'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import { monthlyStats } from '@/data/swyb'

const YEARS = [2024, 2025, 2026]
const year = ref(2026)
const metric = ref('rain')

const rows = computed(() => monthlyStats(year.value))
const sumRain = computed(() => rows.value.reduce((a, r) => a + r.rain, 0))
const avgLevel = computed(() => rows.value.reduce((a, r) => a + r.avg, 0) / 12)
const maxLevel = computed(() => Math.max(...rows.value.map((r) => r.max)))
const sumOver = computed(() => rows.value.reduce((a, r) => a + r.overDays, 0))

const cards = computed(() => {
  const maxMonth = [...rows.value].sort((a, b) => b.rain - a.rain)[0]
  return [
    { l: '年降雨量', v: sumRain.value.toFixed(1), u: 'mm', d: `${year.value} 年累计` },
    { l: '最大月降雨', v: maxMonth.rain.toFixed(1), u: 'mm', d: `${maxMonth.m} 月` },
    { l: '年均水位', v: avgLevel.value.toFixed(2), u: 'm', d: '全市代表站平均' },
    { l: '超警天数', v: sumOver.value, u: '天', d: '全年累计' }
  ]
})

const chartOption = computed(() => {
  const isRain = metric.value === 'rain'
  return {
    grid: { left: 52, right: 20, top: 20, bottom: 36 },
    tooltip: {
      trigger: 'axis',
      valueFormatter: (v) => `${Number(v).toFixed(isRain ? 1 : 2)} ${isRain ? 'mm' : 'm'}`
    },
    xAxis: {
      type: 'category',
      data: rows.value.map((r) => `${r.m}月`),
      axisLabel: { fontSize: 12, color: '#606266' },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      name: isRain ? 'mm' : 'm',
      nameTextStyle: { color: '#909399' },
      axisLabel: { color: '#909399' },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: isRain
      ? [
          {
            type: 'bar',
            data: rows.value.map((r) => r.rain),
            barWidth: '46%',
            itemStyle: { color: '#017de4', borderRadius: [3, 3, 0, 0] }
          }
        ]
      : [
          {
            type: 'line',
            data: rows.value.map((r) => r.avg),
            smooth: true,
            symbol: 'circle',
            symbolSize: 6,
            lineStyle: { width: 2, color: '#26a869' },
            itemStyle: { color: '#26a869' },
            areaStyle: {
              color: {
                type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(38,168,105,.22)' },
                  { offset: 1, color: 'rgba(38,168,105,0)' }
                ]
              }
            }
          }
        ]
  }
})

function exportCsv() {
  downloadCsv(
    `水情统计-${year.value}.csv`,
    ['序号', '月份', '降雨量(mm)', '平均水位(m)', '最高水位(m)', '超警天数'],
    rows.value.map((r, i) => [
      i + 1, `${year.value}年${r.m}月`, r.rain.toFixed(1), r.avg.toFixed(2), r.max.toFixed(2), r.overDays
    ])
  )
}
</script>
