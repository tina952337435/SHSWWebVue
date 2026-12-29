<template>
  <div class="rp">
    <!-- 左侧：河道列表 -->
    <aside class="rp-left">
      <div class="rp-left-hd">河道</div>
      <div class="rp-rivers">
        <div
          v-for="r in RIVERS"
          :key="r.k"
          class="rp-river"
          :class="{ on: r.k === riverKey }"
          @click="selectRiver(r)"
        >{{ r.n }}</div>
      </div>
    </aside>

    <!-- 右侧：时段 / 沿程线 / 明细表 / 回放 -->
    <div class="rp-main">
      <!-- 时间选择放在折线图上面 -->
      <div class="card rp-cond">
        <span class="lbl">时段</span>
        <span class="sub">从</span>
        <el-date-picker
          v-model="draftStart"
          type="datetime"
          format="YYYY-MM-DD HH时"
          time-format="HH"
          value-format="x"
          :clearable="false"
          :editable="false"
          placeholder="开始时间"
        />
        <span class="sub">到</span>
        <el-date-picker
          v-model="draftEnd"
          type="datetime"
          format="YYYY-MM-DD HH时"
          time-format="HH"
          value-format="x"
          :clearable="false"
          :editable="false"
          placeholder="结束时间"
        />
        <span class="lbl">类型</span>
        <div class="seg">
          <button
            v-for="g in GRANS"
            :key="g.k"
            type="button"
            :class="{ on: gran === g.k }"
            @click="setGran(g.k)"
          >{{ g.n }}</button>
        </div>
        <button class="rp-btn" type="button" @click="applyRange">查询</button>

        <span class="rp-cur">当前时间：<b>{{ curTimeText }}</b></span>
      </div>

      <!-- 沿程线 -->
      <div class="card rp-chart">
        <div class="rp-chart-hd">
          <span class="rp-title">{{ river.n }}水位沿程线</span>
        </div>
        <BarChart v-if="profile.times.length" :option="chartOption" :height="292" />
        <div v-else class="rp-empty">{{ emptyText }}</div>
      </div>

      <!-- 沿程明细表 -->
      <div class="card rp-table">
        <div ref="tbWrap" class="rp-tb-wrap">
          <table class="dt rp-dt">
            <thead>
              <tr>
                <th class="time-col">时间</th>
                <th v-for="st in profile.stations" :key="st.nm">{{ st.nm }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(t, i) in profile.times"
                :key="t"
                :class="{ on: i === curIdx }"
                @click="pickRow(i)"
              >
                <td class="time-col">{{ fmtTime(t) }}</td>
                <td v-for="st in profile.stations" :key="st.nm">
                  {{ st.values[i] == null ? '--' : st.values[i].toFixed(2) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 回放控制 -->
      <div class="card rp-play">
        <button class="play-btn" type="button" :title="playing ? '暂停' : '播放'" @click="togglePlay">
          {{ playing ? '❚❚' : '▶' }}
        </button>
        <input
          class="rp-slider"
          type="range"
          min="0"
          :max="Math.max(0, profile.times.length - 1)"
          :value="curIdx"
          @input="onSlide"
        />
        <span class="rp-time">{{ elapsedText }} / {{ totalText }}</span>
        <span class="rp-speed">
          倍速
          <select v-model.number="speed">
            <option :value="1">1×</option>
            <option :value="2">2×</option>
            <option :value="5">5×</option>
          </select>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import BarChart from '@/components/BarChart.vue'
import { RIVERS, buildRiverProfile } from '@/data/riverProfile'

const HOUR = 3600000
const pad2 = (n) => String(n).padStart(2, '0')

function fmtDate(ms) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
function fmtTime(ms) {
  const d = new Date(ms)
  return `${fmtDate(ms)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}
function fmtDur(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`
}
/* ---------------- 河道 ---------------- */
const riverKey = ref(RIVERS[0].k)
const river = computed(() => RIVERS.find((r) => r.k === riverKey.value) || RIVERS[0])

/* ---------------- 时段 ---------------- */
const NOW_H = Math.floor(Date.now() / HOUR) * HOUR
const draftStart = ref(NOW_H - 24 * HOUR)
const draftEnd = ref(NOW_H)
const range = reactive({ start: NOW_H - 24 * HOUR, end: NOW_H })

function applyRange() {
  let s = Number(draftStart.value)
  let e = Number(draftEnd.value)
  if (!s || !e || Number.isNaN(s) || Number.isNaN(e)) { ElMessage.warning('请选择正确的起止时间'); return }
  s = Math.floor(s / HOUR) * HOUR
  e = Math.floor(e / HOUR) * HOUR
  if (e <= s) { ElMessage.warning('结束时间需晚于开始时间'); return }
  if (e - s > 7 * 24 * HOUR) { ElMessage.warning('单次最多查询 7 天，请缩小时间范围'); return }
  stopPlay()
  range.start = s
  range.end = e
  curIdx.value = 0
}

/* ---------------- 过程数据 ---------------- */
const GRANS = [
  { k: '5min', n: '分钟' },
  { k: 'hour', n: '小时' },
  { k: 'day', n: '日' }
]
const gran = ref('5min')
const emptyText = computed(() => (gran.value === 'day' ? '所选时段内无每日 8 时数据，请调整时段' : '所选时段内无数据'))

const baseProfile = computed(() => buildRiverProfile(river.value, range.start, range.end))
const profile = computed(() => {
  const p = baseProfile.value
  if (gran.value === '5min') return p
  const idxs = []
  p.times.forEach((t, i) => {
    const d = new Date(t)
    if (gran.value === 'hour' && d.getMinutes() === 0) idxs.push(i)
    else if (gran.value === 'day' && d.getHours() === 8 && d.getMinutes() === 0) idxs.push(i)
  })
  return {
    times: idxs.map((i) => p.times[i]),
    stations: p.stations.map((st) => ({ ...st, values: idxs.map((i) => st.values[i]) }))
  }
})
const curIdx = ref(0)
const curTime = computed(() => profile.value.times[curIdx.value] ?? profile.value.times[0] ?? range.start)
const curTimeText = computed(() => fmtTime(curTime.value))
const elapsedText = computed(() => fmtDur(profile.value.times.length ? curTime.value - profile.value.times[0] : 0))
const totalText = computed(() => {
  const ts = profile.value.times
  return ts.length ? fmtDur(ts[ts.length - 1] - ts[0]) : '00:00:00'
})

function selectRiver(r) {
  if (r.k === riverKey.value) return
  stopPlay()
  riverKey.value = r.k
  curIdx.value = 0
}
function setGran(k) {
  if (gran.value === k) return
  stopPlay()
  gran.value = k
  curIdx.value = 0
}

/* ---------------- 沿程线图 ---------------- */
const chartOption = computed(() => {
  const p = profile.value
  const i = curIdx.value
  const sts = p.stations
  const labels = sts.map((s) => s.nm)
  const curVals = sts.map((s) => s.values[i] ?? null)
  const wrz = sts.map((s) => s.wrz)
  const grz = sts.map((s) => s.grz)
  const all = [...grz, ...curVals.filter((v) => v != null)]
  const yMax = Math.ceil((Math.max(...all) + 0.3) * 10) / 10
  return {
    animationDuration: 300,
    color: ['#2f8ee8', '#f56c6c', '#e6a23c'],
    legend: {
      top: 0,
      left: 'center',
      itemWidth: 18,
      itemHeight: 9,
      textStyle: { color: '#606266', fontSize: 12 },
      data: ['水位', '保证水位', '警戒水位']
    },
    tooltip: {
      trigger: 'axis',
      formatter: (arr) => {
        if (!arr || !arr.length) return ''
        let html = `<b>${arr[0].axisValue}</b>`
        for (const a of arr) {
          const v = a.value
          html += `<br/>${a.marker}${a.seriesName}：${v == null ? '--' : Number(v).toFixed(2) + ' m'}`
        }
        return html
      }
    },
    grid: { left: 58, right: 34, top: 46, bottom: 42 },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: false,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: {
        color: '#606266',
        fontSize: 12,
        interval: 0,
        rotate: labels.length > 8 ? 18 : 0,
        margin: 12
      }
    },
    yAxis: {
      type: 'value',
      name: '水位(m)',
      min: 0,
      max: yMax,
      nameTextStyle: { color: '#909399', fontSize: 12 },
      axisLabel: { color: '#606266', fontSize: 12 },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#eef2f6' } }
    },
    series: [
      {
        name: '水位',
        type: 'line',
        smooth: 0.25,
        symbol: 'circle',
        symbolSize: 7,
        connectNulls: true,
        data: curVals,
        lineStyle: { width: 2.5, color: '#2f8ee8' },
        itemStyle: { color: '#2f8ee8', borderColor: '#fff', borderWidth: 1.5 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(47,142,232,.42)' },
              { offset: 1, color: 'rgba(47,142,232,.05)' }
            ]
          }
        },
        label: {
          show: true,
          position: 'top',
          distance: 7,
          color: '#303133',
          fontSize: 11,
          formatter: (p) => (p.value == null ? '' : `${Number(p.value).toFixed(2)}m`)
        }
      },
      {
        name: '保证水位',
        type: 'line',
        data: grz,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { width: 1.5, color: '#f56c6c', type: 'dashed' },
        itemStyle: { color: '#f56c6c' },
        label: { show: false }
      },
      {
        name: '警戒水位',
        type: 'line',
        data: wrz,
        symbol: 'circle',
        symbolSize: 5,
        lineStyle: { width: 1.5, color: '#e6a23c', type: 'dashed' },
        itemStyle: { color: '#e6a23c' },
        label: { show: false }
      }
    ]
  }
})

