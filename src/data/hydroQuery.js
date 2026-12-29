/**
 * 水文数据查询 · 演示数据
 *
 * 基于站网台账 STATIONS（718 个测站）确定性生成 5 分钟原始序列：
 * 同一站、同一时刻的值刷新页面不变，支持任意时间范围与聚合粒度。
 * 要素含主备两路（水位/水位(一方)、时段雨量/时段雨量(一方)、累计雨量/累计雨量(一方)），
 * 为后续「数据质量分析 · 主备对比」预留口径。
 */
import { STATIONS, hashStr } from './stationNetwork'

export { STATIONS }

export const STEP = 5 * 60 * 1000
export const MAX_SPAN_DAYS = 92

/* ---------------- 监测中队分组 ---------------- */
export const TEAMS = ['松浦监测中队', '吴淞监测中队', '苏州河监测中队', '青浦监测中队', '崇明监测中队']

const TEAM_BY_DIST = {
  青浦区: '青浦监测中队',
  崇明区: '崇明监测中队',
  宝山区: '吴淞监测中队',
  浦东新区: '吴淞监测中队',
  杨浦区: '吴淞监测中队',
  虹口区: '吴淞监测中队',
  松江区: '松浦监测中队',
  金山区: '松浦监测中队',
  奉贤区: '松浦监测中队',
  闵行区: '松浦监测中队',
  黄浦区: '苏州河监测中队',
  徐汇区: '苏州河监测中队',
  长宁区: '苏州河监测中队',
  静安区: '苏州河监测中队',
  普陀区: '苏州河监测中队',
  嘉定区: '苏州河监测中队'
}

export function teamOf(st) {
  return TEAM_BY_DIST[st.dist] || TEAMS[hashStr(st.code) % TEAMS.length]
}

/** 区水文机构（老系统「系统配置 → 区水文机构」） */
export const DISTRICT_INSTITUTIONS = [
  { dist: '浦东新区', name: '浦东新区水文水资源管理事务中心' },
  { dist: '闵行区', name: '闵行区水文站' },
  { dist: '宝山区', name: '宝山区水文站' },
  { dist: '嘉定区', name: '嘉定区水文站' },
  { dist: '金山区', name: '金山区水文站' },
  { dist: '松江区', name: '松江区水文站' },
  { dist: '青浦区', name: '青浦区水文勘测队' },
  { dist: '奉贤区', name: '奉贤区水文站' },
  { dist: '崇明区', name: '崇明区水文站' }
]
const INST_BY_DIST = Object.fromEntries(DISTRICT_INSTITUTIONS.map((d) => [d.dist, d.name]))

/** 专用站（区管站）归区水文机构，其余归市水文总站各监测中队 */
export function isDistrictStation(st) {
  return st.cls !== '基本站' && !!INST_BY_DIST[st.dist]
}

const sortSt = (a, b) => a.nm.localeCompare(b.nm, 'zh')

/** 测站树：系统配置 → 上海市水文总站（监测中队）/ 区水文机构（区站）→ 测站 */
export const ORG_TREE = [
  {
    org: '上海市水文总站',
    groups: TEAMS.map((team) => ({
      name: team,
      stations: STATIONS.filter((st) => !isDistrictStation(st) && teamOf(st) === team).sort(sortSt)
    })).filter((g) => g.stations.length)
  },
  {
    org: '区水文机构',
    groups: DISTRICT_INSTITUTIONS.map((d) => ({
      name: d.name,
      stations: STATIONS.filter((st) => isDistrictStation(st) && st.dist === d.dist).sort(sortSt)
    })).filter((g) => g.stations.length)
  }
]

export const STATION_MAP = new Map(STATIONS.map((st) => [st.code, st]))

/** 常用站点（按站名取，取不到则忽略） */
const FAV_NAMES = ['八百亩', '松浦大桥', '黄渡', '金泽', '枫泾']
export const FAVORITE_CODES = FAV_NAMES.map((n) => STATIONS.find((s) => s.nm === n)?.code).filter(Boolean)

