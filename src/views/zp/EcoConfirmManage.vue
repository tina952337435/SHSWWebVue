<template>
  <div class="rm">
    <div class="rm-bar">
      <div class="l">
        <span class="lb">年份</span>
        <select v-model="fYear">
          <option value="all">全部</option>
          <option v-for="y in YEARS" :key="y" :value="String(y)">{{ y }} 年</option>
        </select>
        <ExportButton @export="exportCsv" />
      </div>
    </div>

    <div class="rm-body">
      <div class="rm-card">
        <table class="dt">
          <thead>
            <tr>
              <th style="width:64px">序号</th>
              <th style="width:150px">月份</th>
              <th style="width:210px">审核进度</th>
              <th style="width:130px">状态</th>
              <th style="width:210px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="r.month">
              <td class="muted">{{ i + 1 }}</td>
              <td><b>{{ r.month }}</b></td>
              <td>
                <div class="qc-prog">
                  <div class="qc-bar">
                    <i class="ap" :style="{ width: (r.approved ? 100 : 0) + '%' }"></i>
                    <i class="cf" :style="{ width: (r.approved ? 0 : (r.confirmed / 9 * 100)) + '%' }"></i>
                  </div>
                  <span>{{ r.confirmed }}/9 区</span>
                </div>
              </td>
              <td><span class="qc-tag" :class="r.status.k">{{ r.status.n }}</span></td>
              <td>
                <button class="qc-op" type="button" @click="openDetail(r)">查看</button>
                <button class="qc-op copy" type="button" title="复制该月质控数据页面链接" @click="copyLink(r)">复制</button>
                <button
                  v-if="!r.approved" class="qc-op archive" type="button"
                  :disabled="r.confirmed < SH.length"
                  :title="r.confirmed < SH.length ? '9 个区全部确认后才能归档' : '一键审核并归档该月数据'"
                  @click="archive(r)"
                >归档</button>
                <button v-else class="qc-op revoke" type="button" title="撤回审核，恢复可编辑" @click="revoke(r)">撤回</button>
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="5" class="empty">暂无数据</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import { ECO_SECTIONS } from '@/data/ecoFlow'
import {
  monthConfirmOf, monthApproveOf, approveMonth, revokeMonthApprove, confirmMonth
} from '@/store/ecoConfirm'

const SH = ECO_SECTIONS.filter((s) => !s.national) // 9 个断面 = 9 个区
const router = useRouter()

const fYear = ref('all')
const YEARS = (() => {
  const y = new Date().getFullYear()
  return [y, y - 1]
})()

function pad(n) { return String(n).padStart(2, '0') }

/** 可质控月份：去年全年 + 今年到上月（当月数据不完整不计入） */
function allMonths() {
  const now = new Date()
  const y = now.getFullYear()
  const out = []
  for (let yy = y - 1; yy <= y; yy++) {
    const end = yy === y ? now.getMonth() : 12
    for (let m = 1; m <= end; m++) out.push(`${yy}-${pad(m)}`)
  }
  return out.reverse()
}

/** 距当前月份数 */
function monthsAgo(month) {
  const [y, m] = month.split('-').map(Number)
  const now = new Date()
  return (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m)
}

const rows = computed(() =>
  allMonths()
    .filter((m) => fYear.value === 'all' || m.startsWith(fYear.value))
    .map((month) => {
      const confirmed = SH.filter((s) => monthConfirmOf(s.name, month)).length
      const approved = !!monthApproveOf(month)
      const status = approved
        ? { k: 'done', n: '已审核' }
        : confirmed >= SH.length
          ? { k: 'review', n: '待审核' }
          : { k: 'pending', n: '待确认' }
      return { month, confirmed, approved, status }
    })
)

onMounted(() => {
  // 演示：半年前的月份视为各区已确认并归档（保留已有归档数据的展示效果）
  allMonths().forEach((month) => {
    if (monthsAgo(month) < 6 || monthApproveOf(month)) return
    SH.forEach((s) => { if (!monthConfirmOf(s.name, month)) confirmMonth(s.name, month) })
    approveMonth(month)
  })
})

