<template>
  <div class="mc">
    <!-- 条件栏 -->
    <div class="io-cond">
      <div class="io-fld">
        <label>年份</label>
        <select v-model.number="year" style="width:120px">
          <option v-for="y in YEARS" :key="y" :value="y">{{ y }} 年</option>
        </select>
      </div>
      <div class="io-fld">
        <label>月份</label>
        <select v-model.number="month" style="width:110px">
          <option v-for="m in MONTHS" :key="m" :value="m">{{ m }} 月</option>
        </select>
      </div>

      <div class="io-scale">
        <span class="sc-lb">统计维度</span>
        <div class="sc-tabs">
          <span
            v-for="d in DIMS" :key="d.k"
            class="sc-item" :class="{ on: dim === d.k }"
            @click="dim = d.k"
          >{{ d.n }}</span>
        </div>
      </div>

      <div class="mc-ops">
        <div class="mc-model" :class="{ offline: !online }">
          <i class="dot"></i>模型{{ online ? '在线' : '离线' }}
        </div>
        <button class="mc-recalc" type="button" :disabled="recalculating" @click="doRecalc">
          <span class="ck">⚡</span>{{ recalculating ? '重算中…' : '重算' }}
        </button>
      </div>
    </div>

    <div class="mc-body">
      <!-- 过程线 -->
      <div class="card mc-chart">
        <div class="hd">
          {{ year }} 年 {{ month }} 月逐日水资源量
        </div>
        <div class="bd">
          <BarChart v-if="chartOption" :option="chartOption" :height="230" />
        </div>
      </div>

      <!-- 汇总表 -->
      <div class="card mc-table">
        <div class="hd">
          {{ dimName }}水资源量汇总
        </div>
        <div class="bd">
          <table class="dt">
            <thead>
              <tr>
                <th style="width:5%">序号</th>
                <th style="width:16%">分区名称</th>
                <th class="num" style="width:11%">水面(km²)</th>
                <th class="num" style="width:11%">水田(km²)</th>
                <th class="num" style="width:11%">旱地(km²)</th>
                <th class="num" style="width:11%">城镇(km²)</th>
                <th class="num" style="width:22%">地表水资源量(亿m³)</th>
                <th class="num" style="width:13%">地表径流深(mm)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in result.summary" :key="r.name">
                <td class="muted">{{ r.idx }}</td>
                <td><b>{{ r.name }}</b></td>
                <td class="num">{{ r.water.toFixed(1) }}</td>
                <td class="num">{{ r.paddy.toFixed(1) }}</td>
                <td class="num">{{ r.dry.toFixed(1) }}</td>
                <td class="num">{{ r.urban.toFixed(1) }}</td>
                <td class="num">{{ r.v.toFixed(3) }}</td>
                <td class="num">{{ r.depth.toFixed(1) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 重算进度遮罩 -->
    <div v-if="recalculating" class="mc-mask">
      <div class="mc-pop">
        <div class="spin"></div>
        <div class="t1">模型后台重算中</div>
        <div class="t2">正在重新计算 {{ year }} 年 {{ month }} 月水资源量…</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import BarChart from '@/components/BarChart.vue'
import { DIMS, YEARS, MONTHS, extractMonth } from '@/data/modelCalc'

const now = new Date()

const year = ref(now.getFullYear())
const month = ref(now.getMonth() === 0 ? 12 : now.getMonth()) // 默认上个月
const dim = ref('adm')

const online = ref(true)
const recalculating = ref(false)

const result = ref(null)
const version = ref(1)

const dimName = computed(() => (DIMS.find((d) => d.k === dim.value) || {}).n || '行政区')

/** 后台定时程序的成果：进入页面、切换年月/维度时直接展示最新结果 */
function load() {
  result.value = extractMonth(year.value, month.value, 'hour', dim.value, version.value)
}

watch([year, month, dim], load, { immediate: true })

/** 重算：驱动后台模型重新计算，完成后刷新成果 */
function doRecalc() {
  if (recalculating.value) return
  if (!online.value) {
    ElMessage.warning({ message: '模型当前离线，无法重算', offset: 78 })
    return
  }
  recalculating.value = true
  setTimeout(() => {
    version.value += 1
    online.value = true
    recalculating.value = false
    load()
  }, 1800)
}

const chartOption = computed(() => {
  const r = result.value
  if (!r || !r.daily.length) return null
  return {
    grid: { left: 62, right: 24, top: 34, bottom: 36 },
    legend: {
      top: 0, right: 8, itemWidth: 12, itemHeight: 12, itemGap: 16,
      icon: 'roundRect', textStyle: { fontSize: 12, color: '#606266' }
    },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const p = r.daily[ps[0].dataIndex]
        if (!p) return ''
        const d = (((p.v - p.ref) / p.ref) * 100).toFixed(1)
        return `${year.value}年${p.label}<br/>模型计算：<b>${p.v.toFixed(3)}</b> 亿m³<br/>传统算法：${p.ref.toFixed(3)} 亿m³<br/>偏差 ${d}%`
      }
    },
    xAxis: {
      type: 'category',
      data: r.daily.map((p) => p.date),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { fontSize: 11, color: '#909399', margin: 10, hideOverlap: true }
    },
    yAxis: {
      type: 'value',
      name: '亿m³',
      nameTextStyle: { fontSize: 11, color: '#909399' },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#606266', formatter: (v) => v.toFixed(2) },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: [
      {
        name: '模型计算值',
        type: 'line',
        smooth: 0.2,
        showSymbol: false,
        lineStyle: { width: 2, color: '#017de4' },
        itemStyle: { color: '#017de4' },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(1,125,228,.20)' },
              { offset: 1, color: 'rgba(1,125,228,.02)' }
            ]
          }
        },
        data: r.daily.map((p) => p.v)
      },
      {
        name: '传统算法',
        type: 'line',
        smooth: 0.2,
        showSymbol: false,
        lineStyle: { width: 1.4, color: '#26a869', type: 'dashed' },
        itemStyle: { color: '#26a869' },
        data: r.daily.map((p) => p.ref)
      }
    ]
  }
})
</script>