export const DEFAULT_STATION = STATIONS.find((s) => s.nm === '八百亩') || STATIONS[0]

/* ---------------- 要素定义 ---------------- */
export const ELEMENTS = {
  level: { name: '水位', unit: 'm', digits: 2 },
  level2: { name: '水位(一方)', unit: 'm', digits: 2 },
  rain: { name: '时段雨量', unit: 'mm', digits: 1 },
  rain2: { name: '时段雨量(一方)', unit: 'mm', digits: 1 },
  rainSum: { name: '累计雨量', unit: 'mm', digits: 1 },
  rainSum2: { name: '累计雨量(一方)', unit: 'mm', digits: 1 },
  flow: { name: '流量', unit: 'm³/s', digits: 2 },
  velX: { name: 'X方向流速', unit: 'm/s', digits: 3 },
  velY: { name: 'Y方向流速', unit: 'm/s', digits: 3 },
  velRep: { name: '代表流速', unit: 'm/s', digits: 3 },
  velSec: { name: '断面流速', unit: 'm/s', digits: 3 },
  area: { name: '断面面积', unit: 'm²', digits: 1 },
  voltage: { name: 'RTU电压', unit: 'V', digits: 2 }
}

/** 页签：一屏只看一类要素 */
export const TABS = [
  { k: 'level', n: '水位', hint: '水位过程、警戒/保证水位与主备对比' },
  { k: 'rain', n: '雨量', hint: '时段雨量、累计雨量与主备对比' },
  { k: 'flow', n: '流量/流速', hint: '流量过程；流速、断面面积按需展开' },
  { k: 'device', n: '设备状态', hint: 'RTU 电压等设备运行数据' }
]

export const GRAN_OPTIONS = [
  { k: '5min', n: '5分钟' },
  { k: 'hour', n: '小时' },
  { k: 'day', n: '日' },
  { k: 'ten', n: '旬' },
  { k: 'month', n: '月' }
]

/* ---------------- 时间工具 ---------------- */
export const pad2 = (n) => String(n).padStart(2, '0')