/* ---------------- 回放 ---------------- */
const playing = ref(false)
const speed = ref(1)
let timer = null

function stopPlay() {
  playing.value = false
  if (timer) { clearInterval(timer); timer = null }
}
function startPlay() {
  const last = profile.value.times.length - 1
  if (last < 0) return
  if (curIdx.value >= last) curIdx.value = 0
  playing.value = true
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    const end = profile.value.times.length - 1
    if (end < 0 || curIdx.value >= end) { stopPlay(); return }
    curIdx.value = Math.min(end, curIdx.value + speed.value)
  }, 500)
}
function togglePlay() {
  if (playing.value) stopPlay()
  else startPlay()
}
function onSlide(e) {
  stopPlay()
  curIdx.value = Number(e.target.value)
}
function pickRow(i) {
  stopPlay()
  curIdx.value = i
}
onBeforeUnmount(stopPlay)

/* 回放时自动把当前时间行滚到可视区域 */
const tbWrap = ref(null)
watch(curIdx, async () => {
  await nextTick()
  const wrap = tbWrap.value
  if (!wrap) return
  const row = wrap.querySelector('tr.on')
  if (!row) return
  const rr = row.getBoundingClientRect()
  const wr = wrap.getBoundingClientRect()
  if (rr.top < wr.top) wrap.scrollTop -= wr.top - rr.top + 4
  else if (rr.bottom > wr.bottom) wrap.scrollTop += rr.bottom - wr.bottom + 4
})
</script>

