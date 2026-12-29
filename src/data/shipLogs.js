/**
 * 船舶航行记录 / 维修台账 / 用油台账 演示数据
 * 字段与格式参照 2025 年度船舶航行记录表、船舶维修台账、
 * 水文站船艇设备维护保养备忘录、船用油卡使用统计表整理。
 */

let _seed = 20250101
function rnd() {
  _seed = (_seed * 1103515245 + 12345) & 0x7fffffff
  return _seed / 0x7fffffff
}
function pick(arr) { return arr[Math.floor(rnd() * arr.length)] }
function pad2(n) { return String(n).padStart(2, '0') }

export const RECORDER = '张明席'

/** 船名 -> 起始月份与上月结转油量（升） */
const SHIP_PLAN = {
  沪水文102: { startMonth: 1, opening: 3505 },
  沪水文304: { startMonth: 5, opening: 150 }
}

const TASKS_102 = [
  { task: '渡中站维护', type: '航行', route: '松浦站 — 渡中站 — 松浦站', h: [5, 5.5, 6], km: 120, oil: [300, 350, 400] },
  { task: '黄浦江采水样', type: '航行', route: '松浦站 — 吴淞口 — 松浦站', h: [9.5, 10, 10.5], km: 170, oil: [300, 350] },
  { task: '淀山湖采水样', type: '航行', route: '松浦站 — 环淀山湖 — 松浦站', h: [8, 8.5, 9], km: 160, oil: [300, 350] },
  { task: '松浦站对岸比测', type: '航行', route: '松浦站 — 对岸 — 松浦站', h: [2.5, 3], km: 25, oil: [20] }
]

const TASKS_304 = [
  { task: '渡中站维护', type: '航行', route: '松浦站 — 渡中站 — 松浦站', h: [6], km: 120, oil: [120, 130, 150] },
  { task: '淀山湖采水样', type: '航行', route: '松浦站 — 环淀山湖 — 松浦站', h: [8, 8.5], km: 160, oil: [150, 170] },
  { task: '松浦大桥比测', type: '航行', route: '黄浦江西岸来回', h: [6, 9], km: 110, oil: [60, 70] },
  { task: '暖车', type: '其他', route: '松浦站', h: [0.5], km: 0, oil: [10] }
]

function makeRecord(ship, month, date, tpl, extra = {}) {
  const hours = extra.hours != null ? extra.hours : pick(tpl.h)
  const oil = extra.oil != null ? extra.oil : pick(tpl.oil)
  const km = extra.km != null ? extra.km : tpl.km
  const sH = 6
  const sh = extra.startHour != null ? extra.startHour : sH
  const start = `${pad2(sh)}:${pick(['00', '30'])}`
  const endH = Math.min(23, Math.floor(sh + hours))
  const end = `${pad2(endH)}:${hours % 1 ? '30' : '00'}`
  return {
    ship,
    date: `2025-${pad2(month)}-${pad2(date)}`,
    month,
    dept: extra.dept || '松浦站',
    task: extra.task || tpl.task,
    type: extra.type || tpl.type || '航行',
    route: extra.route || tpl.route,
    start: extra.start || start,
    end: extra.end || end,
    hours,
    km,
    oil,
    fuel: extra.fuel || 0,
    fuelDir: extra.fuelDir || '',
    remark: extra.remark || '',
    recorder: RECORDER
  }
}

