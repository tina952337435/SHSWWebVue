/**
 * 城市水保站 demo 数据（专题库表结构待调研，此处先搭框架）
 * 12 个水保站；监测频率/指标与常规水质站不同，一季度导入一次（自动监测 + 人工调查）。
 * 统计：分水质指标污染物通量（流量 × 浓度 × 时段）、监测项目与降雨的关联曲线，
 * 以及统计结果与邻近雨量站、泵站日放江量的关联对比。
 */
const pad = (n) => String(n).padStart(2, '0')
const r3 = (v) => Math.round(v * 1000) / 1000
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
    unit: type ? `${dist}水文站` : '市水文总站',
    status: hsh(seed, 9) < 0.1 ? '离线' : '在线'
  }
})

export const WC_TYPES = ['自动监测', '人工调查']

/** 污染物通量统计可选的水质指标（演示口径：浓度 mg/L，通量 t = 流量 × 浓度 × 时段 × 1e-6） */
export const WC_INDICATORS = [
  { key: 'ss', name: '悬浮物(SS)', unit: 'mg/L', base: 18, rainK: 1.8, pumpK: 1.1, noise: 22 },
  { key: 'tp', name: '总磷(TP)', unit: 'mg/L', base: 0.08, rainK: 0.012, pumpK: 0.008, noise: 0.09 },
  { key: 'tn', name: '总氮(TN)', unit: 'mg/L', base: 0.8, rainK: 0.06, pumpK: 0.04, noise: 0.6 },
  { key: 'cod', name: '化学需氧量(COD)', unit: 'mg/L', base: 8, rainK: 0.5, pumpK: 0.35, noise: 6 }
]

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

/** 直线距离(km)：上海纬度下 1° 经度≈95km、1° 纬度≈111km */
function distKm(a, b) {
  return r1(Math.hypot((a.lon - b.lon) * 95, (a.lat - b.lat) * 111))
}

/** 邻近雨量站（演示数据：与水保站就近关联，专题库调研后替换为真实雨量站） */
export const WC_RAIN_STATIONS = SEEDS.map((s, i) => {
  const [nm, dist, lon, lat] = s
  const code = 'YL' + String(i + 1).padStart(4, '0')
  const seed = strHash(code)
  return {
    code, nm: nm.replace('水保站', '雨量站'), dist,
    lon: r2(lon + (hsh(seed, 2) - 0.5) * 0.07),
    lat: r2(lat + (hsh(seed, 3) - 0.5) * 0.06)
  }
})

