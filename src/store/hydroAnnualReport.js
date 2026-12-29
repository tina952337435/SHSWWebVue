/**
 * 生态流量(水位)管理 —— 水文年度报告记录（demo 用本地存储模拟后台记录表）
 */
import { ref } from 'vue'

const KEY = 'shsw-hydro-annual-reports-v1'
const pad = (n) => String(n).padStart(2, '0')

function now() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function makeRecord(year, savedAt) {
  return {
    id: `annual-${year}`,
    year,
    period: `${year}年`,
    name: `上海市水文年度报告（${year}年）`,
    issue: `沪水文·年度报告〔${year}〕`,
    savedAt
  }
}

function seed() {
  return [
    makeRecord(2024, '2025-03-18 10:20'),
    makeRecord(2023, '2024-03-15 09:40'),
    makeRecord(2022, '2023-03-16 14:10')
  ]
}

const sortList = (list) => list.sort((a, b) => b.year - a.year)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const list = JSON.parse(raw)
      if (Array.isArray(list) && list.length) return sortList(list)
    }
  } catch (e) { /* 忽略损坏数据 */ }
  const list = sortList(seed())
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch (e) { /* 忽略 */ }
  return list
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(hydroAnnualReports.value)) } catch (e) { /* 忽略 */ }
}

export const hydroAnnualReports = ref(load())

/** 添加/覆盖某年度记录 */
export function saveHydroAnnualReport(year) {
  const rec = makeRecord(year, now())
  const i = hydroAnnualReports.value.findIndex((r) => r.id === rec.id)
  const created = i === -1
  if (created) hydroAnnualReports.value.unshift(rec)
  else hydroAnnualReports.value.splice(i, 1, rec)
  sortList(hydroAnnualReports.value)
  persist()
  return { created, record: rec }
}

export function removeHydroAnnualReport(id) {
  hydroAnnualReports.value = hydroAnnualReports.value.filter((r) => r.id !== id)
  persist()
}
