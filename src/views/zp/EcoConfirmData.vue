<template>
  <div class="qc">
    <!-- 顶部 -->
    <div class="qc-bar">
      <!-- <div class="qc-brand">
        <div class="ic"><el-icon><EditPen /></el-icon></div>
        <h1>质控数据</h1>
      </div> -->

      <div class="qc-ops">
        <div class="fld">
          <label>月份</label>
          <input v-model="month" type="month" />
        </div>
        <div class="fld">
          <label>站点</label>
          <select v-model="station">
            <option v-for="s in SH" :key="s.name" :value="s.name">{{ s.name }}（{{ s.river }}）</option>
          </select>
        </div>
        <button class="btn-primary" type="button" :disabled="locked" @click="confirmThisMonth">
          <span>✓</span>确认提交
        </button>
        <button class="btn-plain" type="button" @click="logVisible = true">
          <span>⟲</span>修改日志
        </button>
      </div>
    </div>

    <!-- 主体 -->
    <div class="qc-body">
      <QualityCalendar :station="station" :month="month" />
    </div>

    <!-- 修改日志 -->
    <el-dialog v-model="logVisible" title="修改日志" width="760px" append-to-body>
      <div class="log-sub">{{ station }} · {{ month }}</div>
      <table class="dt">
        <thead>
          <tr>
            <th style="width:150px">修改时间</th>
            <th style="width:100px">操作人</th>
            <th style="width:110px">日期</th>
            <th style="width:110px">字段</th>
            <th class="num">改前值</th>
            <th class="num">改后值</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(l, i) in logs" :key="i">
            <td class="muted">{{ l.time }}</td>
            <td>{{ l.user }}</td>
            <td>{{ l.date }}</td>
            <td>{{ l.field }}</td>
            <td class="num muted">{{ l.from }}</td>
            <td class="num">{{ l.to }}</td>
          </tr>
          <tr v-if="!logs.length">
            <td colspan="6" class="empty">暂无修改记录</td>
          </tr>
        </tbody>
      </table>
      <template #footer>
        <button class="btn-plain" @click="logVisible = false">关闭</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { EditPen } from '@element-plus/icons-vue'
import { ECO_SECTIONS } from '@/data/ecoFlow'
import { confirmMonth, logsOf, monthApproveOf } from '@/store/ecoConfirm'
import QualityCalendar from './components/QualityCalendar.vue'

// 登录用户可见的站点（演示版展示全部）
const SH = ECO_SECTIONS.filter((s) => !s.national)

const route = useRoute()

function pad(n) { return String(n).padStart(2, '0') }

// 本月质控的是上个月的数据，默认展示上个月
const month = ref((() => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
})())
const station = ref(SH[0].name)
/** 该月已审核归档：只读 */
const locked = computed(() => !!monthApproveOf(month.value))

function confirmThisMonth() {
  if (locked.value) {
    ElMessage.warning({ message: '该月已审核归档，需先在「质控管理」撤回审核', offset: 78 })
    return
  }
  confirmMonth(station.value, month.value)
  ElMessage.success({ message: `已提交 ${station.value} ${month.value} 质控数据`, offset: 78 })
}

const logVisible = ref(false)
const logs = computed(() => logsOf(station.value, month.value))

onMounted(() => {
  const q = route.query.month
  if (q && /^\d{4}-\d{2}$/.test(String(q))) month.value = String(q)
})
</script>

<style scoped>
.qc { display: flex; flex-direction: column; height: 100%; background: #f5f7fa; }

/* ---------- 顶部 ---------- */
.qc-bar {
  flex: none; display: flex; align-items: center; gap: 16px;
  height: 64px; padding: 0 20px; background: #fff; border-bottom: 1px solid #e5e7eb;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .04);
}
.qc-brand { display: flex; align-items: center; gap: 10px; }
.qc-brand .ic {
  width: 34px; height: 34px; border-radius: 8px; display: flex; align-items: center; justify-content: center;
  color: #fff; font-size: 17px; background: #017de4;
}
.qc-brand h1 { font-size: 18px; font-weight: 700; color: #1f2937; }

.qc-ops { display: flex; align-items: center; gap: 12px; }
.fld { display: flex; align-items: center; gap: 7px; }
.fld label { font-size: 13.5px; color: #6b7280; white-space: nowrap; }
.fld select, .fld input {
  height: 34px; padding: 0 10px; border: 1px solid #e5e7eb; border-radius: 8px;
  font-size: 13.5px; font-family: inherit; color: #1f2937; background: #fff; outline: none;
  transition: border-color .15s, box-shadow .15s;
}
.fld select { min-width: 170px; cursor: pointer; }
.fld input[type="month"] { width: 140px; }
.fld select:focus, .fld input:focus { border-color: #017de4; box-shadow: 0 0 0 2px rgba(1, 125, 228, .12); }

.btn-primary {
  display: inline-flex; align-items: center; gap: 6px;
  height: 34px; padding: 0 18px; border: none; border-radius: 8px;
  background: #017de4; color: #fff; font-size: 14px; font-weight: 500;
  font-family: inherit; cursor: pointer;
}
.btn-primary:hover { background: #0b6bb5; }
.btn-primary:disabled { opacity: .5; cursor: not-allowed; }
.btn-plain {
  display: inline-flex; align-items: center; gap: 6px;
  height: 34px; padding: 0 16px; border: 1px solid #e5e7eb; border-radius: 8px;
  background: #fff; color: #1f2937; font-size: 14px; font-family: inherit; cursor: pointer;
}
.btn-plain:hover { background: #f9fafb; }

/* ---------- 主体 ---------- */
.qc-body { flex: 1; min-height: 0; padding: 14px 18px 12px; display: flex; }
.qc-body > * { flex: 1; min-width: 0; }

.log-sub { margin-bottom: 10px; font-size: 13px; color: #6b7280; }
</style>
