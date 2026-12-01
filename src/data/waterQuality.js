/**
 * 水质监管 demo 数据
 * 人工断面 + 在线监测站 + 评价标准（GB3838-2002 河道/湖泊）+ 确定性水质序列。
 * 所有数值由站码 + 参数 + 年月日哈希确定，同输入同结果，刷新不变。
 */
import { DIST } from './districts'

const pad = (n) => String(n).padStart(2, '0')
const r2 = (v) => Math.round(v * 100) / 100
const r3 = (v) => Math.round(v * 1000) / 1000
const r1 = (v) => Math.round(v * 10) / 10

function frac(x) { return x - Math.floor(x) }
function hsh(a, b = 0, c = 0) { return frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453) }
function strHash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h)
}

export const DISTRICTS = Object.keys(DIST)

/* ============ 参数 ============ */
export const WQ_PARAMS = [
  { k: 'ph', n: 'pH', unit: '' },
  { k: 'do', n: '溶解氧', unit: 'mg/L' },
  { k: 'codmn', n: '高锰酸盐指数', unit: 'mg/L' },
  { k: 'nh3', n: '氨氮', unit: 'mg/L' },
  { k: 'tp', n: '总磷', unit: 'mg/L' },
  { k: 'tn', n: '总氮', unit: 'mg/L' }
]
export const WQ_PARAM_MAP = Object.fromEntries(WQ_PARAMS.map((p) => [p.k, p]))

/**
 * 水质类别配色（客户 2026-11-25 指定，等同行业通用色标）：
 * Ⅰ 浅青 / Ⅱ 绿 / Ⅲ 蓝 / Ⅳ 黄 / Ⅴ 橙 / 劣Ⅴ 红；缺测用浅灰。
 * 这套橙红是「水质类别」语义色，不属于预警色，可放心用于图表与图例。
 */
export const WQ_CLASSES = [
  { k: 1, n: 'Ⅰ类', color: '#8AE6D2' },
  { k: 2, n: 'Ⅱ类', color: '#3ED06B' },
  { k: 3, n: 'Ⅲ类', color: '#2E9BE8' },
  { k: 4, n: 'Ⅳ类', color: '#F4D03F' },
  { k: 5, n: 'Ⅴ类', color: '#FB7D45' },
  { k: 6, n: '劣Ⅴ类', color: '#E8402F' }
]
/** 缺测（无数据）灰色 */
export const WQ_MISSING_COLOR = '#E4E7EB'
/** 类别徽标/数字的文字色：Ⅳ类黄底用深色，其余用白字 */
export const wqTextColor = (k) => (k === 4 ? '#6B5200' : k === 1 ? '#0F6E5C' : '#ffffff')

