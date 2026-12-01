/**
 * 城市水保站 demo 数据（专题库表结构待调研，此处先搭框架）
 * 12 个水保站；监测频率/指标与常规水质站不同，一季度导入一次（自动监测 + 人工调查）。
 * 统计：污染物通量（泥沙 SS = 流量 × 浓度 × 时段）、监测项目与降雨的关联曲线。
 */
const pad = (n) => String(n).padStart(2, '0')
const r2 = (v) => Math.round(v * 100) / 100
const r1 = (v) => Math.round(v * 10) / 10

function frac(x) { return x - Math.floor(x) }
function hsh(a, b = 0, c = 0) { return frac(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453) }
function strHash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h)
}

// [站名, 行政区, lon, lat, 类型(0=自动监测,1=人工调查)]
const SEEDS = [
  ['顾村水保站', '宝山区', 121.40, 31.35, 0],
  ['罗泾水保站', '宝山区', 121.35, 31.45, 1],
  ['南翔水保站', '嘉定区', 121.30, 31.30, 0],
  ['马陆水保站', '嘉定区', 121.28, 31.32, 1],
  ['佘山水保站', '松江区', 121.20, 31.10, 0],
  ['天马山水保站', '松江区', 121.15, 31.06, 1],
  ['枫泾水保站', '金山区', 121.02, 30.89, 0],
  ['亭林水保站', '金山区', 121.32, 30.88, 1],
  ['重固水保站', '青浦区', 121.10, 31.18, 0],
  ['白鹤水保站', '青浦区', 121.15, 31.24, 1],
  ['庄行水保站', '奉贤区', 121.40, 30.86, 0],
  ['南桥水保站', '奉贤区', 121.48, 30.92, 1]
]

export const WC_STATIONS = SEEDS.map((s, i) => {
  const [nm, dist, lon, lat, type] = s
  const code = 'SB' + String(i + 1).padStart(4, '0')
  const seed = strHash(code)
  return {
    code, nm, dist, lon, lat,
    type: type ? '人工调查' : '自动监测',
    status: hsh(seed, 9) < 0.1 ? '离线' : '在线'
  }
})

export const WC_TYPES = ['自动监测', '人工调查']

/** 某站某月：流量(m³/s)、泥沙浓度(mg/L)、通量(t) */
export function wcMonthly(st, y, m) {
  const seed = strHash(st.code)
  const season = 0.25 * Math.sin(((m - 4) / 12) * Math.PI * 2) + 0.4 * Math.sin(((m - 6) / 12) * Math.PI * 2)
  const flow = Math.max(0.2, 1.6 + season + (hsh(seed, m, 5) - 0.5) * 0.6)
  const ss = 30 + 60 * hsh(seed, m, 7) * (1 + Math.max(0, season))
  // 通量(t) ≈ 流量(m³/s) × 浓度(mg/L) × 月秒数 × 1e-6
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
  const flux = flow * ss * (days * 86400) * 1e-6
  return { flow: r2(flow), ss: r2(ss), flux: r1(flux) }
}

/** 全年逐月通量序列（污染物通量统计图） */
export function wcFluxSeries(st, y) {
  return Array.from({ length: 12 }, (_, i) => {
    const r = wcMonthly(st, y, i + 1)
    return { label: `${i + 1}月`, flux: r.flux, ss: r.ss }
  })
}

/** 暴雨事件：某站一次降雨过程中逐小时 降雨量(mm) 与 泥沙浓度(mg/L) 叠加（降雨关联曲线） */
export function wcRainEvent(st) {
  const seed = strHash(st.code)
  const hours = 24
  const out = []
  for (let h = 0; h < hours; h++) {
    const peak = 8 + Math.floor(hsh(seed, 1) * 8) // 峰现时段
    const dist = Math.abs(h - peak)
    const rain = dist < 3 ? r1((3 - dist) * (2 + hsh(seed, h, 11) * 6)) : 0
    // 泥沙随降雨滞后 1~2 小时上升
    const lag = Math.max(0, h - peak - 1)
    const ss = r2(40 + (rain > 0 ? 80 * Math.exp(-lag / 3) : 0) + (hsh(seed, h, 13) - 0.5) * 12)
    out.push({ t: `${pad(h)}:00`, rain, ss })
  }
  return out
}

/** 季度导入批次（一季度一次） */
export const WC_QUARTERS = ['一季度', '二季度', '三季度', '四季度']

export function wcOverview(y, m) {
  const online = WC_STATIONS.filter((s) => s.status === '在线').length
  let flux = 0
  WC_STATIONS.forEach((s) => { flux += wcMonthly(s, y, m).flux })
  return {
    total: WC_STATIONS.length,
    online,
    rate: Math.round((online / WC_STATIONS.length) * 100),
    flux: r1(flux)
  }
}
