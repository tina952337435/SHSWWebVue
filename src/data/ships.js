/**
 * 水文巡测车船管理演示数据
 *
 * 对应站网管理科需求：船舶基础信息统一登记、证件临期换新提示、
 * 用船申请线上化与用船统计。
 */
import { hashStr } from './stationNetwork'

export const SHIPS = [
  {
    id: '沪水文304',
    no: '2017B4100401',
    shipType: '巡测船',
    port: '上海',
    totalLen: 8.05,
    len: 8.05,
    width: 2.72,
    depth: 1.36,
    maxWidth: null,
    maxHeight: null,
    waterlineLen: null,
    lightDraft: null,
    lightDisplace: null,
    lightWeight: null,
    fullDisplace: null,
    fullDraft: null,
    navArea: 'A级',
    rapidSection: '-',
    grossTonnage: 7,
    netTonnage: 2,
    designer: '-',
    drawingApproval: null,
    reviewer: '-',
    drawingNo: '-',
    passengerQuota: 9,
    callSign: '-',
    keelDate: null,
    designSpeed: null,
    team: '松浦监测中队',
    year: 2017,
    crew: 9,
    status: '在航',
    captain: '张伟',
    ton: 7
  },
  {
    id: '上水文囤1',
    no: '2003D2000032',
    shipType: null,
    port: '上海',
    totalLen: 30.1,
    len: 29,
    width: 5.4,
    depth: 1.4,
    maxWidth: 5.5,
    maxHeight: 5.8,
    waterlineLen: 29,
    lightDraft: 0.25,
    lightDisplace: 66.46,
    lightWeight: null,
    fullDisplace: 66.46,
    fullDraft: 0.45,
    navArea: 'B级',
    rapidSection: null,
    grossTonnage: 96,
    netTonnage: 28,
    designer: null,
    drawingApproval: null,
    reviewer: null,
    drawingNo: null,
    passengerQuota: null,
    callSign: null,
    keelDate: '2003-02-18',
    designSpeed: null,
    team: '苏州河监测中队',
    year: 2003,
    crew: 0,
    status: '停泊',
    captain: '李强',
    ton: 96
  },
  {
    id: '沪水文102',
    no: '2019F3100521',
    shipType: '巡测船',
    port: '上海港',
    totalLen: 30,
    len: 27.1,
    width: 6.2,
    depth: 2.25,
    maxWidth: 6.5,
    maxHeight: 7.78,
    waterlineLen: 27.1,
    lightDraft: 1.2,
    lightDisplace: 80.281,
    lightWeight: 76.644,
    fullDisplace: 86.955,
    fullDraft: 1.26,
    navArea: '内河A区',
    rapidSection: '-',
    grossTonnage: 139,
    netTonnage: 41,
    designer: '嘉兴市金航船舶设计有限公司',
    drawingApproval: '201831124041',
    reviewer: '浙江省船舶检验局嘉兴检验处',
    drawingNo: 'JHC4430',
    passengerQuota: 15,
    callSign: '-',
    keelDate: '2019-01-18',
    designSpeed: null,
    team: '吴淞监测中队',
    year: 2019,
    crew: 15,
    status: '在航',
    captain: '王磊',
    ton: 139
  },
  {
    id: '沪水文001',
    no: '2019C3100426',
    shipType: '巡测船',
    port: '上海港',
    totalLen: 62.2,
    len: 55.9,
    width: 9.3,
    depth: 4.2,
    maxWidth: 9.7,
    maxHeight: 11,
    waterlineLen: 57.74,
    lightDraft: 2.24,
    lightDisplace: 519.8,
    lightWeight: 423.75,
    fullDisplace: 534.7,
    fullDraft: 2.3,
    navArea: '近海',
    rapidSection: '-',
    grossTonnage: 578,
    netTonnage: 173,
    designer: '嘉兴市金航船舶设计有限公司',
    drawingApproval: '201831120872',
    reviewer: '浙江省船舶检验局嘉兴检验处',
    drawingNo: 'JHC4382',
    passengerQuota: 12,
    callSign: '-',
    keelDate: '2018-05-11',
    designSpeed: null,
    team: '青浦监测中队',
    year: 2019,
    crew: 12,
    status: '停泊',
    captain: '陈晨',
    ton: 578
  }
]

export const CERT_TYPES = ['船舶检验证书', '船舶适航证书', '船员适任证书', '船舶无线电证书']

// 演示基准日：与系统其它模块的“今日”保持一致
export const TODAY = '2026-11-14'

export function daysBetween(a, b) {
  const t1 = Date.parse(a + 'T00:00:00')
  const t2 = Date.parse(b + 'T00:00:00')
  return Math.round((t2 - t1) / 86400000)
}