/** hex 颜色向白（p>0）或向黑（p<0）偏移 */
export function shade(hex, p) {
  const n = parseInt(hex.slice(1), 16)
  const t = p > 0 ? 255 : 0
  const k = Math.abs(p)
  const ch = (v) => Math.round(v + (t - v) * k)
  const r = ch((n >> 16) & 255)
  const g = ch((n >> 8) & 255)
  const b = ch(n & 255)
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

/** 类别色加深版，用于白底表格里的数值文字 */
export const wqClassInk = (k) => shade(WQ_CLASS_MAP[k].color, -0.42)
export const WQ_CLASS_MAP = Object.fromEntries(WQ_CLASSES.map((c) => [c.k, c]))

/* ============ 评价标准（GB3838-2002 Ⅲ类目标） ============ */
// dir: high = 越大越好（溶解氧），low = 越小越好。limits 为Ⅰ~Ⅴ类阈值。
export const GB3838_RIVER = {
  do: { dir: 'high', limits: [7.5, 6, 5, 3, 2] },
  codmn: { dir: 'low', limits: [2, 4, 6, 10, 15] },
  nh3: { dir: 'low', limits: [0.15, 0.5, 1.0, 1.5, 2.0] },
  tp: { dir: 'low', limits: [0.02, 0.1, 0.2, 0.3, 0.4] },
  tn: { dir: 'low', limits: [0.2, 0.5, 1.0, 1.5, 2.0] }
}
// 湖泊/水库：总磷、总氮更严（Ⅲ类 总磷 0.05）
export const GB3838_LAKE = {
  ...GB3838_RIVER,
  tp: { dir: 'low', limits: [0.01, 0.025, 0.05, 0.1, 0.2] },
  tn: { dir: 'low', limits: [0.2, 0.5, 1.0, 1.5, 2.0] }
}

/**
 * 可选评价标准（三类）：
 * - gb3838：通用标准，按站点水体属性自动匹配（河道用河道表、湖泊/水库用湖泊表）
 * - lake：强制按湖泊标准评价
 * - river：强制按河道标准评价
 * 湖泊与河道的差异主要是总磷、总氮限值。
 */
export const WQ_STANDARDS = [
  { k: 'gb3838', n: 'GB3838-2002 地表水环境质量标准' },
  { k: 'lake', n: 'GB3838-2002（湖泊）' },
  { k: 'river', n: 'GB3838-2002（河道）' }
]

export function standardFor(body, k, std = 'gb3838') {
  const useLake = std === 'lake' || (std === 'gb3838' && (body === '湖泊' || body === '水库'))
  const table = useLake ? GB3838_LAKE : GB3838_RIVER
  return table[k] || null
}

/** 各水质类别对应的数值区间（ECharts visualMap 分段 / 图例） */
export function classPieces(k, body, std = 'gb3838') {
  const spec = standardFor(body, k, std)
  if (k === 'ph' || !spec) {
    return [
      { gte: 6, lte: 9, label: 'pH 6~9（达标）', color: '#017de4' },
      { lt: 6, label: 'pH < 6', color: '#909399' },
      { gt: 9, label: 'pH > 9', color: '#909399' }
    ]
  }
  const lim = spec.limits
  const out = []
  if (spec.dir === 'high') {
    out.push({ gte: lim[0], label: `${WQ_CLASSES[0].n}(≥${lim[0]})`, color: WQ_CLASSES[0].color })
    for (let i = 1; i < 5; i++) {
      out.push({ gte: lim[i], lt: lim[i - 1], label: `${WQ_CLASSES[i].n}(${lim[i]}~${lim[i - 1]})`, color: WQ_CLASSES[i].color })
    }
    out.push({ lt: lim[4], label: `${WQ_CLASSES[5].n}(<${lim[4]})`, color: WQ_CLASSES[5].color })
  } else {
    out.push({ lte: lim[0], label: `${WQ_CLASSES[0].n}(≤${lim[0]})`, color: WQ_CLASSES[0].color })
    for (let i = 1; i < 5; i++) {
      out.push({ gt: lim[i - 1], lte: lim[i], label: `${WQ_CLASSES[i].n}(${lim[i - 1]}~${lim[i]})`, color: WQ_CLASSES[i].color })
    }
    out.push({ gt: lim[4], label: `${WQ_CLASSES[5].n}(>${lim[4]})`, color: WQ_CLASSES[5].color })
  }
  return out
}

/** y 轴只贴数据范围（不强制从 0 起），按整齐步长取刻度 */
export function niceAxis(vals) {
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  const span = hi - lo || Math.abs(hi) * 0.08 || 0.1
  const pad = span * 0.5
  let a = lo - pad
  const b = hi + pad
  if (lo >= 0) a = Math.max(0, a)
  const raw = (b - a) / 4 || 0.01
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const n = raw / mag
  const k = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10
  const step = Math.max(k * mag, 1e-6)
  const r = (v) => Math.round(v * 1000) / 1000
  return {
    min: r(Math.floor(a / step) * step),
    max: r(Math.ceil(b / step) * step),
    interval: r(step)
  }
}

/**
 * GB3838-2002 基本项目限值表（标准查阅页用，完整 24 项）
 * op：比对方式；special：不分类别、整行说明；lakeLimits：湖泊/水库总磷、总氮的替代限值
 */
export const GB3838_ITEMS = [
  { n: '水温', unit: '℃', op: '', special: '人为造成的环境水温变化应限制在：周平均最大温升≤1，周平均最大温降≤2' },
  { n: 'pH值', unit: '（无量纲）', op: '', special: '6~9' },
  { n: '氨氮', unit: 'mg/L', op: '≤', limits: [0.15, 0.5, 1, 1.5, 2] },
  { n: '总氮', unit: 'mg/L', op: '≤', limits: [0.2, 0.5, 1, 1.5, 2] },
  { n: '总磷', unit: 'mg/L', op: '≤', limits: [0.02, 0.1, 0.2, 0.3, 0.4], lakeLimits: [0.01, 0.025, 0.05, 0.1, 0.2] },
  { n: '铅', unit: 'mg/L', op: '≤', limits: [0.01, 0.01, 0.05, 0.05, 0.1] },
  { n: '铜', unit: 'mg/L', op: '≤', limits: [0.01, 1, 1, 1, 1] },
  { n: '五日生化需氧量', unit: 'mg/L', op: '≤', limits: [3, 3, 4, 6, 10] },
  { n: '汞', unit: 'mg/L', op: '≤', limits: [0.00005, 0.00005, 0.0001, 0.001, 0.001] },
  { n: '氰化物', unit: 'mg/L', op: '≤', limits: [0.005, 0.05, 0.2, 0.2, 0.2] },
  { n: '化学需氧量', unit: 'mg/L', op: '≤', limits: [15, 15, 20, 30, 40] },
  { n: '粪大肠菌群', unit: '个/L', op: '≤', limits: [200, 2000, 10000, 20000, 40000] },
  { n: '挥发酚', unit: 'mg/L', op: '≤', limits: [0.002, 0.002, 0.005, 0.01, 0.1] },
  { n: '硫化物', unit: 'mg/L', op: '≤', limits: [0.05, 0.1, 0.2, 0.5, 1] },
  { n: '高锰酸盐指数', unit: 'mg/L', op: '≤', limits: [2, 4, 6, 10, 15] },
  { n: '硒', unit: 'mg/L', op: '≤', limits: [0.01, 0.01, 0.01, 0.02, 0.02] },
  { n: '铬（六价）', unit: 'mg/L', op: '≤', limits: [0.01, 0.05, 0.05, 0.05, 0.1] },
  { n: '溶解氧', unit: 'mg/L', op: '≥', limits: [7.5, 6, 5, 3, 2] },
  { n: '砷', unit: 'mg/L', op: '≤', limits: [0.05, 0.05, 0.05, 0.1, 0.1] },
  { n: '石油类', unit: 'mg/L', op: '≤', limits: [0.05, 0.05, 0.05, 0.5, 1] },
  { n: '阴离子表面活性剂', unit: 'mg/L', op: '≤', limits: [0.2, 0.2, 0.2, 0.3, 0.3] },
  { n: '锌', unit: 'mg/L', op: '≤', limits: [0.05, 1, 1, 2, 2] },
  { n: '氟化物', unit: 'mg/L', op: '≤', limits: [1, 1, 1, 1.5, 1.5] },
  { n: '镉', unit: 'mg/L', op: '≤', limits: [0.001, 0.005, 0.005, 0.005, 0.01] }
]

/** 单参数类别：1=Ⅰ … 5=Ⅴ，6=劣Ⅴ。std 可选评价标准，默认 GB3838-2002 */
export function classify(k, value, body = '河道', std = 'gb3838') {
  if (k === 'ph') return (value >= 6 && value <= 9) ? 1 : 6
  const spec = standardFor(body, k, std)
  if (!spec) return 1
  const lim = spec.limits
  if (spec.dir === 'high') {
    for (let i = 0; i < lim.length; i++) if (value >= lim[i]) return i + 1
    return 6
  }
  for (let i = 0; i < lim.length; i++) if (value <= lim[i]) return i + 1
  return 6
}

/* ============ 站点 ============ */
// [站名, 行政区, 水体属性, 河道/湖泊, lon, lat, 类型(0=人工断面,1=在线监测站)]
const SEEDS = [
  ['吴淞口', '宝山区', '河道', '黄浦江', 121.51, 31.41, 1],
  ['黄浦公园', '黄浦区', '河道', '黄浦江', 121.49, 31.24, 1],
  ['外滩', '黄浦区', '河道', '黄浦江', 121.495, 31.243, 0],
  ['高桥', '浦东新区', '河道', '黄浦江', 121.57, 31.36, 1],
  ['米市渡', '松江区', '河道', '黄浦江', 121.32, 30.99, 1],
  ['松浦大桥', '松江区', '河道', '黄浦江', 121.31, 30.992, 0],
  ['徐浦大桥', '徐汇区', '河道', '黄浦江', 121.45, 31.14, 0],
  ['北新泾', '长宁区', '河道', '苏州河', 121.36, 31.23, 1],
  ['武宁路桥', '普陀区', '河道', '苏州河', 121.42, 31.24, 0],
  ['外白渡桥', '虹口区', '河道', '苏州河', 121.49, 31.25, 0],
  ['梦清园', '静安区', '河道', '苏州河', 121.43, 31.25, 0],
  ['赵屯', '青浦区', '河道', '苏州河', 121.12, 31.20, 0],
  ['太浦河金泽', '青浦区', '河道', '太浦河', 120.97, 31.01, 1],
  ['拦路港', '青浦区', '河道', '拦路港', 121.02, 31.04, 1],
  ['斜塘', '松江区', '河道', '斜塘', 121.22, 31.05, 0],
  ['圆泄泾', '松江区', '河道', '圆泄泾', 121.18, 31.02, 0],
  ['泖河', '松江区', '河道', '泖河', 121.18, 30.99, 0],
  ['大治河', '浦东新区', '河道', '大治河', 121.60, 30.94, 1],
  ['川杨河', '浦东新区', '河道', '川杨河', 121.58, 31.20, 0],
  ['浦东运河', '浦东新区', '河道', '浦东运河', 121.65, 31.10, 0],
  ['金汇港', '奉贤区', '河道', '金汇港', 121.55, 30.92, 1],
  ['龙泉港', '金山区', '河道', '龙泉港', 121.36, 30.82, 0],
  ['蕴藻浜', '宝山区', '河道', '蕴藻浜', 121.42, 31.31, 0],
  ['蕰藻浜', '嘉定区', '河道', '蕰藻浜', 121.32, 31.32, 0],
  ['淀浦河', '闵行区', '河道', '淀浦河', 121.40, 31.15, 0],
  ['俞塘', '闵行区', '河道', '俞塘', 121.45, 31.05, 0],
  ['油墩港', '松江区', '河道', '油墩港', 121.24, 31.04, 0],
  ['叶榭塘', '松江区', '河道', '叶榭塘', 121.24, 30.93, 0],
  ['南横引河', '崇明区', '河道', '南横引河', 121.50, 31.60, 0],
  ['北横引河', '崇明区', '河道', '北横引河', 121.45, 31.66, 0],
  ['淀山湖', '青浦区', '湖泊', '淀山湖', 120.95, 31.10, 1],
  ['元荡', '青浦区', '湖泊', '元荡', 120.89, 31.05, 0],
  ['大莲湖', '青浦区', '湖泊', '大莲湖', 120.99, 31.05, 0],
  ['滴水湖', '浦东新区', '湖泊', '滴水湖', 121.93, 30.90, 0],
  ['奉浦大桥', '奉贤区', '河道', '黄浦江', 121.43, 30.97, 0],
  ['紫竹园', '闵行区', '河道', '黄浦江', 121.46, 31.04, 0],
  ['闸港', '闵行区', '河道', '大治河', 121.58, 31.00, 0],
  ['盐铁塘', '嘉定区', '河道', '盐铁塘', 121.25, 31.35, 0],
  ['练祁河', '嘉定区', '河道', '练祁河', 121.32, 31.38, 0],
  ['沙港', '松江区', '河道', '沙港', 121.28, 31.02, 0],
  ['潘泾', '宝山区', '河道', '潘泾', 121.40, 31.40, 0],
  ['随塘河', '金山区', '河道', '随塘河', 121.35, 30.75, 0],
  ['张家浜', '浦东新区', '河道', '张家浜', 121.58, 31.22, 0],
  ['三灶浜', '浦东新区', '河道', '三灶浜', 121.62, 31.12, 0],
  // 在线自动监测站（自动监测月报的站点范围）
  ['杨浦大桥', '杨浦区', '河道', '黄浦江', 121.53, 31.26, 1],
  ['南浦大桥', '黄浦区', '河道', '黄浦江', 121.50, 31.20, 1],
  ['卢浦大桥', '黄浦区', '河道', '黄浦江', 121.48, 31.18, 1],
  ['淀峰', '青浦区', '湖泊', '淀山湖', 120.92, 31.09, 1],
  ['急水港', '青浦区', '河道', '急水港', 120.93, 31.07, 1],
  ['白鹤', '青浦区', '河道', '吴淞江', 121.14, 31.25, 1],
  ['蕰东闸', '宝山区', '河道', '蕰藻浜', 121.45, 31.33, 1],
  ['吴淞大桥', '宝山区', '河道', '蕰藻浜', 121.50, 31.38, 1],
  ['南门', '崇明区', '河道', '南横引河', 121.40, 31.62, 1],
  ['堡镇', '崇明区', '河道', '南横引河', 121.62, 31.58, 1],
  ['新建港', '崇明区', '河道', '新建港', 121.30, 31.70, 1],
  ['泖甸', '松江区', '河道', '泖河', 121.15, 30.97, 1],
  ['松江新城', '松江区', '河道', '油墩港', 121.24, 31.03, 1],
  ['安亭', '嘉定区', '河道', '吴淞江', 121.19, 31.29, 1],
  ['华漕', '闵行区', '河道', '苏州河', 121.30, 31.24, 1],
  ['梅陇', '闵行区', '河道', '淀浦河', 121.42, 31.13, 1],
  ['惠南', '浦东新区', '河道', '大治河', 121.75, 31.05, 1],
  ['周浦', '浦东新区', '河道', '盐铁塘', 121.60, 31.12, 1],
  ['南桥', '奉贤区', '河道', '金汇港', 121.47, 30.92, 1],
  ['枫泾', '金山区', '河道', '面杖港', 121.05, 30.90, 1],
  ['张堰', '金山区', '河道', '张泾河', 121.28, 30.85, 1],
  ['朱家角', '青浦区', '河道', '淀浦河', 121.06, 31.11, 1]
]

function buildStations() {
  return SEEDS.map((s, i) => {
    const [nm, dist, body, riv, lon, lat, type] = s
    const code = 'WQ' + String(i + 1).padStart(4, '0')
    const seed = strHash(code)
    // 水质等级分布：约 10% Ⅰ / 25% Ⅱ / 40% Ⅲ / 20% Ⅳ / 5% Ⅴ及劣Ⅴ
    const u = hsh(seed, 1, 3)
    const level = u < 0.10 ? 1 : u < 0.35 ? 2 : u < 0.75 ? 3 : u < 0.95 ? 4 : u < 0.98 ? 5 : 6
    const st = {
      code,
      nm,
      type: type ? '在线监测站' : '人工断面',
      body,
      dist,
      riv,
      lon,
      lat,
      level,
      params: WQ_PARAMS.map((p) => p.k),
      linkHyd: riv + '水文站',
      status: hsh(seed, 9) < 0.12 ? '离线' : '在线'
    }
    st.scenes = sceneTags(st)
    return st
  })
}

export const WQ_STATIONS = buildStations()
export const WQ_BODIES = ['河道', '湖泊', '水库']
export const WQ_TYPES = ['人工断面', '在线监测站']
export const stationByCode = (code) => WQ_STATIONS.find((s) => s.code === code) || null

/* ============ 数值生成 ============ */
function paramClass(st, k) {
  const seed = strHash(st.code)
  const kc = WQ_PARAMS.findIndex((p) => p.k === k) + 1
  const shift = Math.round((hsh(seed, kc, 7) - 0.5) * 2) // -1 / 0 / +1
  return Math.max(1, Math.min(6, st.level + shift))
}

function bandValue(k, cls, u, body) {
  if (k === 'ph') return 6.8 + 0.9 * u
  const spec = standardFor(body, k)
  const lim = spec.limits
  if (spec.dir === 'high') {
    const bands = [[7.5, 9.2], [6, 7.5], [5, 6], [3, 5], [2, 3], [0.8, 2]]
    const [a, b] = bands[cls - 1]
    return a + (b - a) * u
  }
  const floors = { codmn: 0.5, nh3: 0.02, tp: 0.005, tn: 0.05 }
  const fl = floors[k]
  if (cls === 1) return fl + (lim[0] - fl) * u
  if (cls <= 5) { const a = lim[cls - 2], b = lim[cls - 1]; return a + (b - a) * u }
  return lim[4] + lim[4] * u
}

/** 某站某参数某月的典型浓度 */
export function valueOf(st, k, y, m) {
  const seed = strHash(st.code)
  if (k === 'ph') {
    return r2(7.0 + 0.5 * hsh(seed, 1, m) + 0.25 * Math.sin(((m - 4) / 12) * Math.PI * 2))
  }
  const cls = paramClass(st, k)
  const base = bandValue(k, cls, hsh(seed, 2, m), st.body)
  // 夏季溶解氧偏低、污染物偏高
  const season = (k === 'do' ? -0.08 : 0.08) * Math.sin(((m - 4) / 12) * Math.PI * 2)
  const noise = (hsh(seed, 3, y * 12 + m) - 0.5) * 0.12
  const v = base * (1 + season + noise)
  return r3(v < 0 ? 0 : v)
}

/** 某站某参数某日的浓度（月典型值 + 日内小幅波动） */
export function dailyValue(st, k, y, m, d) {
  const seed = strHash(st.code)
  const base = valueOf(st, k, y, m)
  if (k === 'ph') return r2(base + (hsh(seed, d, 11) - 0.5) * 0.4)
  return r3(base * (1 + (hsh(seed, d, 13) - 0.5) * 0.1))
}

/* ============ 日期工具 ============ */
export function parseDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''))
  if (!m) return null
  return { y: +m[1], m: +m[2], d: +m[3] }
}
export function listDays(start, end) {
  const a = parseDate(start), b = parseDate(end)
  const out = []
  if (!a || !b) return out
  const cur = new Date(a.y, a.m - 1, a.d)
  const last = new Date(b.y, b.m - 1, b.d)
  let guard = 0
  while (cur <= last && guard++ < 1600) {
    out.push({ y: cur.getFullYear(), m: cur.getMonth() + 1, d: cur.getDate(), label: `${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}` })
    cur.setDate(cur.getDate() + 1)
  }
  return out
}
const xunOf = (d) => (d <= 10 ? '上旬' : d <= 20 ? '中旬' : '下旬')
export function listPeriods(scale, start, end) {
  const days = listDays(start, end)
  if (scale === 'day' || !days.length) return days.map((d) => ({ label: d.label, days: [d] }))
  const map = new Map()
  days.forEach((d) => {
    const key = scale === 'year' ? `${d.y}年` : scale === 'month' ? `${d.y}-${pad(d.m)}` : `${d.y}-${pad(d.m)}${xunOf(d.d)}`
    if (!map.has(key)) map.set(key, { label: key, days: [] })
    map.get(key).days.push(d)
  })
  return [...map.values()]
}

