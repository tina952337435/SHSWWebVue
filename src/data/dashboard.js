/**
 * 自定义图表画布（DataEase 式拖拽）的「数据口径」层
 * 全部复用水质数据（WQ_STATIONS / valueOf / classify），
 * 根据「口径 metric + 维度 dim + 指标 param + 时间」产出图表需要的数据。
 */
import {
  WQ_STATIONS, WQ_PARAMS, WQ_CLASSES, WQ_CLASS_MAP, DISTRICTS,
  valueOf, classify, dailyValue, listDays
} from './waterQuality'

/** 口径选项 */
export const DASH_METRICS = [
  { k: 'count', n: '站点数分布' },
  { k: 'rate', n: '优良率分布' },
  { k: 'trend', n: '指标月均趋势' },
  { k: 'cls', n: '水质类别占比' },
  { k: 'pollutant', n: '主要污染指标' },
  { k: 'detail', n: '站点明细' }
]

/** 维度选项（站点数/优良率分布用） */
export const DASH_DIMS = [
  { k: 'dist', n: '行政区' },
  { k: 'body', n: '水体属性' },
  { k: 'riv', n: '河道' }
]

/** 指标选项：综合评价 + 6 单因子 */
export const DASH_PARAMS = [
  { k: 'all', n: '综合评价' },
  ...WQ_PARAMS.map((p) => ({ k: p.k, n: p.n }))
]

/** 配色方案 */
export const DASH_PALETTES = [
  { k: 'blue', n: '蓝色系', colors: ['#2E9BE8', '#3ED06B', '#F4D03F', '#FB7D45', '#E8402F', '#8AE6D2', '#5B8DEF', '#3B6F9E'] },
  { k: 'ocean', n: '海洋系', colors: ['#017de4', '#16b8b0', '#26a869', '#7b8cff', '#2b4c8c', '#0f9d95', '#4a7fd4', '#1f6fb5'] },
  { k: 'warm', n: '暖色系', colors: ['#e8873a', '#d94a3d', '#f0a63c', '#c9a227', '#b5487a', '#8a5a2e', '#e06a4a', '#d9786a'] },
  { k: 'purple', n: '紫色系', colors: ['#7b8cff', '#a86bff', '#5a6bd8', '#b048c9', '#8f5ad8', '#6b4ca8', '#9c6bd6', '#7a5fd0'] }
]

const pad = (n) => String(n).padStart(2, '0')
const r1 = (v) => Math.round(v * 10) / 10
const r2 = (v) => Math.round(v * 100) / 100

/** 某站某月综合评价类别（6 项取最差） */
function clsOfMonth(st, m) {
  return Math.max(...WQ_PARAMS.map((p) => classify(p.k, valueOf(st, p.k, 2026, m), st.body)))
}

/** 维度取值 */
function dimVal(s, dim) {
  return dim === 'dist' ? s.dist : dim === 'body' ? s.body : s.riv
}

/** 一组维度的取值顺序（按站点出现频次降序，取前 N 个） */
function dimOrder(dim, limit = 12) {
  const m = new Map()
  WQ_STATIONS.forEach((s) => {
    const k = dimVal(s, dim)
    m.set(k, (m.get(k) || 0) + 1)
  })
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k]) => k)
}

/**
 * 产出图表数据。返回：
 *  - labels / values / series：通用序列（柱/折线/饼/条形用）
 *  - 或 rows / columns：表格用
 */
export function dashData(metric, dim, param, ym = '2026-09') {
  const [yy, mm] = String(ym || '2026-09').split('-').map((n) => Number(n) || 0)
  const Y = yy || 2026
  const M = mm || 9

  if (metric === 'count') {
    const labels = dimOrder(dim)
    return {
      labels,
      values: labels.map((k) => WQ_STATIONS.filter((s) => dimVal(s, dim) === k).length)
    }
  }

  if (metric === 'rate') {
    const labels = dimOrder(dim)
    return {
      labels,
      values: labels.map((k) => {
        const list = WQ_STATIONS.filter((s) => dimVal(s, dim) === k)
        if (!list.length) return 0
        const good = list.filter((s) => clsOfMonth(s, M) <= 3).length
        return r1((good / list.length) * 100)
      })
    }
  }

  if (metric === 'trend') {
    const labels = Array.from({ length: 12 }, (_, i) => `${i + 1}月`)
    if (param === 'all') {
      // 优良率月趋势
      return {
        labels,
        values: labels.map((_, i) => {
          const m = i + 1
          const good = WQ_STATIONS.filter((s) => clsOfMonth(s, m) <= 3).length
          return r1((good / WQ_STATIONS.length) * 100)
        })
      }
    }
    return {
      labels,
      values: labels.map((_, i) => {
        const m = i + 1
        const vals = WQ_STATIONS.map((s) => valueOf(s, param, Y, m))
        return r2(vals.reduce((a, b) => a + b, 0) / vals.length)
      })
    }
  }

  if (metric === 'cls') {
    const dist = {}
    WQ_STATIONS.forEach((s) => {
      const c = param === 'all'
        ? clsOfMonth(s, M)
        : classify(param, valueOf(s, param, Y, M), s.body)
      dist[c] = (dist[c] || 0) + 1
    })
    return {
      labels: WQ_CLASSES.map((c) => c.n),
      values: WQ_CLASSES.map((c) => dist[c.k] || 0),
      colors: WQ_CLASSES.map((c) => c.color)
    }
  }

  if (metric === 'pollutant') {
    const cnt = {}
    WQ_PARAMS.forEach((p) => { cnt[p.k] = 0 })
    WQ_STATIONS.forEach((s) => {
      WQ_PARAMS.forEach((p) => {
        if (classify(p.k, valueOf(s, p.k, Y, M), s.body) > 3) cnt[p.k] += 1
      })
    })
    const arr = WQ_PARAMS.map((p) => ({ k: p.k, n: p.n, v: cnt[p.k] }))
      .sort((a, b) => b.v - a.v)
    return { labels: arr.map((x) => x.n), values: arr.map((x) => x.v) }
  }

  if (metric === 'detail') {
    const columns = ['站名', '行政区', '河道', '水体属性', '综合评价']
    const rows = WQ_STATIONS.map((s) => ({
      '站名': s.nm,
      '行政区': s.dist,
      '河道': s.riv,
      '水体属性': s.body,
      '综合评价': WQ_CLASS_MAP[clsOfMonth(s, M)].n
    }))
    return { columns, rows }
  }

  return { labels: [], values: [] }
}
