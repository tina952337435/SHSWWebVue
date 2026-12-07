/**
 * 质控数据（demo）
 * 区县对 9 个上海市重点河道断面的日均水位 / 最低水位进行校核，可修改后提交；
 * 提交后进入「待审核」，市局审核通过后数据锁定，需「撤回审核」才能再次修改。
 * 每次提交、审核均留痕（时间），存 localStorage。
 */
import { ref } from 'vue'

const KEY = 'shsw-eco-confirm-v2'

/** 状态：submitted 待审核 / approved 已审核 */
export const CONFIRM_STATUS = {
  submitted: '待审核',
  approved: '已审核'
}

function pad(n) { return String(n).padStart(2, '0') }
function now() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (e) {
    /* 忽略损坏的本地数据 */
  }
  return []
}

/** 确认记录：{ section, date, avg, min, time, status, auditor, auditTime } */
export const confirms = ref(load())

function persist() { localStorage.setItem(KEY, JSON.stringify(confirms.value)) }

/** 某断面某日的确认记录 */
export function confirmOf(section, date) {
  return confirms.value.find((c) => c.section === section && c.date === date) || null
}

/** 该月是否已审核归档（归档后整月锁定） */
export function isMonthArchived(month) {
  return !!monthApproveOf(month)
}

/** 是否已审核锁定 */
export function isApproved(section, date) {
  const c = confirmOf(section, date)
  return !!c && c.status === 'approved'
}

/** 提交确认：新建或更新数值，状态回到「待审核」，同时清空上一轮审核痕迹 */
export function submitConfirm(section, date, avg, min) {
  if (isMonthArchived(date.slice(0, 7))) return false
  const existing = confirmOf(section, date)
  if (existing && existing.status === 'approved') return false
  const time = now()
  if (existing) {
    existing.avg = avg
    existing.min = min
    existing.time = time
    existing.status = 'submitted'
    existing.auditor = ''
    existing.auditTime = ''
  } else {
    confirms.value.push({
      section, date, avg, min, time,
      status: 'submitted', auditor: '', auditTime: ''
    })
  }
  persist()
  return true
}

/** 审核通过 */
export function approveConfirm(section, date, auditor = '管理员') {
  const c = confirmOf(section, date)
  // 必须先「提交确认」，处于待审核状态才允许审核
  if (!c || c.status !== 'submitted') return false
  c.status = 'approved'
  c.auditor = auditor
  c.auditTime = now()
  persist()
  return true
}

/** 撤回审核：回到「待审核」，可再次修改 */
export function revokeConfirm(section, date) {
  const c = confirmOf(section, date)
  if (!c) return false
  c.status = 'submitted'
  c.auditor = ''
  c.auditTime = ''
  persist()
  return true
}

/* ================= 按月确认（质控管理按月审核） ================= */
const MKEY = 'shsw-eco-month-confirm-v1'

function loadMonth() {
  try {
    const raw = localStorage.getItem(MKEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (e) {
    /* 忽略损坏数据 */
  }
  return []
}

/** 月确认记录：{ section, month(YYYY-MM), time } */
export const monthConfirms = ref(loadMonth())
function persistMonth() { localStorage.setItem(MKEY, JSON.stringify(monthConfirms.value)) }

/** 某断面某月是否已确认 */
export function monthConfirmOf(section, month) {
  return monthConfirms.value.find((c) => c.section === section && c.month === month) || null
}

/** 确认某断面某月（重复确认更新时间） */
export function confirmMonth(section, month) {
  if (isMonthArchived(month)) return false
  const e = monthConfirmOf(section, month)
  if (e) { e.time = now(); persistMonth(); return true }
  monthConfirms.value.push({ section, month, time: now() })
  persistMonth()
  return true
}

/** 撤销某断面某月确认 */
export function revokeMonth(section, month) {
  if (isMonthArchived(month)) return false
  const i = monthConfirms.value.findIndex((c) => c.section === section && c.month === month)
  if (i >= 0) { monthConfirms.value.splice(i, 1); persistMonth(); return true }
  return false
}

/* ================= 按月审核 / 归档（管理员一键） ================= */
const AKEY = 'shsw-eco-month-approve-v1'

function loadApprove() {
  try {
    const raw = localStorage.getItem(AKEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (e) {
    /* 忽略损坏数据 */
  }
  return []
}

/** 月审核记录：{ month(YYYY-MM), auditor, time } */
export const monthApprovals = ref(loadApprove())
function persistApprove() { localStorage.setItem(AKEY, JSON.stringify(monthApprovals.value)) }

/** 某月是否已归档 */
export function monthApproveOf(month) {
  return monthApprovals.value.find((a) => a.month === month) || null
}

/** 一键归档：整月所有断面一次性审核通过，归档后锁定 */
export function approveMonth(month, auditor = '管理员') {
  if (!month || monthApproveOf(month)) return false
  monthApprovals.value.push({ month, auditor, time: now() })
  persistApprove()
  return true
}

/** 撤回归档：回到待审核，数据可继续修改 */
export function revokeMonthApprove(month) {
  const i = monthApprovals.value.findIndex((a) => a.month === month)
  if (i < 0) return false
  monthApprovals.value.splice(i, 1)
  persistApprove()
  return true
}

/* ================= 修改日志（质控数据留痕） ================= */
const LKEY = 'shsw-eco-change-log-v1'

function loadLog() {
  try {
    const raw = localStorage.getItem(LKEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (e) {
    /* 忽略损坏数据 */
  }
  return []
}

/** 修改日志：{ section, date, field, from, to, user, time } */
export const changeLogs = ref(loadLog())
function persistLog() { localStorage.setItem(LKEY, JSON.stringify(changeLogs.value)) }

export function logChange({ section, date, field, from, to, user }) {
  changeLogs.value.unshift({ section, date, field, from, to, user, time: now() })
  persistLog()
}

/** 某断面某月的修改日志（按时间倒序） */
export function logsOf(section, month) {
  return changeLogs.value.filter((l) => l.section === section && l.date.startsWith(month))
}