/** 一键归档：整月所有断面一次性审核通过，归档后锁定 */
function archive(r) {
  ElMessageBox.confirm(
    `将 ${r.month} 的 ${SH.length} 个区质控数据一键审核归档？归档后整月锁定，不可修改。`,
    '归档确认',
    { confirmButtonText: '归档', cancelButtonText: '取消', type: 'info' }
  )
    .then(() => {
      approveMonth(r.month)
      ElMessage.success({ message: `${r.month} 已审核归档`, offset: 78 })
    })
    .catch(() => {})
}

/** 撤回归档：回到待审核，可继续修改 */
function revoke(r) {
  ElMessageBox.confirm(
    `撤回 ${r.month} 的审核？撤回后各区可继续修改、重新提交。`,
    '撤回确认',
    { confirmButtonText: '撤回', cancelButtonText: '取消', type: 'warning' }
  )
    .then(() => {
      revokeMonthApprove(r.month)
      ElMessage.success({ message: `${r.month} 已撤回审核`, offset: 78 })
    })
    .catch(() => {})
}

function openDetail(r) { router.push(`/zp/qrsj?month=${r.month}`) }

/** 复制该月质控数据页面的链接 */
async function copyLink(r) {
  const url = `${location.origin}${location.pathname}#/zp/qrsj?month=${r.month}`
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url)
    } else {
      const ta = document.createElement('textarea')
      ta.value = url
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    ElMessage.success({ message: '链接已复制', offset: 78 })
  } catch (e) {
    ElMessage.warning({ message: '复制失败，请手动复制地址栏链接', offset: 78 })
  }
}

function exportCsv() {
  const head = ['序号', '月份', '已确认', '状态']
  const lines = rows.value.map((r, i) => [i + 1, r.month, `${r.confirmed}/9 区`, r.status.n])
  downloadCsv('质控管理.csv', head, lines)
}
</script>

<style scoped>
/* 左侧年份筛选 */
.rm-bar .l .lb { font-size: 14px; font-weight: 400; color: var(--txt2); }
.rm-bar .l select {
  height: 30px; border: 1px solid #dcdfe6; border-radius: 3px; padding: 0 8px;
  font-size: 14px; font-family: inherit; color: var(--txt); background: #fff;
  outline: none; cursor: pointer;
}
.rm-bar .l select:focus { border-color: var(--nav); }

.qc-tag {
  display: inline-block; padding: 1px 10px; border-radius: 10px;
  font-size: 12px; line-height: 1.7; font-weight: 500;
}
.qc-tag.pending { color: #0b6bb5; background: #e8f2fc; }
.qc-tag.review { color: #6b4fae; background: #f2edfc; }
.qc-tag.done { color: #1f9d62; background: #e8f6ee; }

.qc-prog { display: flex; align-items: center; gap: 8px; justify-content: center; }
.qc-bar {
  display: flex; width: 92px; height: 6px; border-radius: 3px; background: #eef2f7; overflow: hidden;
}
.qc-bar i { display: block; height: 100%; }
.qc-bar .ap { background: linear-gradient(90deg, #3fae7a, #26a869); }
.qc-bar .cf { background: linear-gradient(90deg, #4d93d0, #017de4); }
.qc-prog span { font-size: 12px; color: #5b6b7b; font-variant-numeric: tabular-nums; white-space: nowrap; }

.qc-op {
  padding: 3px 12px; border: 1px solid #017de4; border-radius: 4px;
  background: #fff; color: #017de4; font-size: 12.5px; font-family: inherit;
  cursor: pointer; transition: background .15s, color .15s;
}
.qc-op:hover { background: #eaf4fe; }
.qc-op:disabled { opacity: .45; cursor: not-allowed; }
.qc-op + .qc-op { margin-left: 8px; }

/* 复制：紫色 */
.qc-op.copy { border-color: #8a63d2; color: #6b4fae; }
.qc-op.copy:hover { background: #f5f1fd; }

/* 归档：绿色 */
.qc-op.archive { border-color: #26a869; color: #1f9d62; }
.qc-op.archive:hover:not(:disabled) { background: #eaf7ef; }

/* 撤回：浅蓝底实心，和「查看」区分又不像失效 */
.qc-op.revoke { border-color: #9cc6ee; background: #eaf4fe; color: #0b6bb5; }
.qc-op.revoke:hover { background: #dcecfd; }
</style>
