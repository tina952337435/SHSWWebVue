<template>
  <div class="sw-page">
    <div class="sw-cond">
      <label>台风场次</label>
      <select v-model="tid">
        <option v-for="t in TYPHOONS" :key="t.id" :value="t.id">
          {{ t.id }} {{ t.n }}（{{ t.period }}）
        </option>
      </select>
      <span class="lv" :class="ty.level">{{ levelName(ty.level) }}</span>
      <span class="sw-cond-right">潮位增水 = 实测潮位 − 天文潮位</span>
    </div>

    <div class="sw-cards">
      <div v-for="c in cards" :key="c.l" class="io-stat">
        <div class="st-l">{{ c.l }}</div>
        <div class="st-v">{{ c.v }}<span class="st-u">{{ c.u }}</span></div>
        <div class="st-d">{{ c.d }}</div>
      </div>
    </div>

    <div class="card">
      <div class="hd">潮位增水过程<span class="tag">逐小时 · 单位：m</span></div>
      <div class="bd">
        <BarChart :option="chartOption" :height="236" />
      </div>
    </div>

    <div class="card sw-table">
      <div class="hd">暴雨增水统计<span class="tag">共 {{ TYPHOONS.length }} 场台风</span></div>
      <div class="sw-toolbar">
        <div class="ops"><ExportButton @export="exportCsv" /></div>
      </div>
      <div class="bd">
        <table class="dt">
          <thead>
            <tr>
              <th>序号</th><th>台风编号</th><th>名称</th><th>影响时段</th>
              <th>过程雨量(mm)</th><th>最大日雨量(mm)</th><th>潮位增水(m)</th><th>超警站数</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(t, i) in TYPHOONS" :key="t.id" :class="{ sel: t.id === tid }">
              <td>{{ i + 1 }}</td>
              <td>{{ t.id }}</td>
              <td>{{ t.n }}</td>
              <td>{{ t.period }}</td>
              <td class="num">{{ t.rain.toFixed(1) }}</td>
              <td class="num">{{ t.maxDay.toFixed(1) }}</td>
              <td class="num">{{ t.surge.toFixed(2) }}</td>
              <td class="num">{{ t.over }}</td>
            </tr>
          </tbody>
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
import { TYPHOONS, hourlySurge } from '@/data/swyb'

const current = TYPHOONS.find((t) => t.current) || TYPHOONS[0]
const tid = ref(current.id)

const ty = computed(() => TYPHOONS.find((t) => t.id === tid.value) || TYPHOONS[0])
const series = computed(() => hourlySurge(tid.value))

const LEVELS = { blue: '蓝色预警', yellow: '黄色预警', orange: '橙色预警', red: '红色预警' }
const levelName = (k) => LEVELS[k] || k

const cards = computed(() => [
  { l: '过程雨量', v: ty.value.rain.toFixed(1), u: 'mm', d: '全市平均' },
  { l: '最大日雨量', v: ty.value.maxDay.toFixed(1), u: 'mm', d: '单日最大' },
  { l: '潮位增水', v: ty.value.surge.toFixed(2), u: 'm', d: '长江口代表站' },
  { l: '超警戒站数', v: ty.value.over, u: '站', d: '过程累计超警' }
])

const chartOption = computed(() => ({
  grid: { left: 50, right: 20, top: 20, bottom: 34 },
  tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} m` },
  xAxis: {
    type: 'category',
    data: series.value.map((x) => x.t),
    axisLabel: { interval: 1, fontSize: 12, color: '#606266' },
    axisLine: { lineStyle: { color: '#dcdfe6' } },
    axisTick: { show: false }
  },
  yAxis: {
    type: 'value',
    name: 'm',
    nameTextStyle: { color: '#909399' },
    axisLabel: { color: '#909399' },
    splitLine: { lineStyle: { color: '#f0f2f5' } }
  },
  series: [
    {
      type: 'line',
      data: series.value.map((x) => x.v),
      smooth: true,
      showSymbol: false,
      lineStyle: { width: 2, color: '#017de4' },
      itemStyle: { color: '#017de4' },
      areaStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(1,125,228,.22)' },
            { offset: 1, color: 'rgba(1,125,228,0)' }
          ]
        }
      }
    }
  ]
}))

function exportCsv() {
  downloadCsv(
    '暴雨增水统计.csv',
    ['序号', '台风编号', '名称', '影响时段', '过程雨量(mm)', '最大日雨量(mm)', '潮位增水(m)', '超警站数'],
    TYPHOONS.map((t, i) => [
      i + 1, t.id, t.n, t.period, t.rain.toFixed(1), t.maxDay.toFixed(1), t.surge.toFixed(2), t.over
    ])
  )
}
</script>

<style scoped>
.sw-cond select { max-width: 280px; }
</style>
