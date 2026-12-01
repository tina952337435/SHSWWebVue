<template>
  <div class="sw-page">
    <div class="sw-cond">
      <label>预报方案</label>
      <select v-model.number="scheme">
        <option :value="1">方案一 · 常规调度</option>
        <option :value="2">方案二 · 预泄调度</option>
      </select>
      <label>预见期</label>
      <div class="sc-tabs">
        <span class="sc-item" :class="{ on: hours === 24 }" @click="hours = 24">24 小时</span>
        <span class="sc-item" :class="{ on: hours === 48 }" @click="hours = 48">48 小时</span>
      </div>
      <span class="sw-cond-right">预报生成时间：2026-11-23 08:00</span>
    </div>

    <div class="sw-cards">
      <div v-for="c in cards" :key="c.l" class="io-stat">
        <div class="st-l">{{ c.l }}</div>
        <div class="st-v">{{ c.v }}<span class="st-u">{{ c.u }}</span></div>
        <div class="st-d">{{ c.d }}</div>
      </div>
    </div>

    <div class="card">
      <div class="hd">各断面预报最高水位<span class="tag">单位：m</span></div>
      <div class="bd">
        <BarChart :option="chartOption" :height="236" />
      </div>
    </div>

    <div class="card sw-table">
      <div class="hd">断面预报成果<span class="tag">共 {{ rows.length }} 个断面</span></div>
      <div class="sw-toolbar">
        <div class="ops"><ExportButton @export="exportCsv" /></div>
      </div>
      <div class="bd">
        <table class="dt">
          <thead>
            <tr>
              <th>序号</th><th>断面</th><th>河道</th><th>当前水位(m)</th><th>预报最高(m)</th>
              <th>最高出现时间</th><th>警戒水位(m)</th><th>超警戒幅度(m)</th><th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="r.k">
              <td>{{ i + 1 }}</td>
              <td>{{ r.n }}</td>
              <td>{{ r.r }}</td>
              <td class="num">{{ r.cur.toFixed(2) }}</td>
              <td class="num">{{ r.peak.toFixed(2) }}</td>
              <td>{{ r.time }}</td>
              <td class="num">{{ r.wz.toFixed(2) }}</td>
              <td class="num">{{ r.over > 0 ? '+' + r.over.toFixed(2) : r.over.toFixed(2) }}</td>
              <td>
                <span class="lv" :class="r.over > 0 ? 'yellow' : 'green'">
                  {{ r.over > 0 ? '超警戒' : '正常' }}
                </span>
              </td>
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
import { SW_STATIONS, forecast } from '@/data/swyb'

const scheme = ref(1)
const hours = ref(24)

const rows = computed(() =>
  SW_STATIONS.map((s) => {
    const f = forecast(s.k, scheme.value, hours.value)
    return {
      k: s.k,
      n: s.n,
      r: s.r,
      wz: s.wz,
      cur: f.stats.current,
      peak: f.stats.peak,
      time: f.stats.peakTime,
      over: f.stats.overWarn
    }
  })
)

const cards = computed(() => {
  const over = rows.value.filter((r) => r.over > 0)
  const maxPeak = [...rows.value].sort((a, b) => b.peak - a.peak)[0]
  const maxRise = rows.value.reduce(
    (a, b) => (b.peak - b.cur > a.peak - a.cur ? b : a),
    rows.value[0]
  )
  return [
    { l: '预报断面数', v: rows.value.length, u: '个', d: '覆盖主要控制断面' },
    { l: '超警戒断面数', v: over.length, u: '个', d: over.map((r) => r.n).join('、') || '无超警断面' },
    { l: '最高预报水位', v: maxPeak.peak.toFixed(2), u: 'm', d: maxPeak.n },
    { l: '最大涨幅', v: '+' + (maxRise.peak - maxRise.cur).toFixed(2), u: 'm', d: maxRise.n }
  ]
})

const chartOption = computed(() => ({
  grid: { left: 52, right: 20, top: 18, bottom: 66 },
  tooltip: { trigger: 'axis', valueFormatter: (v) => `${v} m` },
  xAxis: {
    type: 'category',
    data: rows.value.map((r) => r.n),
    axisLabel: { interval: 0, rotate: 24, fontSize: 12, color: '#606266' },
    axisLine: { lineStyle: { color: '#dcdfe6' } },
    axisTick: { show: false }
  },
  yAxis: {
    type: 'value',
    name: 'm',
    nameTextStyle: { color: '#909399' },
    axisLabel: { color: '#909399' },
    splitLine: { lineStyle: { color: '#f0f2f5' } },
    min: (v) => Math.floor((v.min - 0.2) * 10) / 10,
    max: (v) => Math.ceil((v.max + 0.2) * 10) / 10
  },
  series: [
    {
      type: 'bar',
      data: rows.value.map((r) => r.peak),
      barWidth: 24,
      itemStyle: { color: '#017de4', borderRadius: [3, 3, 0, 0] }
    }
  ]
}))

function exportCsv() {
  downloadCsv(
    '水情预测成果.csv',
    ['序号', '断面', '河道', '当前水位(m)', '预报最高(m)', '最高出现时间', '警戒水位(m)', '超警戒幅度(m)', '状态'],
    rows.value.map((r, i) => [
      i + 1, r.n, r.r, r.cur.toFixed(2), r.peak.toFixed(2), r.time, r.wz.toFixed(2),
      r.over.toFixed(2), r.over > 0 ? '超警戒' : '正常'
    ])
  )
}
</script>
