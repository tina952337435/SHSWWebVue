/**
 * 历年公报 ·「单年统计」演示数据（按年度组织的《上海市水资源公报》口径）
 *
 * 覆盖年份：2022–2025（2025 为最新公报，数值与公报图表一致；
 * 2022/2023 复用 waterResources.js 已有年度数据；2024 按公报表补齐）。
 * 多年平均为固定长系列均值（来自最新公报）。
 */
import { RES } from './waterResources'
import { AREA_ADM } from './area'

export const BULLETIN_ADM = ['浦东新区', '中心城区', '宝山区', '闵行区', '嘉定区', '金山区', '松江区', '青浦区', '奉贤区', '崇明区']
export const BULLETIN_ZONE = ['黄浦江区', '杭嘉湖区', '武阳区', '通南及崇明岛诸河']
export const BULLETIN_YEARS = [2025, 2024, 2023, 2022]

const CITY_AREA = 6340.5

/* ================= 2025 年（最新公报，与截图一致） ================= */
const P25 = { 浦东新区: 1172.6, 中心城区: 1265.0, 宝山区: 1256.5, 闵行区: 1193.8, 嘉定区: 1112.7, 金山区: 1042.2, 松江区: 1134.7, 青浦区: 1147.6, 奉贤区: 998.2, 崇明区: 1056.6 }
const PW25 = { 浦东新区: 14.19, 中心城区: 3.93, 宝山区: 3.41, 闵行区: 4.43, 嘉定区: 5.17, 金山区: 6.11, 松江区: 6.87, 青浦区: 7.69, 奉贤区: 6.90, 崇明区: 12.30 }
const S25 = { 浦东新区: 5.90, 中心城区: 1.63, 宝山区: 1.41, 闵行区: 1.84, 嘉定区: 2.15, 金山区: 2.54, 松江区: 2.85, 青浦区: 3.19, 奉贤区: 2.85, 崇明区: 3.80 }
const D25 = { 浦东新区: 487.4, 中心城区: 525.1, 宝山区: 520.3, 闵行区: 496.2, 嘉定区: 463.2, 金山区: 433.4, 松江区: 470.6, 青浦区: 476.0, 奉贤区: 414.6, 崇明区: 326.3 }
const G25 = { 浦东新区: 1.24, 中心城区: 0.25, 宝山区: 0.44, 闵行区: 0.60, 嘉定区: 0.68, 金山区: 0.87, 松江区: 0.90, 青浦区: 0.92, 奉贤区: 0.87, 崇明区: 1.85 }
const NR25 = { 浦东新区: 0.84, 中心城区: 0.16, 宝山区: 0.33, 闵行区: 0.43, 嘉定区: 0.47, 金山区: 0.58, 松江区: 0.61, 青浦区: 0.60, 奉贤区: 0.57, 崇明区: 1.12 }

const ZP25 = { 黄浦江区: 1135.7, 杭嘉湖区: 1097.4, 武阳区: 1147.6, 通南及崇明岛诸河: 1056.6 }
const ZPW25 = { 黄浦江区: 52.40, 杭嘉湖区: 4.42, 武阳区: 1.82, 通南及崇明岛诸河: 12.30 }
const ZS25 = { 黄浦江区: 21.77, 杭嘉湖区: 1.83, 武阳区: 0.76, 通南及崇明岛诸河: 3.80 }
const ZD25 = { 黄浦江区: 471.8, 杭嘉湖区: 454.1, 武阳区: 478.0, 通南及崇明岛诸河: 326.3 }
const ZG25 = { 黄浦江区: 5.96, 杭嘉湖区: 0.64, 武阳区: 0.17, 通南及崇明岛诸河: 1.85 }
const ZNR25 = { 黄浦江区: 4.10, 杭嘉湖区: 0.40, 武阳区: 0.09, 通南及崇明岛诸河: 1.12 }

/* ================= 2024 年（公报表已有：降水量、地表水资源量） ================= */
const P24 = { 浦东新区: 1592.6, 中心城区: 1581.8, 宝山区: 1484.8, 闵行区: 1475.0, 嘉定区: 1531.1, 金山区: 1449.9, 松江区: 1500.7, 青浦区: 1494.3, 奉贤区: 1653.7, 崇明区: 1247.8 }
const PW24 = { 浦东新区: 19.28, 中心城区: 4.91, 宝山区: 4.02, 闵行区: 5.47, 嘉定区: 7.11, 金山区: 8.50, 松江区: 9.09, 青浦区: 10.01, 奉贤区: 11.40, 崇明区: 14.50 }
const S24 = { 浦东新区: 9.60, 中心城区: 2.45, 宝山区: 2.00, 闵行区: 2.72, 嘉定区: 3.54, 金山区: 4.23, 松江区: 4.53, 青浦区: 4.98, 奉贤区: 5.66, 崇明区: 5.90 }

