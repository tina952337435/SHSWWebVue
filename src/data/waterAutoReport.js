/**
 * 水质自动监测月报（demo 数据）
 * 统计范围：全市水质自动监测站（WQ_STATIONS 中 type = 在线监测站）。
 * 数值全部由站码 + 参数 + 年月确定性生成，同一月份反复生成结果一致。
 *
 * 说明：本期月报的章节结构参照《上海市水质自动监测月报》整理，
 *      正式版按客户提供的 PDF 模板调整章节与表样。
 */
import {
  WQ_STATIONS, WQ_PARAMS, WQ_CLASSES, WQ_CLASS_MAP,
  valueOf, classify, keyFactors
} from './waterQuality'

export const AUTO_STATIONS = WQ_STATIONS.filter((s) => s.type === '在线监测站')

const r1 = (v) => Math.round(v * 10) / 10
const pad = (n) => String(n).padStart(2, '0')

function frac(x) { return x - Math.floor(x) }
function hsh(a, b = 0, c = 0) { return frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453) }
function strHash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h)
}

function prevMonth(y, m) { return m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 } }

/** 某月自动站评价结果 */
function evalRows(year, month) {
  return AUTO_STATIONS.map((st) => {
    const per = WQ_PARAMS.map((p) => {
      const v = valueOf(st, p.k, year, month)
      return { k: p.k, n: p.n, unit: p.unit, value: v, cls: classify(p.k, v, st.body) }
    })
    return { st, per, overall: Math.max(...per.map((x) => x.cls)) }
  })
}

/** 某月的汇总指标（列表页用，避免整份月报生成） */
export function statsOf(year, month) {
  const rows = evalRows(year, month)
  const total = rows.length
  const good = rows.filter((r) => r.overall <= 3).length
  return {
    total,
    good,
    exceed: total - good,
    goodRate: total ? r1((good / total) * 100) : 0
  }
}

/** 优良（Ⅲ类及以上）率 */
export function goodRateOf(year, month) {
  return statsOf(year, month).goodRate
}

/** 生成一期水质自动监测月报 */
export function genWaterAutoReport(year, month) {
  const rows = evalRows(year, month)
  const total = rows.length
  const good = rows.filter((r) => r.overall <= 3).length
  const goodRate = total ? r1((good / total) * 100) : 0

  const pm = prevMonth(year, month)
  const prevRate = goodRateOf(pm.y, pm.m)
  const momDiff = r1(goodRate - prevRate)

  // 各站点数据获取率（96%~100%，确定性）
  const dataRate = r1(
    rows.reduce((a, r) => a + (96 + hsh(strHash(r.st.code), year * 12 + month, 5) * 4), 0) / Math.max(1, total)
  )

  // 类别分布
  const dist = WQ_CLASSES.map((c) => {
    const count = rows.filter((r) => r.overall === c.k).length
    return { k: c.k, n: c.n, color: c.color, count, pct: total ? r1((count / total) * 100) : 0 }
  })
  const mainClass = [...dist].sort((a, b) => b.count - a.count)[0]

  // 主要污染指标（把站点拉到劣于Ⅲ类的项目）
  const factors = keyFactors(AUTO_STATIONS, WQ_PARAMS.map((p) => p.k), year, month)
    .map((f) => ({ ...f, pct: total ? r1((f.count / total) * 100) : 0 }))

  // 分行政区
  const dists = [...new Set(AUTO_STATIONS.map((s) => s.dist))]
  const districtRows = dists.map((d) => {
    const list = rows.filter((r) => r.st.dist === d)
    const g = list.filter((r) => r.overall <= 3).length
    const main = WQ_CLASSES.map((c) => ({ c, n: list.filter((r) => r.overall === c.k).length }))
      .sort((a, b) => b.n - a.n)[0]
    return {
      dist: d,
      count: list.length,
      good: g,
      rate: list.length ? r1((g / list.length) * 100) : 0,
      mainCls: main && main.n ? main.c.n : '—'
    }
  }).sort((a, b) => b.rate - a.rate)

  // 超Ⅲ类站点（按类别从差到好）
  const exceed = rows.filter((r) => r.overall >= 4)
    .sort((a, b) => b.overall - a.overall)
  const exceedFactors = exceed.map((r) => {
    const worst = r.per.filter((p) => p.cls === r.overall).map((p) => p.n)
    return { nm: r.st.nm, riv: r.st.riv, cls: r.overall, items: worst }
  })

  return {
    year,
    month,
    period: `${year}-${pad(month)}`,
    issue: `第 ${month} 期`,
    name: `${year} 年 ${month} 月上海市水质自动监测月报`,
    total,
    dataRate,
    good,
    goodRate,
    prevRate,
    momDiff,
    dist,
    mainClass,
    factors,
    districtRows,
    exceedFactors,
    stationRows: rows.slice().sort((a, b) => b.overall - a.overall || a.st.code.localeCompare(b.st.code)),
    created: `${year}-${pad(month)}-05`
  }
}

export const AUTO_REPORT_YEARS = [2024, 2025, 2026]
export const AUTO_REPORT_MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
export { WQ_CLASS_MAP }
