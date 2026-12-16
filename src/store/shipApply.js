import { ref } from 'vue'
import { APPLICATIONS } from '@/data/ships'

const KEY = 'shsw-ship-apply-v2'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) {
    /* 忽略损坏的本地数据，回落到预置申请 */
  }
  return APPLICATIONS.map((a) => ({ ...a }))
}

const list = ref(load())

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.value))
  } catch (e) {
    /* 演示环境忽略配额异常 */
  }
}

/** 新建用船申请（新增后状态为 审批中） */
export function addApplication(a) {
  const now = new Date()
  const item = {
    id: a.id,
    team: a.team,
    owner: a.owner,
    ship: a.ship,
    start: a.start,
    fromPort: a.fromPort,
    crew: a.crew,
    toPort: a.toPort,
    reason: a.reason,
    status: '审批中',
    hours: a.hours != null ? a.hours : 4,
    month: Number((a.start || '').slice(5, 7)) || now.getMonth() + 1
  }
  list.value.unshift(item)
  save()
  return item
}

/** 审批：passed = true 通过，false 驳回 */
export function reviewApplication(id, passed) {
  const o = list.value.find((a) => a.id === id)
  if (!o) return
  o.status = passed ? '已审批' : '已驳回'
  save()
}

export function useShipApply() {
  return { list, addApplication, reviewApplication }
}