const ZP24 = { 黄浦江区: 1548.0, 杭嘉湖区: 1477.1, 武阳区: 1494.3, 通南及崇明岛诸河: 1247.8 }
const ZPW24 = { 黄浦江区: 71.43, 杭嘉湖区: 5.95, 武阳区: 2.38, 通南及崇明岛诸河: 14.53 }
const ZS24 = { 黄浦江区: 35.56, 杭嘉湖区: 2.97, 武阳区: 1.18, 通南及崇明岛诸河: 5.90 }

/* ================= 多年平均 ================= */
const PA = { 浦东新区: 1161.4, 中心城区: 1185.5, 宝山区: 1156.8, 闵行区: 1167.2, 嘉定区: 1146.6, 金山区: 1150.0, 松江区: 1113.4, 青浦区: 1106.5, 奉贤区: 1135.7, 崇明区: 1019.9 }
const PWA = { 浦东新区: 14.06, 中心城区: 3.68, 宝山区: 3.14, 闵行区: 4.33, 嘉定区: 5.32, 金山区: 6.74, 松江区: 6.74, 青浦区: 7.41, 奉贤区: 7.81, 崇明区: 11.88 }
const SA = { 浦东新区: 5.32, 中心城区: 1.39, 宝山区: 1.19, 闵行区: 1.64, 嘉定区: 2.01, 金山区: 2.55, 松江区: 2.55, 青浦区: 2.81, 奉贤区: 2.96, 崇明区: 4.49 }

const ZPA = { 黄浦江区: 1147.0, 杭嘉湖区: 1127.7, 武阳区: 1106.5, 通南及崇明岛诸河: 1019.9 }
const ZPWA = { 黄浦江区: 52.92, 杭嘉湖区: 4.54, 武阳区: 1.76, 通南及崇明岛诸河: 11.88 }
const ZSA = { 黄浦江区: 20.03, 杭嘉湖区: 1.72, 武阳区: 0.67, 通南及崇明岛诸河: 4.49 }

const n2 = (v) => Number(Number(v).toFixed(2))
const depthOf = (s) => (s == null ? null : n1((s * 100000) / CITY_AREA))
const n1 = (v) => Number(Number(v).toFixed(1))
const ratioDepth = (s, baseS, baseD) => (s == null ? null : n1((s * baseD) / baseS))

/** 由 2025 年「地下水 / 地表水」比例推算缺项年度的地下水与不重复量（演示口径） */
function deriveGw(s, baseS, baseG, baseNr) {
  if (s == null) return { g: null, nr: null, t: null }
  const g = n2((s * baseG) / baseS)
  const nr = n2((g * baseNr) / baseG)
  return { g, nr, t: n2(s + nr) }
}

/* ================= 各年度的市级 / 分区数据 ================= */
function cityOf(year) {
  if (year === 2025) {
    return {
      p: 1119.0, pw: 70.95, s: 28.16, depth: 444.1, g: 8.62, nr: 5.71, t: 33.87,
      ev: 1028.1, evLand: 1034.2, evIsland: 1000.8, th: 199.4, cj: 6998.0
    }
  }
  if (year === 2024) {
    const gw = deriveGw(45.61, 28.16, 8.62, 5.71)
    return {
      p: 1487.0, pw: 94.28, s: 45.61, depth: depthOf(45.61), ...gw,
      ev: 963.2, evLand: 969.5, evIsland: 935.9, th: 192.6, cj: 8120.0
    }
  }
  const c = RES.city[year] || {}
  const ev = c.ev
  return {
    p: c.p, pw: c.pw ?? RES.citypw[year],
    s: c.s, depth: depthOf(c.s), g: c.g, nr: c.nr, t: c.t,
    ev,
    evLand: ev != null ? n1(ev + 6.1) : null,
    evIsland: ev != null ? n1(ev - 27.3) : null,
    th: c.th ?? RES.taihui[year],
    cj: c.cj ?? RES.changjiang[year]
  }
}

