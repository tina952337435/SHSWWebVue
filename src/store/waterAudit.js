/**
 * 水质监管 · 数据上报与审查（demo 状态，存 localStorage）
 * reports：人工监测上报记录；rules：可配置校验规则；tasks：汇交任务流程。
 */
import { ref } from 'vue'
import { WQ_STATIONS, WQ_PARAMS, valueOf, dailyValue } from '@/data/waterQuality'

const KEY = 'shsw-water-audit-v1'

function frac(x) { return x - Math.floor(x) }
function hsh(a, b = 0, c = 0) { return frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453) }
function strHash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h)
}

export const MONITOR_UNITS = [
  '市水文总站', '浦东新区水文站', '青浦区水文站', '松江区水文站',
  '宝山区水文站', '闵行区水文站', '奉贤区水文站', '金山区水文站',
  '嘉定区水文站', '崇明区水文站'
]

export function unitOf(st) {
  return (st.riv === '黄浦江' || st.riv === '苏州河') ? '市水文总站' : st.dist + '水文站'
}

/* ============ 数据审查：管理单位树 ============ */
const RIVER_TEAM = {
  苏州河: '苏州河监测中队',
  吴淞江: '苏州河监测中队',
  蕴藻浜: '苏州河监测中队',
  蕰藻浜: '苏州河监测中队'
}
const DIST_UNIT = {
  青浦区: '青浦区水文勘测队',
  浦东新区: '浦东新区水文水资源管理署'
}

/** 站 → { group 归口, unit 单位 } */
export function unitTreeOf(st) {
  if (RIVER_TEAM[st.riv]) return { group: '市水文总站', unit: RIVER_TEAM[st.riv] }
  if (st.riv === '黄浦江') {
    return { group: '市水文总站', unit: st.lon < 121.4 ? '松浦监测中队' : '吴淞监测中队' }
  }
  return { group: '区水文机构', unit: DIST_UNIT[st.dist] || `${st.dist}水文站` }
}

/* ============ 数据审查：逐条记录（站 × 时刻 × 多指标） ============ */
/** 审核页展示的指标列（含电导率、浑浊度等在线指标） */
export const AUDIT_PARAMS = [
  { k: 'ph', n: 'pH值', unit: '' },
  { k: 'cond', n: '电导率', unit: 'μS/cm' },
  { k: 'turb', n: '浑浊度', unit: 'NTU' },
  { k: 'do', n: '溶解氧', unit: 'mg/L' },
  { k: 'codmn', n: '高锰酸盐指数', unit: 'mg/L' },
  { k: 'nh3', n: '氨氮', unit: 'mg/L' },
  { k: 'tp', n: '总磷', unit: 'mg/L' },
  { k: 'tn', n: '总氮', unit: 'mg/L' }
]
/** 演示：最近 5 天的 08:00 记录 */
function buildRecords() {
  const days = []
  for (let i = 0; i < 5; i++) {
    const dt = new Date(2026, 9, 26 + i) // 10-26 ~ 10-30
    days.push({
      y: dt.getFullYear(),
      m: dt.getMonth() + 1,
      d: dt.getDate(),
      label: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    })
  }

  const out = []
  WQ_STATIONS.forEach((st) => {
    const t = unitTreeOf(st)
    days.forEach((d, di) => {
      const values = {}
      const audit = {}
      AUDIT_PARAMS.forEach((p) => {
        if (p.k === 'cond') values.cond = Math.round(300 + hsh(strHash(st.code), di, 71) * 320)
        else if (p.k === 'turb') values.turb = Math.round(30 + hsh(strHash(st.code), di, 73) * 120)
        else values[p.k] = dailyValue(st, p.k, d.y, d.m, d.d)
        // 越早的记录审核得越多，最新一天大多待审
        const u = hsh(strHash(st.code) + p.k.length, di * 7 + 3, 5)
        audit[p.k] = (di < 3 ? u < 0.9 : u < 0.25) ? 'audited' : 'pending'
      })
      out.push({
        id: `${st.code}-${d.label}`,
        code: st.code,
        nm: st.nm,
        type: st.type,
        dist: st.dist,
        riv: st.riv,
        group: t.group,
        unit: t.unit,
        date: d.label,
        time: `${d.label} 08:00`,
        values,
        audit,
        log: []
      })
    })
  })
  return out
}