/** 某站某参数在所选尺度下的序列（均值 + 极值 + 类别） */
export function seriesOf(st, k, scale, start, end) {
  return listPeriods(scale, start, end).map((p) => {
    const vals = p.days.map((d) => dailyValue(st, k, d.y, d.m, d.d))
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length
    const max = Math.max(...vals), min = Math.min(...vals)
    return {
      label: p.label,
      days: p.days.length,
      avg: r3(avg),
      max: r3(max),
      min: r3(min),
      cls: classify(k, avg, st.body)
    }
  })
}

/** 整段统计：均值、极值（含发生时刻）、达标（≤Ⅲ类）率 */
export function rangeStatsWQ(st, k, start, end) {
  const days = listDays(start, end)
  if (!days.length) return null
  let sum = 0, hi = -Infinity, hiL = '', lo = Infinity, loL = '', met = 0
  days.forEach((d) => {
    const v = dailyValue(st, k, d.y, d.m, d.d)
    sum += v
    if (v > hi) { hi = v; hiL = d.label }
    if (v < lo) { lo = v; loL = d.label }
    if (classify(k, v, st.body) <= 3) met += 1
  })
  return {
    days: days.length,
    avg: r3(sum / days.length),
    max: r3(hi), maxLabel: hiL,
    min: r3(lo), minLabel: loL,
    rate: r1((met / days.length) * 100)
  }
}