/** 证件清单：每船 4 类，部分临期 */
export const CERTS = (() => {
  const out = []
  for (const s of SHIPS) {
    CERT_TYPES.forEach((type, i) => {
      const h = hashStr(s.id + type)
      // 让第 3、4 类证件落在 7 / 30 天窗口内，制造预警演示效果
      let offset
      if (i === 2) offset = 4 + (h % 12)
      else if (i === 3) offset = 16 + (h % 50)
      else offset = 120 + (h % 700)
      const d = new Date(Date.parse(TODAY + 'T00:00:00') + offset * 86400000)
      out.push({
        ship: s.id,
        type,
        no: `${['SHJY', 'SHHX', 'SHCY', 'SHWX'][i]}-${2026 - (i % 2)}-${String((h % 900) + 100)}`,
        expire: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        days: offset
      })
    })
  }
  return out
})()

export function certsOf(shipId) {
  return CERTS.filter((c) => c.ship === shipId).sort((a, b) => a.days - b.days)
}

/** 临期分级：<=7 紧急，<=30 临期 */
export function certLevel(days) {
  if (days <= 7) return { k: 'urgent', n: '7 天内到期' }
  if (days <= 30) return { k: 'near', n: '30 天内到期' }
  return { k: 'ok', n: '正常' }
}

export function shipAlerts() {
  let urgent = 0
  let near = 0
  for (const c of CERTS) {
    if (c.days <= 7) urgent++
    else if (c.days <= 30) near++
  }
  return { urgent, near, total: urgent + near }
}

