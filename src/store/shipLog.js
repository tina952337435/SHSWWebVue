import { ref } from 'vue'
import { SHIP_LOGS, REPAIR_ROWS, FUEL_ROWS } from '@/data/shipLogs'

const KEY = 'shsw-ship-log-v1'
const RKEY = 'shsw-ship-repair-v1'
const FKEY = 'shsw-ship-fuel-v2'

function load(key, seed) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    /* 演示环境忽略损坏数据 */
  }
  return seed.map((r) => ({ ...r }))
}
function save(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch (e) {
    /* 忽略配额异常 */
  }
}

export const shipLogs = ref(load(KEY, SHIP_LOGS))
export const repairRows = ref(load(RKEY, REPAIR_ROWS))
export const fuelRows = ref(load(FKEY, FUEL_ROWS))

function nextId(prefix) {
  return `${prefix}${Date.now()}`
}

/** 新增航行/加油登记：自动计算本月剩余油量 */
export function addShipLog(rec) {
  const month = Number(rec.date.slice(5, 7))
  const same = shipLogs.value
    .filter((r) => r.ship === rec.ship && r.month === month)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  // 本月该日期之前/之后的续算
  const item = { ...rec, month, id: nextId('lg') }
  const signed = (item.fuel || 0) * (item.fuelDir === '转出' ? -1 : 1)
  item.fuelDelta = signed
  if (rec.remain == null) {
    const prev = same.filter((r) => (r.date + r.start) <= (item.date + item.start))
    const base = prev.length
      ? prev[prev.length - 1].remain
      : (same.length ? same[0].remain - (same[0].fuelDelta || 0) + (same[0].oil || 0) : 0)
    item.remain = Math.round((base + signed - (item.oil || 0)) * 100) / 100
  }
  shipLogs.value.push(item)
  // 重算当月后续行的剩余油量
  const ordered = shipLogs.value
    .filter((r) => r.ship === rec.ship && r.month === month)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  let base = ordered[0].remain - (ordered[0].fuelDelta || 0) + (ordered[0].oil || 0)
  for (const r of ordered) {
    base = Math.round((base + (r.fuelDelta || 0) - (r.oil || 0)) * 100) / 100
    r.remain = base
  }
  save(KEY, shipLogs.value)
  return item
}

export function removeShipLog(id) {
  shipLogs.value = shipLogs.value.filter((r) => r.id !== id)
  save(KEY, shipLogs.value)
}

export function addRepair(row) {
  repairRows.value.unshift({ ...row, id: nextId('rp') })
  save(RKEY, repairRows.value)
}
export function removeRepair(id) {
  repairRows.value = repairRows.value.filter((r) => r.id !== id)
  save(RKEY, repairRows.value)
}

export function addFuel(row) {
  const cardRows = fuelRows.value
    .filter((r) => r.cardNo === row.cardNo)
    .sort((a, b) => a.date.localeCompare(b.date))
  // 期初余额 = 第一条流水的余额 + 支出 - 充值
  const first = cardRows[0]
  const start = first ? Math.round((first.balance + (Number(first.amount) || 0) - (Number(first.recharge) || 0)) * 100) / 100 : 0
  fuelRows.value.push({ ...row, id: nextId('fl') })
  const all = fuelRows.value
    .filter((r) => r.cardNo === row.cardNo)
    .sort((a, b) => a.date.localeCompare(b.date))
  let bal = start
  for (const r of all) {
    bal = Math.round((bal - (Number(r.amount) || 0) + (Number(r.recharge) || 0)) * 100) / 100
    r.balance = bal
  }
  save(FKEY, fuelRows.value)
}