<style scoped>
.rp {
  height: 100%;
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #f2f4f7;
  overflow: hidden;
}
.rp-left {
  width: 220px;
  flex: none;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.rp-left-hd {
  padding: 12px 14px;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  border-bottom: 1px solid #ebeef5;
}
.rp-rivers { flex: 1; overflow-y: auto; padding: 4px 0; }
.rp-river {
  padding: 10px 14px;
  font-size: 13.5px;
  color: #35506a;
  cursor: pointer;
  border-left: 3px solid transparent;
  white-space: nowrap;
}
.rp-river:hover { background: #f5f9ff; }
.rp-river.on { background: #ecf5ff; color: #017de4; border-left-color: #017de4; font-weight: 600; }

.rp-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}
.card {
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}

/* 顶部时段条件 */
.rp-cond {
  flex: none;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  flex-wrap: wrap;
}
.rp-cond .lbl { font-size: 13.5px; font-weight: 600; color: #303133; }
.rp-cond .sub { font-size: 13px; color: #606266; }
.rp-cond :deep(.el-date-editor.el-input) { width: 162px; }
.rp-cond :deep(.el-input__wrapper) {
  height: 30px;
  border-radius: 6px;
  box-shadow: 0 0 0 1px #dcdfe6 inset;
  padding: 0 8px;
}
.rp-cond :deep(.el-input__wrapper.is-focus) { box-shadow: 0 0 0 1px #017de4 inset; }
.rp-cond :deep(.el-input__inner) { font-size: 12.5px; color: #303133; font-family: inherit; }
.rp-btn {
  height: 30px;
  padding: 0 18px;
  border: none;
  border-radius: 6px;
  background: #017de4;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.rp-btn:hover { background: #0169c2; }
.seg { display: inline-flex; border: 1px solid #dcdfe6; border-radius: 6px; overflow: hidden; flex: none; }
.seg button {
  border: none; background: #fff; padding: 5px 11px; font-size: 12.5px; color: #606266;
  cursor: pointer; border-left: 1px solid #e4e7ed; font-family: inherit;
}
.seg button:first-child { border-left: none; }
.seg button:hover { color: #017de4; }
.seg button.on { background: #017de4; color: #fff; }
.rp-empty { height: 292px; display: flex; align-items: center; justify-content: center; color: #909399; font-size: 13px; }
.rp-cur { margin-left: auto; font-size: 13px; color: #606266; white-space: nowrap; }
.rp-cur b { color: #017de4; font-weight: 600; font-variant-numeric: tabular-nums; }

/* 折线图 */
.rp-chart { flex: none; padding: 8px 12px 4px; }
.rp-chart-hd { display: flex; justify-content: flex-end; padding: 0 4px; }
.rp-title { font-size: 16px; font-weight: 700; color: #1f2d3d; }

/* 明细表 */
.rp-table { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; }
.rp-tb-wrap { flex: 1; min-height: 0; overflow: auto; position: relative; }
.rp-dt { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.rp-dt th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f2f7fd;
  color: #35506a;
  font-weight: 600;
  padding: 7px 8px;
  border-bottom: 1px solid #dbe6f2;
  text-align: center;
  white-space: nowrap;
}
.rp-dt td {
  padding: 6px 8px;
  border-bottom: 1px solid #f0f2f5;
  text-align: center;
  color: #303133;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rp-dt .time-col { min-width: 142px; text-align: left; padding-left: 14px; }
.rp-dt tbody tr { cursor: pointer; }
.rp-dt tbody tr:hover td { background: #f7fbff; }
.rp-dt tbody tr.on td { background: #e6f2ff; color: #017de4; font-weight: 600; }

/* 回放条 */
.rp-play {
  flex: none;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
}
.play-btn {
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 50%;
  border: 1.5px solid #017de4;
  background: #fff;
  color: #017de4;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.play-btn:hover { background: #ecf5ff; }
.rp-slider { flex: 1; min-width: 0; accent-color: #017de4; cursor: pointer; }
.rp-time { font-size: 12.5px; color: #606266; font-variant-numeric: tabular-nums; white-space: nowrap; }
.rp-speed { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; color: #017de4; white-space: nowrap; }
.rp-speed select {
  height: 26px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 12px;
  color: #606266;
  outline: none;
  background: #fff;
}
</style>