/* ============ 评价 ============ */
/** 单因子 + 综合评价。params 为参评参数 k 列表。返回每参数结果 + 综合类别 */
export function evaluate(st, params, y, m) {
  const per = params.map((k) => {
    const v = valueOf(st, k, y, m)
    return { k, n: WQ_PARAM_MAP[k].n, unit: WQ_PARAM_MAP[k].unit, value: v, cls: classify(k, v, st.body) }
  })
  const overall = Math.max(...per.map((p) => p.cls))
  return { st, per, overall }
}

/** 富营养化程度：简化 TLI（总磷、总氮、高锰酸盐指数、溶解氧加权） */
export function trophic(st, y, m) {
  const tp = valueOf(st, 'tp', y, m)
  const tn = valueOf(st, 'tn', y, m)
  const codmn = valueOf(st, 'codmn', y, m)
  const tli = 10 * (2.5 + 1.09 * Math.log10(tp * 1000 + 0.001) + 0.3 * Math.log10(tn + 0.01) + 0.1 * Math.log10(codmn + 0.1))
  const score = Math.max(0, Math.min(100, tli))
  if (score < 30) return { score: r1(score), n: '贫营养' }
  if (score < 50) return { score: r1(score), n: '中营养' }
  if (score < 60) return { score: r1(score), n: '轻度富营养' }
  if (score < 70) return { score: r1(score), n: '中度富营养' }
  return { score: r1(score), n: '重度富营养' }
}