export const records = ref(buildRecords())

/* ============ 审核日志（数据审核 → 审核日志） ============ */
const AUDIT_LOG_KEY = 'shsw-water-audit-log-v1'

/** 预置日志：从审核记录里确定性挑出一批「修改/忽略」事件 */
function buildAuditLogs() {
  const out = []
  const ops = ['金山区用户', '奉贤区用户', '松江区用户', '青浦区用户', '浦东新区用户', '管理员']
  const remarks = ['已忽略', '', '']
  records.value.forEach((r, i) => {
    const h = hsh(strHash(r.code), i, 17)
    if (h > 0.12) return
    const p = AUDIT_PARAMS[Math.floor(hsh(strHash(r.code), i, 19) * AUDIT_PARAMS.length)]
    const v = r.values[p.k]
    const ignored = hsh(strHash(r.code), i, 23) < 0.6
    const after = ignored ? '' : Number((v * (0.6 + hsh(strHash(r.code), i, 29) * 0.8)).toFixed(2))
    const mo = 12 - Math.floor(hsh(strHash(r.code), i, 31) * 2)
    const d = 1 + Math.floor(hsh(strHash(r.code), i, 37) * 28)
    const p2 = (n) => String(n).padStart(2, '0')
    out.push({
      id: `L${i}-${r.code}`,
      code: r.code,
      nm: r.nm,
      time: `${r.time}:00`,
      item: p.n,
      before: ignored ? '' : String(v),
      after: ignored ? '' : String(after),
      by: ops[Math.floor(hsh(strHash(r.code), i, 41) * ops.length)],
      at: `2025-${p2(mo)}-${p2(d)} ${p2(Math.floor(hsh(strHash(r.code), i, 43) * 24))}:${p2(Math.floor(hsh(strHash(r.code), i, 47) * 60))}:${p2(Math.floor(hsh(strHash(r.code), i, 53) * 60))}`,
      remark: remarks[Math.floor(hsh(strHash(r.code), i, 59) * remarks.length)]
    })
  })
  return out.slice(0, 24)
}

export const auditLogs = ref((() => {
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr) && arr.length) return arr
    }
  } catch (e) { /* ignore */ }
  return buildAuditLogs()
})())