export function fmtTime(ms) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function fmtClock(ms) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function dayNum(ms) {
  const d = new Date(ms)
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

function startOfDay(ms) {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

function localDateMs(y, m, d, h = 0, mi = 0) {
  return new Date(y, m, d, h, mi).getTime()
}

/* ---------------- 测站元信息（警戒/保证水位） ---------------- */
const metaCache = new Map()
export function stationMeta(st) {
  if (metaCache.has(st.code)) return metaCache.get(st.code)
  const s = r01(st.code, 'base', 0)
  const tide = /长江|随塘河|吴淞/.test(st.riv || '')
  const base = 2.15 + s * 0.9
  const amp = tide ? 0.48 : 0.2
  const wrz = st.wrz != null ? st.wrz : Math.round((base + amp * 0.55 + 0.32) * 100) / 100
  const grz = st.grz != null ? st.grz : Math.round((wrz + 0.4) * 100) / 100
  const meta = { base, amp, tide, wrz, grz }
  metaCache.set(st.code, meta)
  return meta
}

/* ---------------- 确定性随机与信号 ---------------- */
function r01(code, tag, k) {
  return (hashStr(code + '|' + tag + '|' + k) % 100000) / 100000
}

function rainAt(code, t) {
  const day = dayNum(t)
  const dseed = hashStr(code + '|rday|' + day)
  if (dseed % 100 >= 42) return 0
  const d = new Date(t)
  const startH = 1 + ((dseed >>> 8) % 18)
  const durH = 1 + ((dseed >>> 16) % 5)
  const peak = 0.15 + (((dseed >>> 24) % 100) / 100) * 0.75
  const hour = d.getHours() + d.getMinutes() / 60
  if (hour < startH || hour > startH + durH) return 0
  const prog = (hour - startH) / durH
  const n = r01(code, 'rn', Math.floor(t / STEP))
  const v = Math.sin(Math.PI * prog) * peak * (0.35 + 0.9 * n)
  return Math.round(v * 10) / 10
}

function rain2At(code, t, v) {
  if (v <= 0) return 0
  const n = r01(code, 'rn2', Math.floor(t / STEP))
  const k = 1 + (n - 0.5) * 0.16 + (n > 0.72 ? 0.03 : 0)
  return Math.round(v * k * 10) / 10
}

function sampleAt(st, meta, t) {
  const code = st.code
  const h = t / 3600000
  const bucket = Math.floor(t / STEP)
  const noise = r01(code, 'n', bucket) - 0.5
  const phase = r01(code, 'phase', 0) * Math.PI * 2

  const lv =
    meta.base +
    meta.amp * Math.sin((2 * Math.PI * h) / 12.42 + phase) +
    0.08 * Math.sin((2 * Math.PI * h) / 24 + phase * 1.7) +
    noise * 0.035

  let lv2 =
    lv +
    0.01 * Math.sin((2 * Math.PI * h) / 8 + phase * 0.6) +
    (r01(code, 'n2', bucket) - 0.5) * 0.024
  // 偶尔出现主备偏差（演示用）
  if (hashStr(code + '|dev|' + dayNum(t)) % 6 === 0) lv2 += 0.032

  const r = rainAt(code, t)
  const r2 = rain2At(code, t, r)

  const qbase = 35 + r01(code, 'qbase', 0) * 340
  const flow = Math.max(
    0.5,
    qbase * (1 + 0.45 * Math.sin((2 * Math.PI * h) / 18 + phase * 1.3)) +
      (lv - meta.base) * (meta.tide ? 220 : 90) +
      noise * 6
  )
  const area = 35 + r01(code, 'area', 0) * 110 + 6 * Math.sin((2 * Math.PI * h) / 12 + phase)
  const velRep = flow / area
  const velX = velRep * (0.86 + 0.28 * r01(code, 'vx', bucket))
  const velY = 0.02 + 0.12 * (0.5 + 0.5 * Math.sin((2 * Math.PI * h) / 10 + phase * 2))
  const velSec = velRep * (0.95 + 0.12 * r01(code, 'vs', bucket))
  const voltage = 12.4 + 0.35 * Math.sin((2 * Math.PI * h) / 24 + phase) + noise * 0.3

  return {
    level: lv,
    level2: lv2,
    rain: r,
    rain2: r2,
    flow,
    velX,
    velY,
    velRep,
    velSec,
    area,
    voltage
  }
}

const VALUE_KEYS = ['level', 'level2', 'rain', 'rain2', 'flow', 'velX', 'velY', 'velRep', 'velSec', 'area', 'voltage']

/**
 * 生成原始 5 分钟序列（从起始日 0 点开始累计，保证累计雨量在任意时间窗口都准确）
 * @returns {{ times:number[], values:Object<string, number[]> }}
 */
export function buildRaw(st, startMs, endMs) {
  const meta = stationMeta(st)
  const rawStart = startOfDay(startMs)
  const alignedStart = Math.floor(startMs / STEP) * STEP
  const alignedEnd = Math.floor(endMs / STEP) * STEP
  const times = []
  const values = { rainSum: [], rainSum2: [] }
  for (const k of VALUE_KEYS) values[k] = []

  let cum = 0
  let cum2 = 0
  let lastDay = null
  for (let t = rawStart; t <= alignedEnd; t += STEP) {
    const dn = dayNum(t)
    if (dn !== lastDay) {
      cum = 0
      cum2 = 0
      lastDay = dn
    }
    const s = sampleAt(st, meta, t)
    cum += s.rain
    cum2 += s.rain2
    if (t < alignedStart) continue
    times.push(t)
    for (const k of VALUE_KEYS) values[k].push(s[k])
    values.rainSum.push(Math.round(cum * 10) / 10)
    values.rainSum2.push(Math.round(cum2 * 10) / 10)
  }
  return { times, values }
}

/* ---------------- 聚合 ---------------- */
export function autoGran(startMs, endMs) {
  const hours = (endMs - startMs) / 3600000
  if (hours <= 36) return '5min'
  if (hours <= 24 * 10) return 'hour'
  return 'day'
}

function bucketStart(t, gran) {
  const d = new Date(t)
  if (gran === '5min') return Math.floor(t / STEP) * STEP
  if (gran === 'hour') return localDateMs(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours())
  if (gran === 'day') return localDateMs(d.getFullYear(), d.getMonth(), d.getDate())
  if (gran === 'ten') {
    const day = d.getDate()
    const startDay = day <= 10 ? 1 : day <= 20 ? 11 : 21
    return localDateMs(d.getFullYear(), d.getMonth(), startDay)
  }
  if (gran === 'month') return localDateMs(d.getFullYear(), d.getMonth(), 1)
  return t
}

export function fmtBucket(ms, gran) {
  const d = new Date(ms)
  const mm = pad2(d.getMonth() + 1)
  const dd = pad2(d.getDate())
  if (gran === '5min' || gran === 'hour') return `${mm}-${dd} ${pad2(d.getHours())}:00`
  if (gran === 'month') return `${d.getFullYear()}-${mm}`
  return `${mm}-${dd}`
}

const RAIN_SUM_KEYS = new Set(['rain', 'rain2'])
const RAIN_CUM_KEYS = new Set(['rainSum', 'rainSum2'])

function aggregate(raw, gran, elems) {
  const times = []
  const values = {}
  for (const k of elems) values[k] = []
  if (gran === '5min') {
    return { times: raw.times.slice(), values: Object.fromEntries(elems.map((k) => [k, raw.values[k].slice()])) }
  }
  const buckets = []
  const index = new Map()
  for (let i = 0; i < raw.times.length; i++) {
    const b = bucketStart(raw.times[i], gran)
    if (!index.has(b)) {
      index.set(b, buckets.length)
      buckets.push({ t: b, sum: Object.fromEntries(elems.map((k) => [k, 0])), last: {}, n: 0 })
    }
    const g = buckets[index.get(b)]
    g.n++
    for (const k of elems) {
      const v = raw.values[k][i]
      if (RAIN_CUM_KEYS.has(k)) g.last[k] = v
      else if (RAIN_SUM_KEYS.has(k)) g.sum[k] += v
      else g.sum[k] += v
    }
  }
  for (const g of buckets) {
    times.push(g.t)
    for (const k of elems) {
      let v
      if (RAIN_CUM_KEYS.has(k)) v = g.last[k] ?? 0
      else if (RAIN_SUM_KEYS.has(k)) v = g.sum[k]
      else v = g.sum[k] / g.n
      values[k].push(v)
    }
  }
  return { times, values }
}

/**
 * 查询：返回聚合后的序列 + 原始序列（供统计卡使用）
 */
export function queryData({ st, startMs, endMs, gran, elems }) {
  const raw = buildRaw(st, startMs, endMs)
  const g = gran === 'auto' ? autoGran(startMs, endMs) : gran
  const agg = aggregate(raw, g, elems)
  return { gran: g, times: agg.times, values: agg.values, raw, labels: agg.times.map((t) => fmtBucket(t, g)) }
}

/** 单站某时刻快照：末值 + 近24h累计雨量（一张图等实时概览用，不生成完整序列） */
export function stationSnapshot(st, endMs, { rain = true } = {}) {
  const meta = stationMeta(st)
  const end = Math.floor(endMs / STEP) * STEP
  const s = sampleAt(st, meta, end)
  let rain24h = null
  if (rain) {
    let sum = 0
    const start = end - 24 * 3600 * 1000
    for (let t = start; t <= end; t += STEP) sum += rainAt(st.code, t)
    rain24h = Math.round(sum * 10) / 10
  }
  return { level: s.level, rain24h, flow: s.flow, velRep: s.velRep, voltage: s.voltage }
}

/* ---------------- 数值格式 ---------------- */
export function fmtVal(v, key) {
  if (v == null || Number.isNaN(v)) return '—'
  const d = ELEMENTS[key]?.digits ?? 2
  return Number(v).toFixed(d)
}