/** 与水保站最近的 n 个雨量站（按距离升序，含 distance 公里数） */
export function wcNearRainStations(st, n = 3) {
  return WC_RAIN_STATIONS
    .map((s) => ({ ...s, distance: distKm(st, s) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, n)
}

/** 关联排涝泵站（演示数据：与水保站按片区对应，日放江量单位 万m³） */
const PUMP_SEEDS = [
  ['SB0001', '顾村排涝泵站', '荻泾', '宝山区'],
  ['SB0002', '罗泾排涝泵站', '罗泾港', '宝山区'],
  ['SB0003', '南翔排涝泵站', '横沥河', '嘉定区'],
  ['SB0004', '马陆排涝泵站', '马陆塘', '嘉定区'],
  ['SB0005', '佘山排涝泵站', '辰山塘', '松江区'],
  ['SB0006', '天马山排涝泵站', '华田泾', '松江区'],
  ['SB0007', '枫泾排涝泵站', '枫泾塘', '金山区'],
  ['SB0008', '亭林排涝泵站', '亭林港', '金山区'],
  ['SB0009', '重固排涝泵站', '通波塘', '青浦区'],
  ['SB0010', '白鹤排涝泵站', '白鹤江', '青浦区'],
  ['SB0011', '庄行排涝泵站', '浦南运河', '奉贤区'],
  ['SB0012', '南桥排涝泵站', '南桥塘', '奉贤区']
]
export const WC_PUMP_STATIONS = PUMP_SEEDS.map(([wcCode, nm, river, dist], i) => ({
  code: 'BZ' + String(i + 1).padStart(2, '0'), nm, river, dist, wcCode
}))

/** 水保站默认关联的排涝泵站 */
export function wcPumpOf(st) {
  return WC_PUMP_STATIONS.find((p) => p.wcCode === st.code) || WC_PUMP_STATIONS[0]
}

/** 皮尔逊相关系数 r（用于量化统计结果与雨量 / 日放江量的关联程度） */
export function wcCorr(list, ka, kb) {
  const xs = list.map((r) => r[ka])
  const ys = list.map((r) => r[kb])
  const n = xs.length
  if (n < 3) return 0
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy
  }
  return sxx && syy ? r2(sxy / Math.sqrt(sxx * syy)) : 0
}

/** 某站某月逐日统计结果 + 关联雨量站日雨量 + 关联泵站日放江量（演示数据） */
export function wcDailySeries(st, y, m, rainSt = null, pumpSt = null) {
  const rSt = rainSt || wcNearRainStations(st, 1)[0]
  const pSt = pumpSt || wcPumpOf(st)
  const seed = strHash(st.code)
  const rSeed = strHash(rSt.code)
  const pSeed = strHash(pSt.code)
  const days = new Date(y, m, 0).getDate()
  const wet = m >= 5 && m <= 9
  const season = 0.25 * Math.sin(((m - 4) / 12) * Math.PI * 2) + 0.35 * Math.sin(((m - 6) / 12) * Math.PI * 2)
  const out = []
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`
    const rain = hsh(seed, y, m * 40 + d) < (wet ? 0.42 : 0.24)
      ? r1(2 + hsh(rSeed, y * 100 + m, d) * (wet ? 48 : 22)) : 0
    // 放江与降雨正相关：大雨后泵站开泵放江概率更高
    const pumpProb = rain > 10 ? 0.72 : rain > 0 ? 0.35 : 0.12
    const pump = hsh(pSeed, y * 100 + m, d + 7) < pumpProb
      ? r1(3 + rain * 0.35 + hsh(pSeed, d, m) * 18) : 0
    const flow = r2(Math.max(0.25, 0.8 + season + rain * 0.045 + pump * 0.02 + hsh(seed, m, d) * 0.4))
    const rec = { ds, day: d, rain, pump, flow, isRain: rain > 0, isPump: pump > 0 }
    // 分水质指标：日通量(t) = 流量(m³/s) × 浓度(mg/L = g/m³) × 86400s × 1e-6
    WC_INDICATORS.forEach((ind, idx) => {
      const conc = r3(ind.base + rain * ind.rainK + pump * ind.pumpK + hsh(seed, d, 31 + idx * 17) * ind.noise)
      rec[`conc_${ind.key}`] = conc
      rec[`flux_${ind.key}`] = r2(flow * conc * 86400 * 1e-6)
    })
    rec.ss = r2(rec.conc_ss)
    rec.flux = r1(rec.flux_ss)
    out.push(rec)
  }
  return out
}

/** 全年逐月统计结果（由逐日汇总，保证月/日口径一致；含雨量、放江量关联） */
export function wcMonthlyCorr(st, y, rainSt = null, pumpSt = null) {
  return Array.from({ length: 12 }, (_, i) => {
    const daily = wcDailySeries(st, y, i + 1, rainSt, pumpSt)
    const sum = (k) => r1(daily.reduce((a, d) => a + d[k], 0))
    const avg = (k) => r2(daily.reduce((a, d) => a + d[k], 0) / daily.length)
    const row = {
      label: `${i + 1}月`, month: i + 1,
      flux: sum('flux'), rain: sum('rain'), pump: sum('pump'),
      ss: avg('ss'), flow: avg('flow'),
      rainDays: daily.filter((d) => d.isRain).length,
      pumpDays: daily.filter((d) => d.isPump).length
    }
    WC_INDICATORS.forEach((ind) => {
      row[`flux_${ind.key}`] = r2(daily.reduce((a, d) => a + d[`flux_${ind.key}`], 0))
      row[`conc_${ind.key}`] = r3(daily.reduce((a, d) => a + d[`conc_${ind.key}`], 0) / daily.length)
    })
    return row
  })
}

/** 时段内全部水保站汇总（总览对比图：各站雨量、分指标污染物通量、关联泵站放江量） */
export function wcStationSummary(y, mStart, mEnd, indKey = 'ss') {
  const fk = `flux_${indKey}`
  const ck = `conc_${indKey}`
  return WC_STATIONS.map((st) => {
    const rSt = wcNearRainStations(st, 1)[0]
    const pSt = wcPumpOf(st)
    let flux = 0, rain = 0, pump = 0, conc = 0, days = 0, pumpDays = 0, rainDays = 0
    for (let m = mStart; m <= mEnd; m++) {
      wcDailySeries(st, y, m, rSt, pSt).forEach((d) => {
        flux += d[fk] || 0; rain += d.rain; pump += d.pump; conc += d[ck] || 0; days++
        if (d.isPump) pumpDays++
        if (d.isRain) rainDays++
      })
    }
    return {
      code: st.code, nm: st.nm, dist: st.dist, type: st.type,
      rainSt: rSt.nm, pumpSt: pSt.nm, river: pSt.river,
      flux: r2(flux), rain: r1(rain), pump: r1(pump), conc: r3(conc / (days || 1)),
      pumpDays, rainDays
    }
  })
}

/** 暴雨事件：某站一次降雨过程中逐小时 降雨量(mm) 与 各监测项目叠加（降雨关联曲线） */
export function wcRainEvent(st, rainSt = null) {
  const seed = strHash((rainSt || st).code)
  const sSeed = strHash(st.code)
  const hours = 24
  const out = []
  for (let h = 0; h < hours; h++) {
    const peak = 8 + Math.floor(hsh(seed, 1) * 8) // 峰现时段
    const dist = Math.abs(h - peak)
    const rain = dist < 3 ? r1((3 - dist) * (2 + hsh(seed, h, 11) * 6)) : 0
    // 监测项目响应较降雨滞后 1~2 小时（高斯过程线）
    const lag = h - peak
    const drive = lag >= -1 ? r1(85 * Math.exp(-Math.pow((lag - 1.5) / 2.6, 2))) : 0
    const flow = r2(0.8 + drive * 0.025 + (hsh(sSeed, h, 17) - 0.5) * 0.15)
    const soil = r2(14 + (rain > 0 ? 3 : 0) + drive * 0.12 + (hsh(sSeed, h, 19) - 0.5) * 2)
    const level = r2(2.2 + drive * 0.008 + (hsh(sSeed, h, 23) - 0.5) * 0.05)
    const rec = { t: `${pad(h)}:00`, rain, flow, soil, level }
    WC_INDICATORS.forEach((ind, idx) => {
      const c = r3(Math.max(0.01, ind.base * 2 + (ind.rainK / 1.8) * drive + (hsh(sSeed, h, 13 + idx * 17) - 0.5) * ind.noise * 0.55))
      rec[`conc_${ind.key}`] = c
    })
    rec.ss = r2(rec.conc_ss)
    rec.flux = r2(flow * rec.ss * 3600 * 1e-6)
    out.push(rec)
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