/** 追加一条审核日志 */
export function addAuditLog(entry) {
  const d = new Date()
  const p2 = (n) => String(n).padStart(2, '0')
  const at = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`
  auditLogs.value = [{ id: 'L' + Date.now(), by: '管理员', at, remark: '', before: '', after: '', ...entry }, ...auditLogs.value]
  try { localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(auditLogs.value.slice(0, 500))) } catch (e) { /* ignore */ }
}

/** 记录状态：有任一项退回 = 已退回；全部已审 = 已审核；否则未审核 */
export function statusOf(rec) {
  const list = AUDIT_PARAMS.map((p) => rec.audit[p.k])
  if (list.includes('rejected')) return '已退回'
  if (list.every((v) => v === 'audited')) return '已审核'
  return '未审核'
}

/* ============ 上报记录 ============ */
function buildReports() {
  const month = '2026-10'
  return WQ_STATIONS.slice(0, 32).map((st, i) => {
    const vals = {}
    WQ_PARAMS.forEach((p) => { vals[p.k] = valueOf(st, p.k, 2026, 10) })
    const u = hsh(strHash(st.code), 1, 2)
    const status = u < 0.16 ? '待上报' : u < 0.38 ? '已上报' : u < 0.5 ? '已退回' : '已审核'
    return {
      id: 'R' + String(i + 1).padStart(4, '0'),
      code: st.code, nm: st.nm, dist: st.dist, riv: st.riv,
      unit: unitOf(st), month,
      values: vals,
      status,
      modified: status === '已退回',
      log: []
    }
  })
}

/* ============ 校验规则 ============ */
export const DEFAULT_RULES = [
  { id: 'r1', name: 'pH 范围', field: 'ph', op: 'range', lo: 6, hi: 9, enabled: true, desc: 'pH 应在 6~9 之间' },
  { id: 'r2', name: '溶解氧下限', field: 'do', op: 'min', lo: 2, enabled: true, desc: '溶解氧不应低于 2 mg/L' },
  { id: 'r3', name: '氨氮上限', field: 'nh3', op: 'max', hi: 2.0, enabled: true, desc: '氨氮不应高于 2.0 mg/L' },
  { id: 'r4', name: '高锰酸盐指数上限', field: 'codmn', op: 'max', hi: 15, enabled: true, desc: '高锰酸盐指数不应高于 15 mg/L' },
  { id: 'r5', name: '总磷上限', field: 'tp', op: 'max', hi: 0.4, enabled: true, desc: '总磷不应高于 0.4 mg/L' },
  { id: 'r6', name: '总氮上限', field: 'tn', op: 'max', hi: 2.0, enabled: true, desc: '总氮不应高于 2.0 mg/L' }
]

/* ============ 汇交任务 ============ */
function buildTasks() {
  return [
    { id: 'T1', type: '人工监测', month: '2026-10', status: '进行中', done: 26, total: 32, log: ['2026-11-02 09:00 发起汇交任务', '2026-11-02 09:00 已向 10 个监测单位推送上报提醒'] },
    { id: 'T2', type: '在线监测', month: '2026-10', status: '进行中', done: 41, total: 44, log: ['2026-11-02 09:00 发起在线数据汇交', '2026-11-02 09:30 在线监测数据自动入库'] }
  ]
}

function clone(v) { return JSON.parse(JSON.stringify(v)) }

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const v = JSON.parse(raw)
      if (v && (Array.isArray(v) || typeof v === 'object')) return v
    }
  } catch (e) { /* 忽略损坏 */ }
  return fallback()
}

export const reports = ref(load(KEY + ':reports', buildReports))
export const rules = ref(load(KEY + ':rules', () => clone(DEFAULT_RULES)))
export const tasks = ref(load(KEY + ':tasks', buildTasks))

export function persist() {
  localStorage.setItem(KEY + ':reports', JSON.stringify(reports.value))
  localStorage.setItem(KEY + ':rules', JSON.stringify(rules.value))
  localStorage.setItem(KEY + ':tasks', JSON.stringify(tasks.value))
}

export function updateReport(id, patch) {
  const r = reports.value.find((x) => x.id === id)
  if (!r) return
  Object.assign(r, patch)
  persist()
}

export function updateRule(id, patch) {
  const r = rules.value.find((x) => x.id === id)
  if (!r) return
  Object.assign(r, patch)
  persist()
}

export function resetRules() {
  rules.value = clone(DEFAULT_RULES)
  persist()
}

export function updateTask(id, patch) {
  const t = tasks.value.find((x) => x.id === id)
  if (!t) return
  Object.assign(t, patch)
  persist()
}

/** 自动审查：按启用规则对上报数据校验，返回问题列表 */
export function autoAudit(rep) {
  const issues = []
  rules.value.filter((r) => r.enabled).forEach((r) => {
    const v = rep.values[r.field]
    if (v == null) return
    const p = WQ_PARAMS.find((x) => x.k === r.field)
    if (r.op === 'range' && (v < r.lo || v > r.hi)) issues.push({ rule: r, v, msg: `${p.n} ${v} 超出 ${r.lo}~${r.hi}`, level: 'error' })
    if (r.op === 'min' && v < r.lo) issues.push({ rule: r, v, msg: `${p.n} ${v} 低于下限 ${r.lo}`, level: 'warn' })
    if (r.op === 'max' && v > r.hi) issues.push({ rule: r, v, msg: `${p.n} ${v} 高于上限 ${r.hi}`, level: 'warn' })
  })
  return issues
}
