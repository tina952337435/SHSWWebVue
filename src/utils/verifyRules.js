/**
 * 水质数据审核 —— 校验规则（上下限等阈值）公共读取
 * 配置由「数据审查 → 校验规则」页维护，存 localStorage：key = `${站码}|${指标k}`
 */
import { GB3838_RIVER } from '@/data/waterQuality'

export const RULES_KEY = 'shsw-water-verify-rules-v1'

/** 默认阈值（按 GB3838 河道限值预填上限/下限） */
export function defaultCfg(p) {
  const base = {
    timeout: null, freq: null, deltaTime: null, deltaVal: null, deltaPct: null,
    upper: null, lower: null, delay: null,
    nochangeTime: null, nochangeVal: null, trendTime: null, trendVal: null, silent: null
  }
  if (p.k === 'ph') return { ...base, upper: 9, lower: 6 }
  const spec = GB3838_RIVER[p.k]
  if (spec) {
    if (spec.dir === 'high') return { ...base, upper: 13, lower: spec.limits[4] }
    return { ...base, upper: spec.limits[4], lower: spec.limits[0] }
  }
  return base
}

export function loadSavedRules() {
  try {
    const raw = localStorage.getItem(RULES_KEY)
    if (raw) return JSON.parse(raw) || {}
  } catch (e) { /* ignore */ }
  return {}
}

/** 某站某指标生效的阈值（保存值覆盖默认值） */
export function ruleOf(saved, code, p) {
  return { ...defaultCfg(p), ...((saved && saved[`${code}|${p.k}`]) || {}) }
}

/** 是否越界：超上限或低于下限返回 true */
export function isOutOfRange(val, rule) {
  if (val == null || val === '') return false
  if (rule.upper != null && val > rule.upper) return true
  if (rule.lower != null && val < rule.lower) return true
  return false
}