<style scoped>
.mc { position: relative; display: flex; flex-direction: column; height: 100%; background: #f2f4f7; }
.mc-body {
  flex: 1; min-height: 0; overflow: auto; padding: 10px;
  display: flex; flex-direction: column; gap: 10px;
}

.sc-lb { font-size: 13px; color: var(--txt2); margin-right: 8px; white-space: nowrap; }
.io-scale { display: flex; align-items: center; }

.mc-ops { margin-left: auto; display: flex; align-items: center; gap: 12px; }

/* 模型在线状态 */
.mc-model {
  display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px;
  border-radius: 15px; font-size: 13px; color: #1f8a55; background: #eaf7ef;
  border: 1px solid #c9e9d6; white-space: nowrap;
}
.mc-model .dot {
  width: 7px; height: 7px; border-radius: 50%; background: #26a869;
  box-shadow: 0 0 0 3px rgba(38, 168, 105, .18);
}
.mc-model.offline { color: #8a94a3; background: #f2f4f7; border-color: #e2e8ee; }
.mc-model.offline .dot { background: #b0bcc9; box-shadow: none; }

.mc-recalc {
  display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 18px;
  border-radius: 6px; font-size: 14px; font-weight: 600; font-family: inherit; cursor: pointer;
  border: 1px solid #b7ddc7; background: #f2fbf6; color: #1f9d62;
}
.mc-recalc:hover:not(:disabled) { background: #e6f7ee; }
.mc-recalc:disabled { opacity: .55; cursor: not-allowed; }
.ck { font-size: 13px; }

.mc-chart { flex: none; }
.mc-chart .bd { padding: 6px 10px 0; }
.mc-table { flex: none; }
.mc-table .bd { padding: 0; }
.mc-table table.dt { table-layout: fixed; width: 100%; }
.mc-table table.dt td { height: 38px; }

/* 重算遮罩 */
.mc-mask {
  position: absolute; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center;
  background: rgba(13, 35, 58, .28);
}
.mc-pop {
  min-width: 320px; padding: 26px 34px; text-align: center; background: #fff;
  border-radius: 10px; box-shadow: 0 20px 50px rgba(10, 35, 60, .3);
}
.mc-pop .spin {
  width: 34px; height: 34px; margin: 0 auto 14px; border-radius: 50%;
  border: 3px solid #dbe8fa; border-top-color: #017de4; animation: mcSpin .8s linear infinite;
}
@keyframes mcSpin { to { transform: rotate(360deg) } }
.mc-pop .t1 { font-size: 15px; font-weight: 700; color: #1f2d3d; }
.mc-pop .t2 { margin-top: 6px; font-size: 12.5px; color: #8296a8; }
</style>