/* ---------------- 船舶详情：设备 / 维护计划 / 档案 ---------------- */
function pad2(n) { return String(n).padStart(2, '0') }
function dstr(y, m, d) { return `${y}-${pad2(m)}-${pad2(d)}` }
function fmtDate(dt) { return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}` }

const DEVICE_TPL = [
  { n: '导航雷达', models: ['FURUNO 1835', 'JRC JMA-5104', 'SIMRAD NX40'] },
  { n: 'AIS 自动识别系统', models: ['SAAB R5 SUPREME', 'JHS-183', 'FURUNO FA-150'] },
  { n: 'GPS / 北斗定位仪', models: ['TRIMBLE SPS351', '新诺 XN-GPS', 'GARMIN GPSMAP 922'] },
  { n: 'VHF 甚高频电台', models: ['ICOM IC-M506', 'YAESU GX1600', '海能达 RD-620'] },
  { n: '回声测深仪', models: ['FURUNO FE-800', 'JRC JFE-680', 'HONDEX HE-761'] },
  { n: '船载视频监控', models: ['海康 DS-7804', '大华 NVR-4104', '宇视 NVR-B200'] },
  { n: '救生筏', models: ['HFT-25', 'QJF-15', 'YJ-20'] },
  { n: '消防泵', models: ['CDL 4-40', 'ISW 50-160', 'XBD 5.0/20'] }
]

/** 船舶设备清单（确定性生成，6~8 台） */
export function shipDevices(shipId) {
  const h = hashStr(shipId + 'dev')
  const count = 6 + (h % 3)
  return DEVICE_TPL.slice(0, count).map((t, i) => {
    const hh = hashStr(shipId + 'dev' + i)
    const year = 2018 + (hh % 6)
    const status = hh % 11 === 0 ? '待检修' : hh % 17 === 0 ? '已更换' : '正常'
    return {
      name: t.n,
      model: t.models[hh % t.models.length],
      install: dstr(year, 1 + (hh % 12), 1 + ((hh >> 2) % 28)),
      status
    }
  })
}

const MNT_TPL = [
  { n: '船体及甲板保养', cycle: '季度', interval: 90 },
  { n: '主机与推进系统保养', cycle: '半年', interval: 180 },
  { n: '消防设备检查', cycle: '月度', interval: 30 },
  { n: '救生设备检验', cycle: '年度', interval: 365 },
  { n: '通信导航设备检查', cycle: '季度', interval: 90 },
  { n: '船舶证书年检', cycle: '年度', interval: 365 }
]

/** 维护计划（确定性生成） */
export function shipMaintenance(shipId) {
  const base = new Date(TODAY + 'T00:00:00')
  return MNT_TPL.map((t, i) => {
    const hh = hashStr(shipId + 'mnt' + i)
    const daysAgo = 3 + (hh % Math.round(t.interval * 1.18))
    const last = new Date(base.getTime() - daysAgo * 86400000)
    const next = new Date(last.getTime() + t.interval * 86400000)
    const daysLeft = Math.round((next - base) / 86400000)
    const status = daysLeft < 0 ? '已到期' : daysLeft <= 30 ? '即将到期' : '正常'
    return {
      name: t.n,
      cycle: t.cycle,
      last: fmtDate(last),
      next: fmtDate(next),
      daysLeft,
      status
    }
  })
}

const ARCH_TPL = [
  { n: '船舶检验证书', type: '证书', size: 2100000 },
  { n: '船舶所有权登记证书', type: '证书', size: 1800000 },
  { n: '船舶国籍证书', type: '证书', size: 1500000 },
  { n: '船检图纸（总布置图）', type: '图纸', size: 4200000 },
  { n: '船舶照片', type: '影像', size: 1200000 },
  { n: '船舶移交验收报告', type: '报告', size: 3600000 }
]

/** 档案管理清单（确定性生成） */
export function shipArchives(shipId) {
  return ARCH_TPL.map((t, i) => {
    const hh = hashStr(shipId + 'arch' + i)
    const year = 2019 + (hh % 5)
    return {
      name: `${t.n}.pdf`,
      type: t.type,
      date: dstr(year, 1 + (hh % 12), 1 + ((hh >> 2) % 28)),
      size: t.size + (hh % 500) * 100
    }
  })
}

/* ---------------- 用船申请 ---------------- */
/** 用船申请（按客户提供的实际记录整理） */
export const APPLICATIONS = [
  { id: '2025-001-2', team: '吴淞监测中队', owner: '石冰', ship: '沪水文001', start: '2025-07-10', fromPort: '陈家镇', crew: 4, toPort: '陈家镇', reason: '水质采样', status: '审批中' },
  { id: '2025-304-2', team: '松浦监测中队', owner: '马嘉忆', ship: '沪水文304', start: '2025-05-25', fromPort: '松浦大桥', crew: 4, toPort: '松浦大桥', reason: '流量比测', status: '已完成' },
  { id: '2025-102-3', team: '松浦监测中队', owner: '戚浩强', ship: '沪水文102', start: '2025-05-24', fromPort: '松浦大桥', crew: 2, toPort: '松浦大桥', reason: '水质在线系统维护', status: '已完成' },
  { id: '2025-304-3', team: '松浦监测中队', owner: '马嘉忆', ship: '沪水文304', start: '2025-05-22', fromPort: '松浦大桥', crew: 4, toPort: '松浦大桥', reason: '流量比测', status: '已完成' },
  { id: '2025-102-4', team: '站网管理科', owner: '徐洪海', ship: '沪水文102', start: '2025-05-16', fromPort: '松浦大桥水文站', crew: 10, toPort: '松浦大桥水文站', reason: '市局领导巡查黄浦江防汛能力提升工程', status: '已完成' },
  { id: '2025-102-2', team: '松浦监测中队', owner: '戚浩强', ship: '沪水文102', start: '2025-05-12', fromPort: '松浦大桥', crew: 2, toPort: '松浦大桥', reason: '国家重点站水质采样', status: '已完成' },
  { id: '2025-102-1', team: '松浦监测中队', owner: '戚浩强', ship: '沪水文102', start: '2025-04-28', fromPort: '松浦大桥', crew: 2, toPort: '松浦大桥', reason: '水质在线系统维护', status: '已完成' },
  { id: '2025-102-5', team: '松浦监测中队', owner: '戚浩强', ship: '沪水文102', start: '2025-04-19', fromPort: '松浦大桥', crew: 2, toPort: '松浦大桥', reason: '水质在线系统维护', status: '已完成' },
  { id: '2025-102-6', team: '松浦监测中队', owner: '戚浩强', ship: '沪水文102', start: '2025-04-16', fromPort: '松浦大桥', crew: 2, toPort: '松浦大桥', reason: '水质在线系统维护', status: '已完成' },
  { id: '2025-102-7', team: '松浦监测中队', owner: '戚浩强', ship: '沪水文102', start: '2025-04-13', fromPort: '松浦大桥', crew: 2, toPort: '松浦大桥', reason: '水质在线系统维护', status: '已完成' }
].map((a) => ({
  ...a,
  hours: 4 + (hashStr(a.id) % 6),
  month: Number(a.start.slice(5, 7))
}))

export function shipStats(rows) {
  const byMonth = []
  for (let m = 1; m <= 12; m++) {
    const list = rows.filter((a) => a.month === m)
    byMonth.push({ name: `${m}月`, times: list.length, hours: list.reduce((a, b) => a + (b.hours || 0), 0) })
  }
  const teams = Array.from(new Set([...SHIPS.map((s) => s.team), ...rows.map((a) => a.team)]))
  const byTeam = teams.map((t) => {
    const list = rows.filter((a) => a.team === t)
    return {
      team: t,
      times: list.length,
      hours: list.reduce((a, b) => a + b.hours, 0),
      done: list.filter((a) => a.status === '已完成').length
    }
  })
  return {
    byMonth,
    byTeam,
    total: rows.length,
    hours: rows.reduce((a, b) => a + b.hours, 0),
    doneRate: rows.length ? ((rows.filter((a) => a.status === '已完成').length / rows.length) * 100).toFixed(1) : '0.0'
  }
}