function admOf(year) {
  if (year === 2025) {
    return BULLETIN_ADM.map((n) => ({ name: n, p: P25[n], pw: PW25[n], s: S25[n], depth: D25[n], g: G25[n], nr: NR25[n], t: n2(S25[n] + NR25[n]) }))
  }
  if (year === 2024) {
    return BULLETIN_ADM.map((n) => ({
      name: n, p: P24[n], pw: PW24[n], s: S24[n], depth: ratioDepth(S24[n], S25[n], D25[n]),
      ...deriveGw(S24[n], S25[n], G25[n], NR25[n])
    }))
  }
  const src = RES.adm[year] || {}
  return BULLETIN_ADM.map((n) => {
    const d = src[n] || {}
    const s = d.s ?? null
    return {
      name: n, p: d.p ?? null,
      pw: d.p != null ? n2(d.p * AREA_ADM[n] * 1e-5) : null,
      s, depth: s != null ? n1((s * 100000) / AREA_ADM[n]) : null,
      g: d.g ?? null, nr: d.nr ?? null, t: d.t ?? null
    }
  })
}

function zoneOf(year) {
  if (year === 2025) {
    return BULLETIN_ZONE.map((n) => ({ name: n, p: ZP25[n], pw: ZPW25[n], s: ZS25[n], depth: ZD25[n], g: ZG25[n], nr: ZNR25[n], t: n2(ZS25[n] + ZNR25[n]) }))
  }
  if (year === 2024) {
    return BULLETIN_ZONE.map((n) => ({
      name: n, p: ZP24[n], pw: ZPW24[n], s: ZS24[n], depth: ratioDepth(ZS24[n], ZS25[n], ZD25[n]),
      ...deriveGw(ZS24[n], ZS25[n], ZG25[n], ZNR25[n])
    }))
  }
  const src = RES.zone[year] || {}
  return BULLETIN_ZONE.map((n) => {
    const d = src[n] || {}
    const s = d.s ?? null
    return {
      name: n, p: d.p ?? null,
      pw: d.p != null ? n2(d.p * (ZPW25[n] / ZP25[n])) : null,
      s, depth: ratioDepth(s, ZS25[n], ZD25[n]),
      g: d.g ?? null, nr: d.nr ?? null, t: d.t ?? null
    }
  })
}

const avgCity = (() => {
  const s = 26.91
  const gw = deriveGw(s, 28.16, 8.62, 5.71)
  return {
    p: 1121.4, pw: 71.10, s, depth: depthOf(s), ...gw,
    ev: 885.3, evLand: 891.4, evIsland: 858.0, th: 186.7, cj: 8113.0
  }
})()
const avgAdm = BULLETIN_ADM.map((n) => ({
  name: n, p: PA[n], pw: PWA[n], s: SA[n], depth: ratioDepth(SA[n], S25[n], D25[n]),
  ...deriveGw(SA[n], S25[n], G25[n], NR25[n])
}))
const avgZone = BULLETIN_ZONE.map((n) => ({
  name: n, p: ZPA[n], pw: ZPWA[n], s: ZSA[n], depth: ratioDepth(ZSA[n], ZS25[n], ZD25[n]),
  ...deriveGw(ZSA[n], ZS25[n], ZG25[n], ZNR25[n])
}))

/** 月降水量权重（形状取自最新公报，按年总量缩放） */
const M_WEIGHT = [24, 12, 78, 23, 152, 308, 272, 56, 138, 57, 14, 7]
const M_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
function monthlySplit(total, shift = 0) {
  const ws = M_WEIGHT.map((w, i) => w * (1 + shift * Math.sin((i + 1) * 1.7 + shift * 3)))
  const sum = ws.reduce((a, b) => a + b, 0)
  return ws.map((w) => n1((w / sum) * total))
}

function levelOf(p, avgP) {
  if (p == null || !avgP) return ''
  const r = p / avgP
  if (r >= 1.1) return '丰水年'
  if (r <= 0.9) return '枯水年'
  return '平水年'
}

const cache = new Map()
export function getBulletin(year) {
  if (cache.has(year)) return cache.get(year)
  const city = cityOf(year)
  const monthlyAvg = monthlySplit(avgCity.p, 0)
  const mCur = monthlySplit(city.p, ((year % 5) - 2) * 0.04)
  const data = {
    year,
    prevYear: year - 1,
    city,
    prevCity: cityOf(year - 1),
    avgCity,
    adm: admOf(year),
    prevAdm: admOf(year - 1),
    avgAdm,
    zone: zoneOf(year),
    prevZone: zoneOf(year - 1),
    avgZone,
    monthly: M_NAMES.map((m, i) => ({ m, p: mCur[i], avg: monthlyAvg[i] })),
    level: levelOf(city.p, avgCity.p)
  }
  cache.set(year, data)
  return data
}