/* ============ 评价统计 ============ */
/** 某月各站点综合评价类别分布（按筛选后的站点） */
export function classStats(stations, params, y, m) {
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }
  let total = 0
  stations.forEach((st) => {
    const cls = Math.max(...params.map((k) => classify(k, valueOf(st, k, y, m), st.body)))
    dist[cls] += 1
    total += 1
  })
  return WQ_CLASSES.map((c) => ({ ...c, count: dist[c.k], pct: total ? r1((dist[c.k] / total) * 100) : 0 }))
}

/** 主要影响类别项目：找出把站点拉到最差类别的参数（超Ⅲ类的站点） */
export function keyFactors(stations, params, y, m) {
  const counter = {}
  params.forEach((k) => { counter[k] = { k, n: WQ_PARAM_MAP[k].n, count: 0 } })
  stations.forEach((st) => {
    const worst = Math.max(...params.map((k) => classify(k, valueOf(st, k, y, m), st.body)))
    if (worst > 3) {
      params.forEach((k) => {
        if (classify(k, valueOf(st, k, y, m), st.body) === worst) counter[k].count += 1
      })
    }
  })
  return Object.values(counter).filter((x) => x.count > 0).sort((a, b) => b.count - a.count)
}

/* ============ 水文关联（点站多页签） ============ */
/** 关联水文站的近 24 小时 水位/流量/雨量 过程（确定性） */
export function hyd24h(st, metric) {
  const seed = strHash(st.code)
  const out = []
  for (let h = 0; h < 24; h++) {
    const t = `${pad(h)}:00`
    if (metric === 'rain') {
      const v = hsh(seed, h, 31) < 0.18 ? r1(hsh(seed, h, 33) * 3.2) : 0
      out.push({ t, v })
    } else if (metric === 'flow') {
      // 潮汐 12.42h 分量 + 日变化
      const tidal = 40 * Math.sin(((h / 24) * 2 * Math.PI) * 1.93 + seed % 10)
      const base = 180 + 40 * Math.sin((h / 24) * Math.PI * 2)
      out.push({ t, v: Math.round(base + tidal + (hsh(seed, h, 37) - 0.5) * 20) })
    } else {
      const tidal = 0.6 * Math.sin(((h / 24) * 2 * Math.PI) * 1.93 + (seed % 10))
      out.push({ t, v: r2(2.6 + tidal + (hsh(seed, h, 41) - 0.5) * 0.18) })
    }
  }
  return out
}