function buildShipLogs(ship, cfg, taskPool) {
  const out = []
  let balance = cfg.opening
  let seq = 1

  for (let m = cfg.startMonth; m <= 12; m++) {
    const events = []
    const days = m === 1 ? [4, 7, 10, 14, 16, 20, 24, 28]
      : [3, 6, 10, 14, 17, 20, 24, 28]
    // 每月 4~7 条航行/作业记录
    const n = 4 + Math.floor(rnd() * 4)
    for (let i = 0; i < n; i++) {
      const tpl = pick(taskPool)
      const day = days[i % days.length]
      const r = makeRecord(ship, m, day, tpl)
      events.push(r)
    }

    // 102 在 9 月、12 月有吴淞站长江口四站维护
    if (ship === '沪水文102' && (m === 9 || m === 12)) {
      events.push(makeRecord(ship, m, m === 9 ? 1 : 15, {
        task: '长江口四站维护', type: '航行', route: '松浦站 — 陈家镇渔监码头 — 长江四站', h: [], km: 130, oil: []
      }, { dept: '吴淞站', hours: 9.5, oil: 500, km: 130, startHour: 7 }))
      events.push(makeRecord(ship, m, m === 9 ? 2 : 16, {
        task: '长江口四站维护', type: '航行', route: '陈家镇 — 长江四站 — 陈家镇', h: [], km: 180, oil: []
      }, { dept: '吴淞站', hours: 9, oil: 500, km: 180, startHour: 8 }))
    }

    // 304 在 5 月有驻厂试航与拖船回松浦
    if (ship === '沪水文304' && m === 5) {
      events.push(makeRecord(ship, m, 3, {
        task: '驻厂试航', type: '维修', route: '船厂附近', h: [], km: 40, oil: []
      }, { hours: 3, oil: 100, km: 40, startHour: 8, end: '11:00', start: '08:00' }))
      events.push(makeRecord(ship, m, 12, {
        task: '船舶返回松浦站', type: '维修', route: '嘉兴锦佳船厂 — 松浦站', h: [], km: 60, oil: []
      }, { hours: 3, oil: 100, km: 60, startHour: 12, start: '12:00', end: '15:00' }))
    }

    events.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))

    // 油量结转与加油/转驳：边模拟余额边插入加油行，保证油量不穿底
    let idx = 0
    let bal = balance
    while (idx < events.length) {
      const curEv = events[idx]
      const needFuel = bal - curEv.oil < 20
      const routineFuel = idx > 0 && idx % 3 === 0 && bal < 900
      if (needFuel || routineFuel) {
        let fuelDelta, dir, remark, task, route, dept, hours, km, start, end
        if (ship === '沪水文102') {
          if (!needFuel && rnd() <= 0.4) {
            // 转驳给 304
            fuelDelta = -100
            dir = '转出'; task = '转驳304备用油'; route = '松浦站'
            dept = '松浦站'; hours = 0.5; km = 0; start = '09:00'; end = '09:30'; remark = '转驳304油'
          } else {
            // 加油站加注（有里程）
            fuelDelta = 1700 + Math.floor(rnd() * 3) * 100
            dir = '加油'; task = '岗行加油站加油'; route = '松浦站 — 闵行加油站 — 松浦站'
            dept = '松浦站'; hours = 1.5; km = 30; start = '13:30'; end = '15:00'; remark = '加油'
          }
        } else {
          const isFrom102 = !needFuel && rnd() > 0.35
          fuelDelta = isFrom102 ? 100 : 300
          if (needFuel && bal < 300) fuelDelta = 300
          dir = isFrom102 ? '转入' : '加油'
          task = isFrom102 ? '102轮驳加油' : '船厂加油'
          route = isFrom102 ? '松浦站' : '船厂附近'
          dept = '松浦站'; hours = 0.5; km = 0; start = '09:00'; end = '09:30'
          remark = isFrom102 ? '102轮驳' : '船厂加油'
        }
        events.splice(idx, 0, {
          ship, date: curEv.date, month: m, dept, task, type: '加油',
          route, start, end, hours, km, oil: 0, fuel: Math.abs(fuelDelta),
          fuelDir: dir, fuelDelta, remark, recorder: RECORDER
        })
        bal = Math.round((bal + fuelDelta) * 100) / 100
        idx++
      }
      const ev = events[idx]
      ev.fuelDelta = ev.fuelDir === '转出' ? -ev.fuel : (ev.fuel || 0)
      bal = Math.round((bal + ev.fuelDelta - ev.oil) * 100) / 100
      idx++
    }

    // 逐行计算剩余油量（从上月结转开始）
    for (const r of events) {
      if (r.fuelDelta == null) {
        r.fuelDelta = r.fuelDir === '转出' ? -r.fuel : (r.fuel || 0)
      }
      balance = Math.round((balance + r.fuelDelta - r.oil) * 100) / 100
      r.remain = balance
      r.id = `${ship}-${m}-${seq++}`
    }
    out.push(...events)
  }
  return out
}

export const SHIP_LOGS = [
  ...buildShipLogs('沪水文102', SHIP_PLAN['沪水文102'], TASKS_102),
  ...buildShipLogs('沪水文304', SHIP_PLAN['沪水文304'], TASKS_304)
]

/** 每月期初结转油量（首月用 SHIP_PLAN.opening，之后取上月最后一条的剩余油量） */
export function openingBalance(ship, month, list = SHIP_LOGS) {
  const plan = SHIP_PLAN[ship]
  if (!plan || month < plan.startMonth) return 0
  const prev = list
    .filter((r) => r.ship === ship && r.month < month)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  if (!prev.length) return plan.opening
  return prev[prev.length - 1].remain
}

export function logsOfMonth(ship, month, list = SHIP_LOGS) {
  const rows = list
    .filter((r) => r.ship === ship && r.month === month)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const opening = openingBalance(ship, month, list)
  const sum = (k) => Math.round(rows.reduce((a, b) => a + (Number(b[k]) || 0), 0) * 100) / 100
  return {
    rows,
    opening,
    totals: {
      hours: sum('hours'),
      km: sum('km'),
      oil: sum('oil'),
      fuel: Math.round(rows.reduce((a, b) => a + Math.abs(b.fuel || 0), 0)),
      remain: rows.length ? rows[rows.length - 1].remain : opening
    }
  }
}

