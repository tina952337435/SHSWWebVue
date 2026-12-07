<template>
  <div class="ew">
    <!-- 条件栏 -->
    <div class="io-cond">
      <div class="io-fld">
        <label>开始时间</label>
        <input v-model="start" type="date" :min="EW_DATE_MIN" :max="EW_DATE_MAX" />
      </div>
      <div class="io-fld">
        <label>结束时间</label>
        <input v-model="end" type="date" :min="EW_DATE_MIN" :max="EW_DATE_MAX" />
      </div>
      <button class="qbtn" type="button" @click="doQuery">查询</button>
      <ExportButton @export="exportCsv" />
    </div>

    <div class="ew-body">
      <!-- 概览卡 -->
      <div class="io-stats">
        <div class="io-stat">
          <div class="st-l">统计断面</div>
          <div class="st-v">{{ rows.length }}<span class="st-u">个</span></div>
        </div>
        <div class="io-stat">
          <div class="st-l">达标断面</div>
          <div class="st-v" style="color:#1f8a55">{{ metCount }}<span class="st-u">个</span></div>
        </div>
        <div class="io-stat">
          <div class="st-l">未达标断面</div>
          <div class="st-v" style="color:#b06a1a">{{ rows.length - metCount }}<span class="st-u">个</span></div>
        </div>
        <div class="io-stat">
          <div class="st-l">平均达标率</div>
          <div class="st-v">{{ avgRate }}<span class="st-u">%</span></div>
        </div>
      </div>

      <!-- 特征值表 -->
      <div class="card ew-table">
        <div class="bd">
          <table class="dt">
            <thead>
              <tr>
                <th style="width:56px">序号</th>
                <th>断面</th>
                <th>所在河道</th>
                <th class="num">考核指标</th>
                <th class="num">考核目标</th>
                <th class="num">时段均值</th>
                <th class="num">最高值</th>
                <th class="num">最低值</th>
                <th class="num">低于目标天数</th>
                <th class="num" style="width:110px">达标率</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in rows" :key="r.name">
                <td class="muted">{{ i + 1 }}</td>
                <td><b>{{ r.name }}</b></td>
                <td class="muted">{{ r.river }}</td>
                <td class="num">
                  <span class="mtag" :class="r.isQ ? 'q' : 'z'">{{ r.isQ ? '流量' : '水位' }}</span>
                </td>
                <td class="num">{{ fmt(r.target, r.isQ ? 0 : 2) }} {{ r.unit }}</td>
                <td class="num">{{ fmt(r.avg, r.isQ ? 0 : 2) }} {{ r.unit }}</td>
                <td class="num">{{ fmt(r.max, r.isQ ? 0 : 2) }} {{ r.unit }}</td>
                <td class="num">{{ fmt(r.min, r.isQ ? 0 : 2) }} {{ r.unit }}</td>
                <td class="num" :class="{ warn: r.lowDays > 0 }">{{ r.lowDays }}</td>
                <td class="num">{{ r.rate.toFixed(1) }}%</td>
              </tr>
              <tr v-if="!rows.length">
                <td colspan="10" class="empty">请选择统计时段</td>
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
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import { ECO_SECTIONS } from '@/data/ecoFlow'
import { EW_DATE_MIN, EW_DATE_MAX, listDays, dayStats, flowOf } from '@/data/ecoWarn'

const start = ref('2026-01-01')
const end = ref('2026-10-31')

function fmt(v, d = 2) { return (v == null || isNaN(v)) ? '—' : Number(v).toFixed(d) }

const range = computed(() => {
  let s = String(start.value || '')
  let e = String(end.value || '')
  if (!s || !e) return null
  if (s > e) [s, e] = [e, s]
  return { s, e }
})

function doQuery() {
  // 数据随开始/结束时间响应式计算，查询按钮仅作刷新占位
  if (start.value > end.value) { const t = start.value; start.value = end.value; end.value = t }
}

/**
 * 每个断面在所选时段内的特征值
 * 流量断面：均值/最高/最低按流量统计；水位断面按水位统计
 */
const rows = computed(() => {
  if (!range.value) return []
  const days = listDays(range.value.s, range.value.e)
  if (!days.length) return []

  return ECO_SECTIONS.map((s, idx) => {
    const isQ = s.metric === 'q'
    const target = isQ ? s.q : s.z
    const unit = isQ ? 'm³/s' : 'm'

    let sum = 0
    let hi = -Infinity
    let lo = Infinity
    let met = 0
    let lowDays = 0

    days.forEach((d) => {
      const st = dayStats(idx, d.y, d.m, d.d)
      const avg = isQ ? flowOf(idx, d.y, d.m, d.d) : st.avg
      const max = isQ ? flowOf(idx, d.y, d.m, d.d) : st.max
      const min = isQ ? flowOf(idx, d.y, d.m, d.d) : st.min
      sum += avg
      if (max > hi) hi = max
      if (min < lo) lo = min
      if (avg >= target) met += 1
      else lowDays += 1
    })

    const n = days.length
    return {
      name: s.name,
      river: s.river,
      isQ,
      unit,
      target,
      avg: sum / n,
      max: hi,
      min: lo,
      lowDays,
      rate: (met / n) * 100
    }
  })
})

const metCount = computed(() => rows.value.filter((r) => r.rate >= 95).length)
const avgRate = computed(() => (rows.value.length
  ? (rows.value.reduce((a, r) => a + r.rate, 0) / rows.value.length).toFixed(1)
  : '—'))

function exportCsv() {
  const head = ['序号', '断面', '所在河道', '考核指标', '考核目标', '时段均值', '最高值', '最低值', '低于目标天数', '达标率']
  const lines = rows.value.map((r, i) => [
    i + 1,
    r.name,
    r.river,
    r.isQ ? '流量' : '水位',
    `${fmt(r.target, r.isQ ? 0 : 2)} ${r.unit}`,
    `${fmt(r.avg, r.isQ ? 0 : 2)} ${r.unit}`,
    `${fmt(r.max, r.isQ ? 0 : 2)} ${r.unit}`,
    `${fmt(r.min, r.isQ ? 0 : 2)} ${r.unit}`,
    r.lowDays,
    r.rate.toFixed(1) + '%'
  ])
  downloadCsv(`多站统计分析_${range.value.s}~${range.value.e}.csv`, head, lines)
}
</script>

<style scoped>
.qbtn {
  height: 32px; padding: 0 18px; border: none; border-radius: 4px;
  background: #017de4; color: #fff; font-size: 14px; font-family: inherit; cursor: pointer;
}
.qbtn:hover { background: #0b6bb5; }
.num.warn { color: #b06a1a; font-weight: 600; }
</style>
