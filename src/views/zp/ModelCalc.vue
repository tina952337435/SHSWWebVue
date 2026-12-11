<template>
  <div class="mc">
    <!-- 页签 -->
    <div class="mc-tabs">
      <span :class="{ on: tab === 'calc' }" @click="tab = 'calc'">模型计算</span>
      <span :class="{ on: tab === 'cmp' }" @click="tab = 'cmp'">对比</span>
    </div>

    <div class="mc-body">
      <!-- 模型计算：按月尺度的成果表 -->
      <template v-if="tab === 'calc'">
        <div class="mc-sub">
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
          <div class="mc-sub-r">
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
            <button class="mc-recalc" type="button" :disabled="recalculating" @click="doRecalc">
              <span class="ck">⚡</span>{{ recalculating ? '重算中…' : '重算' }}
            </button>
          </div>
          <div class="mc-model" :class="{ offline: !online }">
            <i class="dot"></i>模型{{ online ? '在线' : '离线' }}
          </div>
        </div>

        <div class="card mc-table">
          <div class="hd">{{ dimName }}水资源量汇总</div>
          <div class="bd">
            <table class="dt">
              <thead>
                <tr>
                  <th style="width:10%">序号</th>
                  <th style="width:32%">分区名称</th>
                  <th class="num" style="width:30%">地表水资源量(亿m³)</th>
                  <th class="num" style="width:28%">地表径流深(mm)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="r in result.summary" :key="r.name">
                  <td class="muted">{{ r.idx }}</td>
                  <td><b>{{ r.name }}</b></td>
                  <td class="num">{{ r.v.toFixed(3) }}</td>
                  <td class="num">{{ r.depth.toFixed(1) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- 对比：选某一年，模型 vs 传统算法，柱状图 -->
      <template v-else>
        <div class="mc-sub">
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
          <div class="mc-sub-r">
            <div class="io-fld">
              <label>年份</label>
              <select v-model.number="cmpYear" style="width:120px">
                <option v-for="y in YEARS" :key="y" :value="y">{{ y }} 年</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card mc-chart">
          <div class="hd">{{ cmpYear }} 年 {{ dimName }} · 模型与传统算法对比</div>
          <div class="bd">
            <BarChart :option="cmpOption" :height="360" />
          </div>
        </div>
      </template>
    </div>

    <!-- 重算进度遮罩 -->
    <div v-if="recalculating" class="mc-mask">
      <div class="mc-pop">
        <div class="spin"></div>
        <div class="t1">模型后台重算中</div>
        <div class="t2">正在重新计算水资源量…</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import BarChart from '@/components/BarChart.vue'
import { DIMS, YEARS, MONTHS, extractMonth, extractYear } from '@/data/modelCalc'

const now = new Date()

const tab = ref('calc')
const year = ref(now.getFullYear())
const month = ref(now.getMonth() === 0 ? 12 : now.getMonth()) // 默认上个月
const cmpYear = ref(now.getFullYear())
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

/* ---------------- 对比（选一年，x=分区，模型 vs 传统） ---------------- */
const cmpData = computed(() => extractYear(cmpYear.value, dim.value, version.value))

const cmpOption = computed(() => {
  const d = cmpData.value
  if (!d || !d.summary.length) return {}
  return {
    grid: { left: 10, right: 14, top: 44, bottom: 8, containLabel: true },
    legend: {
      top: 4, itemWidth: 12, itemHeight: 12, itemGap: 16,
      textStyle: { fontSize: 12, color: '#606266' }
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (ps) => `${ps[0].name}<br/>${ps.map((p) => `${p.marker}${p.seriesName}：<b>${Number(p.value).toFixed(3)}</b> 亿m³`).join('<br/>')}`
    },
    xAxis: {
      type: 'category', data: d.summary.map((r) => r.name), axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { fontSize: 11, color: '#909399', interval: 0, rotate: d.summary.length > 8 ? 32 : 0 }
    },
    yAxis: {
      type: 'value', name: '亿m³',
      nameTextStyle: { fontSize: 11, color: '#909399' },
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#606266' },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: [
      {
        name: '模型计算', type: 'bar', barMaxWidth: 18,
        itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] },
        data: d.summary.map((r) => +r.v.toFixed(3))
      },
      {
        name: '传统算法', type: 'bar', barMaxWidth: 18,
        itemStyle: { color: '#26a869', borderRadius: [2, 2, 0, 0] },
        data: d.summary.map((r) => +r.ref.toFixed(3))
      }
    ]
  }
})
</script>

<style scoped>
.mc { position: relative; display: flex; flex-direction: column; height: 100%; background: #f2f4f7; }

.sc-lb { font-size: 13px; color: var(--txt2); margin-right: 8px; white-space: nowrap; }
.io-scale { display: flex; align-items: center; }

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

/* 页签 */
.mc-tabs {
  flex: none; display: flex; gap: 4px; padding: 0 16px;
  background: #fff; border-bottom: 1px solid #e6ebf2;
}
.mc-tabs span {
  padding: 10px 18px; font-size: 14px; color: #5b6b7b; cursor: pointer; user-select: none;
  border-bottom: 2px solid transparent; margin-bottom: -1px;
}
.mc-tabs span:hover { color: #017de4; }
.mc-tabs span.on { color: #017de4; border-bottom-color: #017de4; font-weight: 700; }

.mc-body {
  flex: 1; min-height: 0; overflow: auto; padding: 10px;
  display: flex; flex-direction: column; gap: 10px;
}

/* 页签内条件行：统计维度 + 年月 + 重算靠左，模型状态靠右 */
.mc-sub {
  flex: none; display: flex; align-items: center; justify-content: flex-start; gap: 20px;
  padding: 10px 14px; background: #fff; border: 1px solid var(--bnd); border-radius: 4px;
}
.mc-sub-r { display: flex; align-items: center; gap: 16px; }
.mc-sub > .mc-model { margin-left: auto; }

.mc-chart { flex: none; }
.mc-chart .bd { padding: 8px 12px 4px; }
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