/* ---------------- 船舶维修台账 ---------------- */
export const REPAIR_ROWS = [
  { id: 'rp1', date: '2025-03-12', dept: '吴淞监测中队', ship: '沪水文304', content: '空调', mode: '修理', reason: '空调制冷效果差，检修压缩机及管路', supplier: '锦佳船厂', cost: 1200, remark: '' },
  { id: 'rp2', date: '2025-05-18', dept: '松浦监测中队', ship: '沪水文102', content: '电池', mode: '更换', reason: '电瓶老化无法启动，更换蓄电池 2 只', supplier: '沪航机电', cost: 860, remark: '' },
  { id: 'rp3', date: '2025-06-09', dept: '站网管理科', ship: '沪水文001', content: '发动机', mode: '保养', reason: '主机 500 小时例行保养，更换机油、滤芯', supplier: '河柴授权服务商', cost: 6800, remark: '' },
  { id: 'rp4', date: '2025-09-20', dept: '松浦监测中队', ship: '上水文囤1', content: '船体', mode: '改造', reason: '甲板护栏加装及除锈涂装', supplier: '锦佳船厂', cost: 26000, remark: '' },
  { id: 'rp5', date: '2025-08-04', dept: '松浦监测中队', ship: '沪水文304', content: '外挂机', mode: '修理', reason: '外挂机故障，送厂检修', supplier: '锦佳船厂', cost: 3200, remark: '拖回松浦' },
  { id: 'rp6', date: '2025-10-16', dept: '松浦监测中队', ship: '沪水文304', content: '主机', mode: '保养', reason: '更换机油、齿轮箱油', supplier: '玉柴授权服务商', cost: 1800, remark: '' }
]

/* ---------------- 用油台账（一船一卡） ---------------- */
export const FUEL_CARDS = [
  { cardNo: '1000113100008310496', ship: '沪水文102', bank: '工商银行', status: '正常' },
  { cardNo: '1000113100008310497', ship: '沪水文304', bank: '工商银行', status: '正常' },
  { cardNo: '1000113100008310498', ship: '沪水文001', bank: '工商银行', status: '正常' },
  { cardNo: '1000113100008310499', ship: '上水文囤1', bank: '工商银行', status: '正常' }
]
export const FUEL_CARD = FUEL_CARDS[0]
const CARD_OF_SHIP = Object.fromEntries(FUEL_CARDS.map((c) => [c.ship, c.cardNo]))
export const FUEL_ROWS = [
  { id: 'fl1', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2025-12-17', summary: '上期余额', liters: 2702.71, amount: 15000, recharge: 0, balance: 197000 },
  { id: 'fl2', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-02-05', summary: '加油', liters: 2655, amount: 15000, recharge: 0, balance: 182000 },
  { id: 'fl3', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-04-15', summary: '加油', liters: 1328, amount: 10000, recharge: 0, balance: 172000 },
  { id: 'fl4', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-04-17', summary: '加油', liters: 1328, amount: 10000, recharge: 0, balance: 162000 },
  { id: 'fl5', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-05-21', summary: '加油', liters: 3012, amount: 20000, recharge: 0, balance: 142000 },
  { id: 'fl6', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-08-06', summary: '加油', liters: 3067, amount: 20000, recharge: 0, balance: 122000 },
  { id: 'fl7', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-10-02', summary: '加油', liters: 3465, amount: 28000, recharge: 0, balance: 94000 },
  { id: 'fl8', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-10-31', summary: '沪水文304加油', liters: 300, amount: 2571, recharge: 0, balance: 91429 },
  { id: 'fl9', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-11-10', summary: '加油', liters: 2500, amount: 21429, recharge: 0, balance: 70000 },
  { id: 'fl10', cardNo: CARD_OF_SHIP['沪水文102'], ship: '沪水文102', date: '2026-12-13', summary: '加油', liters: 267, amount: 20000, recharge: 0, balance: 50000 },
  { id: 'fl11', cardNo: CARD_OF_SHIP['沪水文304'], ship: '沪水文304', date: '2025-12-20', summary: '上期余额', liters: 0, amount: 0, recharge: 0, balance: 28000 },
  { id: 'fl12', cardNo: CARD_OF_SHIP['沪水文304'], ship: '沪水文304', date: '2026-06-18', summary: '加油', liters: 680, amount: 5400, recharge: 0, balance: 22600 },
  { id: 'fl13', cardNo: CARD_OF_SHIP['沪水文001'], ship: '沪水文001', date: '2025-12-22', summary: '上期余额', liters: 0, amount: 0, recharge: 0, balance: 65000 },
  { id: 'fl14', cardNo: CARD_OF_SHIP['沪水文001'], ship: '沪水文001', date: '2026-07-09', summary: '加油', liters: 1850, amount: 14200, recharge: 0, balance: 50800 },
  { id: 'fl15', cardNo: CARD_OF_SHIP['上水文囤1'], ship: '上水文囤1', date: '2025-12-15', summary: '上期余额', liters: 0, amount: 0, recharge: 0, balance: 12000 },
  { id: 'fl16', cardNo: CARD_OF_SHIP['上水文囤1'], ship: '上水文囤1', date: '2026-05-11', summary: '加油', liters: 420, amount: 3300, recharge: 0, balance: 8700 }
]
