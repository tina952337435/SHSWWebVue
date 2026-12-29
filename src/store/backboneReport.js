/**
 * 骨干河湖水质分析报告 · 记录表（demo，存 localStorage）
 * 只存年月与保存时间；报告预览使用 public/templates 下的模板 PDF。
 */
import { ref } from 'vue'

const KEY = 'shsw-backbone-report-v1'
const pad = (n) => String(n).padStart(2, '0')

function preset() {
  const out = []
  let y = 2026
  let m = 9
  for (let i = 0; i < 6; i++) {
    const ny = m === 12 ? y + 1 : y
    const nm = m === 12 ? 1 : m + 1
    out.push({ id: `${y}-${pad(m)}`, year: y, month: m, savedAt: `${ny}-${pad(nm)}-05 09:30` })
    m -= 1
    if (m === 0) { m = 12; y -= 1 }
  }
  return out
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (e) { /* 忽略损坏数据 */ }
  return preset()
}

export const backboneReports = ref(load())

function persist() { localStorage.setItem(KEY, JSON.stringify(backboneReports.value)) }

function now() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 保存（同年月重复保存即更新保存时间） */
export function saveBackboneReport(year, month) {
  const id = `${year}-${pad(month)}`
  const exist = backboneReports.value.find((r) => r.id === id)
  if (exist) {
    exist.savedAt = now()
  } else {
    backboneReports.value = [{ id, year, month, savedAt: now() }, ...backboneReports.value]
  }
  backboneReports.value.sort((a, b) => b.id.localeCompare(a.id))
  persist()
  return { created: !exist }
}

export function removeBackboneReport(id) {
  backboneReports.value = backboneReports.value.filter((r) => r.id !== id)
  persist()
}