/* ============ 专题场景（两级：场景 → 子场景） ============ */
export const WQ_SCENES = [
  {
    k: 'border',
    n: '省界来水',
    subs: [{ k: 'js', n: '江苏来水' }, { k: 'zj', n: '浙江来水' }]
  },
  {
    k: 'yjhyh',
    n: '一江一河一湖',
    subs: [{ k: 'jzg', n: '江干支流' }, { k: 'szh', n: '苏州河干支流' }, { k: 'dsh', n: '淀山湖' }]
  },
  { k: 'bfj', n: '泵站放江', subs: [] },
  {
    k: 'mywr',
    n: '面源污染',
    subs: [{ k: 'nt', n: '农田' }, { k: 'yz', n: '养殖' }, { k: 'ld', n: '林地' }, { k: 'yshf', n: '水质易反复' }]
  }
]

/** 按站点的河道 / 行政区 / 水质状况打场景标签（演示口径，正式版由业务配置） */
function sceneTags(s) {
  const t = []
  const R_BORDER_JS = ['太浦河', '吴淞江', '急水港']
  const R_BORDER_ZJ = ['面杖港', '张泾河', '龙泉港']
  const R_MAIN = ['黄浦江', '太浦河', '拦路港', '斜塘', '圆泄泾', '泖河', '油墩港', '沙港', '叶榭塘', '大治河', '金汇港', '淀浦河', '川杨河', '浦东运河', '张家浜']
  const R_SZH = ['苏州河', '吴淞江', '蕴藻浜', '蕰藻浜', '盐铁塘', '练祁河']
  const R_LAKE = ['淀山湖', '元荡', '大莲湖', '滴水湖']
  const PUMP = ['梦清园', '武宁路桥', '外白渡桥', '北新泾', '外滩', '南浦大桥', '卢浦大桥', '杨浦大桥', '黄浦公园']

  if (R_BORDER_JS.includes(s.riv)) t.push('border:js')
  if (R_BORDER_ZJ.includes(s.riv) || s.dist === '金山区') t.push('border:zj')
  if (R_MAIN.includes(s.riv)) t.push('yjhyh:jzg')
  if (R_SZH.includes(s.riv)) t.push('yjhyh:szh')
  if (R_LAKE.includes(s.riv)) t.push('yjhyh:dsh')
  if (PUMP.includes(s.nm)) t.push('bfj')
  if (['嘉定区', '奉贤区', '金山区', '崇明区'].includes(s.dist)) t.push('mywr:nt')
  if (R_LAKE.includes(s.riv)) t.push('mywr:yz')
  if (s.dist === '崇明区') t.push('mywr:ld')
  if (s.level >= 3) t.push('mywr:yshf')
  return t
}

/** 场景筛选：scene 为空=全部；sub 为空=该场景全部子项 */
export function sceneStations(scene, sub) {
  if (!scene) return WQ_STATIONS
  return WQ_STATIONS.filter((s) => (sub
    ? s.scenes.includes(`${scene}:${sub}`)
    : s.scenes.some((t) => t === scene || t.startsWith(scene + ':'))))
}
