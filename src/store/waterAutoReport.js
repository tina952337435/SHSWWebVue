/**
 * 水质自动监测月报 · 记录表（demo，存 localStorage）
 * 只存年月与保存时间，纸面内容按年月确定性再生成，避免数据重复存储。
 */
import { ref } from 'vue'

const KEY = 'shsw-water-auto-report-v2'
const pad = (n) => String(n).padStart(2, '0')

/** 预置近 18 期（2025-04 ~ 2026-09），保存时间落在次月 5—8 日 */
function preset() {
  const out = []
  let y = 2026
  let m = 9
  for (let i = 0; i < 18; i++) {
    const ny = m === 12 ? y + 1 : y
    const nm = m === 12 ? 1 : m + 1
    const day = 5 + (i % 4)
    out.push({
      id: `${y}-${pad(m)}`,
      year: y,
      month: m,
      savedAt: `${ny}-${pad(nm)}-${pad(day)} ${pad(8 + (i % 3))}:${pad((i * 17) % 60)}`
    })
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

export const records = ref(load())

function persist() {
  localStorage.setItem(KEY, JSON.stringify(records.value))
}

function now() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 保存（同年月重复保存即更新保存时间），返回 created 表示是否新建 */
export function saveRecord(year, month) {
  const id = `${year}-${pad(month)}`
  const exist = records.value.find((r) => r.id === id)
  if (exist) {
    exist.savedAt = now()
  } else {
    records.value = [{ id, year, month, savedAt: now() }, ...records.value]
  }
  records.value.sort((a, b) => b.id.localeCompare(a.id))
  persist()
  return { created: !exist }
}

export function removeRecord(id) {
  records.value = records.value.filter((r) => r.id !== id)
  persist()
}
