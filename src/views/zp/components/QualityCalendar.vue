<template>
  <div class="qcal">
    <!-- 星期表头 -->
    <div class="cal-hd">
      <span v-for="w in WEEK" :key="w.n">{{ w.n }}</span>
    </div>

    <!-- 日历 -->
    <div class="cal-grid">
      <div
        v-for="(c, i) in cells"
        :key="i"
        class="day-card"
        :class="{ empty: c.blank, today: c.today }"
      >
        <template v-if="!c.blank">
          <div class="dc-top">
            <span class="day">{{ c.day }}</span>
            <span v-if="c.edited" class="dot" title="该日有修改留痕"></span>
          </div>
          <div class="vr">
            <label>日均</label>
            <input v-model="c.avg" type="text" inputmode="decimal" :disabled="locked" @blur="saveDay(c)" />
          </div>
          <div class="vr">
            <label>最低</label>
            <input v-model="c.min" type="text" inputmode="decimal" :disabled="locked" @blur="saveDay(c)" />
          </div>
        </template>
      </div>
    </div>

    <!-- 图例 -->
    <div class="legend">
      <span><i class="dot-sample"></i>该日有修改留痕</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { ECO_SECTIONS } from '@/data/ecoFlow'
import { dayStats } from '@/data/ecoWarn'
import { confirmOf, submitConfirm, logChange, monthApproveOf } from '@/store/ecoConfirm'

const props = defineProps({
  station: { type: String, required: true }, // ECO_SECTIONS 中的断面名
  month: { type: String, required: true },   // YYYY-MM
  user: { type: String, default: '管理员' }
})

const WEEK = [{ n: '一' }, { n: '二' }, { n: '三' }, { n: '四' }, { n: '五' }, { n: '六' }, { n: '日' }]

function pad(n) { return String(n).padStart(2, '0') }
function d2(v) { return Number(v).toFixed(2) }
function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const idx = computed(() => ECO_SECTIONS.findIndex((s) => s.name === props.station))
/** 该月已归档：整月只读，需先在质控管理撤回审核 */
const locked = computed(() => !!monthApproveOf(props.month))

/** 日历单元：周一为首列 */
function buildCells() {
  const m = /^(\d{4})-(\d{2})$/.exec(props.month || '')
  const out = []
  if (!m) return out
  const y = Number(m[1])
  const mo = Number(m[2])
  const dim = new Date(y, mo, 0).getDate()
  const lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7
  const today = todayStr()

  for (let i = 0; i < lead; i++) out.push({ blank: true })

  for (let d = 1; d <= dim; d++) {
    const ds = `${y}-${pad(mo)}-${pad(d)}`
    const st = idx.value >= 0 ? dayStats(idx.value, y, mo, d) : { avg: 0, min: 0 }
    const conf = confirmOf(props.station, ds)
    const avg = conf ? d2(conf.avg) : d2(st.avg)
    const min = conf ? d2(conf.min) : d2(st.min)
    out.push({
      blank: false,
      day: d,
      today: ds === today,
      date: ds,
      avg,
      min,
      savedAvg: avg,
      savedMin: min,
      edited: !!conf
    })
  }

  const rest = out.length % 7 === 0 ? 0 : 7 - (out.length % 7)
  for (let i = 0; i < rest; i++) out.push({ blank: true })
  return out
}

const cells = ref(buildCells())
watch(() => [props.station, props.month], () => { cells.value = buildCells() })

/** 失焦保存某天，并留痕 */
function saveDay(c) {
  if (locked.value) {
    c.avg = c.savedAvg
    c.min = c.savedMin
    ElMessage.warning({ message: '该月已审核归档，需先在「质控管理」撤回审核', offset: 78 })
    return
  }
  const v = parseFloat(c.avg)
  const n = parseFloat(c.min)
  if (!Number.isFinite(v) || !Number.isFinite(n)) {
    c.avg = c.savedAvg
    c.min = c.savedMin
    ElMessage.warning({ message: '请输入合法的日均/最低水位', offset: 78 })
    return
  }
  c.avg = d2(v)
  c.min = d2(n)

  if (Number(c.savedAvg) !== Number(c.avg)) {
    logChange({ section: props.station, date: c.date, field: '日均水位', from: c.savedAvg, to: c.avg, user: props.user })
  }
  if (Number(c.savedMin) !== Number(c.min)) {
    logChange({ section: props.station, date: c.date, field: '最低水位', from: c.savedMin, to: c.min, user: props.user })
  }

  c.savedAvg = c.avg
  c.savedMin = c.min
  submitConfirm(props.station, c.date, Number(c.avg), Number(c.min))
  c.edited = true
}
</script>

<style scoped>
.qcal {
  display: flex; flex-direction: column;
  width: 100%; flex: 1; min-width: 0;
  height: 100%; min-height: 0; gap: 8px;
}

.cal-hd { flex: none; display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; }
.cal-hd span { text-align: center; padding: 2px 0; font-size: 13px; color: #6b7280; font-weight: 500; }

.cal-grid {
  flex: 1; min-height: 0; display: grid;
  grid-template-columns: repeat(7, 1fr);
  /* 行高给下限：容器再矮也不会把卡片压扁（宁可整体滚动） */
  grid-auto-rows: minmax(78px, 1fr);
  gap: 6px;
  overflow-y: auto;
  align-content: start;
}
.day-card {
  background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 6px 9px;
  display: flex; flex-direction: column; justify-content: center; min-height: 0; overflow: hidden;
  transition: box-shadow .2s, border-color .2s;
}
.day-card:hover { box-shadow: 0 4px 12px rgba(0, 0, 0, .08); border-color: rgba(1, 125, 228, .3); }
.day-card.empty { background: transparent; border-color: transparent; box-shadow: none; }
.day-card.empty:hover { box-shadow: none; border-color: transparent; }
.day-card.today { border-color: #017de4; box-shadow: 0 0 0 1px rgba(1, 125, 228, .18) inset; }

.dc-top { flex: none; display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.day {
  width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 600; color: #1f2937; background: #f3f4f6;
}
.dot {
  width: 14px; height: 14px; border-radius: 50%; background: #26a869;
  border: 2px solid #fff; box-shadow: 0 0 0 1.5px rgba(38, 168, 105, .45);
}

.vr { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.vr + .vr { margin-top: 5px; }
.vr label { flex: none; font-size: 12.5px; color: #6b7280; }
.vr input {
  width: 82px; height: 26px; padding: 0 7px;
  border: 1px solid #e5e7eb; border-radius: 4px; background: #fff;
  font-size: 12.5px; font-family: inherit; color: #1f2937; text-align: right; outline: none;
  font-variant-numeric: tabular-nums;
  transition: border-color .15s, box-shadow .15s;
}
.vr input:focus { border-color: #017de4; box-shadow: 0 0 0 1px rgba(1, 125, 228, .18); }
.vr input:disabled { background: #f5f7fa; color: #9aa4b0; cursor: not-allowed; }

.legend {
  flex: none; display: flex; align-items: center; gap: 22px;
  padding: 7px 14px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px;
  font-size: 12.5px; color: #6b7280;
}
.legend span { display: inline-flex; align-items: center; gap: 7px; }
.legend .dot-sample {
  width: 12px; height: 12px; border-radius: 50%; background: #26a869;
  border: 2px solid #fff; box-shadow: 0 0 0 1.5px rgba(38, 168, 105, .45);
  display: inline-block;
}
</style>
