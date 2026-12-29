<template>
  <div class="vr">
    <!-- 左：测站树 -->
    <aside class="vr-side">
      <div class="vr-side-hd">测站选择</div>
      <div class="vr-search">
        <input v-model="kw" type="text" placeholder="请输入内容" />
        <span class="ico">🔍</span>
      </div>
      <div class="vr-tree">
        <div v-for="g in tree" :key="g.group">
          <div class="vr-g" @click="openGroups[g.group] = openGroups[g.group] === false">
            <span class="ar">{{ openGroups[g.group] === false ? '▸' : '▾' }}</span>
            <i class="ic"></i>{{ g.group }}
          </div>
          <template v-if="openGroups[g.group] !== false">
            <div v-for="u in g.units" :key="u.unit">
              <div class="vr-u" @click="openUnits[u.unit] = openUnits[u.unit] === false">
                <span class="ar">{{ openUnits[u.unit] === false ? '▸' : '▾' }}</span>
                <i class="ic"></i>{{ u.unit }}
              </div>
              <div v-show="openUnits[u.unit] !== false">
                <div
                  v-for="s in u.stations"
                  :key="s.code"
                  class="vr-s"
                  :class="{ on: curCode === s.code }"
                  @click="pickStation(s.code)"
                >{{ s.nm }}</div>
              </div>
            </div>
          </template>
        </div>
      </div>
      <div class="vr-clear"><button type="button" @click="clearStation">清空</button></div>
    </aside>

    <!-- 右：校验规则表 -->
    <section class="vr-main">
      <div class="vr-scroll">
        <table class="dt vr-tbl">
          <thead>
            <tr>
              <th rowspan="2" style="width:118px">测站名称</th>
              <th rowspan="2" style="width:118px">监测项名称</th>
              <th colspan="2">缺数</th>
              <th colspan="3">变幅</th>
              <th colspan="2">越界</th>
              <th>延迟</th>
              <th colspan="2">无变化</th>
              <th colspan="2">趋势</th>
              <th>静默期</th>
              <th rowspan="2" style="width:110px">操作</th>
            </tr>
            <tr>
              <th>超时报警/分</th>
              <th>来数频次</th>
              <th>时间/分</th>
              <th>值</th>
              <th>百分比</th>
              <th>上限</th>
              <th>下限</th>
              <th>时间/分</th>
              <th>时间/分</th>
              <th>值</th>
              <th>时间/分</th>
              <th>值</th>
              <th>时间/时</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in pageRows" :key="r.key">
              <td class="nm">{{ r.st.nm }}</td>
              <td>{{ r.p.n }}</td>
              <td>{{ show(r.cfg.timeout) }}</td>
              <td>{{ show(r.cfg.freq) }}</td>
              <td>{{ show(r.cfg.deltaTime) }}</td>
              <td>{{ show(r.cfg.deltaVal) }}</td>
              <td>{{ show(r.cfg.deltaPct, '%') }}</td>
              <td class="up">
                <input
                  v-if="editing === r.key"
                  v-model.number="editForm.upper"
                  class="cell-in"
                  type="number"
                  step="any"
                />
                <template v-else>{{ show(r.cfg.upper) }}</template>
              </td>
              <td class="down">
                <input
                  v-if="editing === r.key"
                  v-model.number="editForm.lower"
                  class="cell-in"
                  type="number"
                  step="any"
                />
                <template v-else>{{ show(r.cfg.lower) }}</template>
              </td>
              <td>{{ show(r.cfg.delay) }}</td>
              <td>{{ show(r.cfg.nochangeTime) }}</td>
              <td>{{ show(r.cfg.nochangeVal) }}</td>
              <td>{{ show(r.cfg.trendTime) }}</td>
              <td>{{ show(r.cfg.trendVal) }}</td>
              <td>{{ show(r.cfg.silent) }}</td>
              <td>
                <template v-if="editing === r.key">
                  <span class="op save" @click="saveCfg(r)">保存</span>
                  <span class="op cancel" @click="cancelEdit">取消</span>
                </template>
                <template v-else>
                  <span class="op" @click="startEdit(r)">配置</span>
                  <span class="op" @click="openHist(r)">历史</span>
                </template>
              </td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="16" class="empty">无符合条件的数据</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="vr-page">
        <span class="cnt">共 {{ rows.length }} 条</span>
        <button class="pg" type="button" :disabled="page === 1" @click="page--">‹</button>
        <span v-for="p in pageList" :key="p" class="pn" :class="{ on: p === page }" @click="page = p">{{ p }}</span>
        <button class="pg" type="button" :disabled="page === pages" @click="page++">›</button>
      </div>
    </section>

    <!-- 历史弹窗：修改日志流程树（弹窗样式同地图站点弹窗：蓝渐变标题栏 + 圆形关闭），固定宽高 -->
    <div v-if="hist.open" class="pop-mask" @click.self="hist.open = false">
      <div class="pop">
        <div class="pop-hd">
          <div class="pop-title"><b>修改日志</b><span>{{ hist.title }}</span></div>
          <button class="pop-x" type="button" title="关闭" @click="hist.open = false">×</button>
        </div>
        <div class="pop-body">
          <div v-if="!hist.rows.length" class="hist-empty">暂无修改记录</div>
          <div v-else class="timeline">
            <div v-for="(h0, i) in hist.rows" :key="i" class="tl-item">
              <span class="tl-dot"></span>
              <div class="tl-card">
                <div class="tl-hd">
                  <b>{{ h0.by }}</b>
                  <span class="tl-tag" v-if="i === 0">当前</span>
                  <span class="tl-time">{{ h0.t }}</span>
                </div>
                <template v-if="diffOf(i).length">
                  <div v-for="(d, j) in diffOf(i)" :key="j" class="tl-ch">
                    <span class="tl-f">{{ d.label }}</span>
                    <span class="tl-before">{{ d.from }}</span>
                    <span class="tl-arrow">→</span>
                    <span class="tl-after">{{ d.to }}</span>
                  </div>
                </template>
                <div v-else class="tl-ch muted">初始配置：{{ initText(i) || '全部为空' }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { WQ_STATIONS, WQ_PARAMS, GB3838_RIVER } from '@/data/waterQuality'
import { unitTreeOf } from '@/store/waterAudit'

const KEY = 'shsw-water-verify-rules-v1'
const LOG_KEY = 'shsw-water-verify-rules-log-v1'

/* ============ 默认上下限（按 GB3838 河道限值） ============ */
function defaultCfg(p) {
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

function loadJSON(key, def) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch (e) { /* ignore */ }
  return def
}

/** 已保存的配置：key = `${code}|${param}` */
const saved = ref(loadJSON(KEY, {}))
/** 用户新保存产生的历史快照（预置历史由 presetLogs 生成，保证每次打开都有内容） */
const logs = ref(loadJSON(LOG_KEY, {}))

watch([saved, logs], () => {
  localStorage.setItem(KEY, JSON.stringify(saved.value))
  localStorage.setItem(LOG_KEY, JSON.stringify(logs.value))
}, { deep: true })

/* ============ 预置历史（确定性生成，演示用） ============ */
const OPERATORS = ['卿光胜', 'qingguangsheng', '张伟', '王敏', '李强', '周洋']
function hstr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h)
}
const r2 = (v) => Math.round(v * 100) / 100

/** 某站某指标的历史快照（最新一条=当前默认配置） */
function presetLogs(key, st, p) {
  const def = defaultCfg(p)
  const h = hstr(key)
  const n = 2 + (h % 2) // 2~3 条
  const rows = []
  for (let i = 0; i < n; i++) {
    const cfg = { ...def }
    if (i > 0) {
      // 更早的记录：上下限略有不同，部分站带缺数时间
      if (cfg.upper != null) cfg.upper = r2(cfg.upper + (i === 1 ? 0.5 : -0.3))
      if (cfg.lower != null) cfg.lower = r2(Math.max(0, cfg.lower - (i === 1 ? 0.2 : 0.1)))
      if (h % 3 === 0) cfg.timeout = i === 1 ? 700 : 720
    } else if (h % 4 === 0) {
      cfg.timeout = 700
    }
    const y = 2026 - (i === 0 ? 0 : i === 1 ? 1 : 2)
    const mo = 1 + ((h >> (i * 3 + 1)) % 12)
    const d = 1 + ((h >> (i * 3 + 4)) % 28)
    const hh = (h >> (i + 5)) % 24
    const mm = (h >> (i + 9)) % 60
    const ss = (h >> (i + 13)) % 60
    const p2 = (v) => String(v).padStart(2, '0')
    rows.push({
      by: OPERATORS[(h + i) % OPERATORS.length],
      t: `${y}-${p2(mo)}-${p2(d)} ${p2(hh)}:${p2(mm)}:${p2(ss)}`,
      cfg
    })
  }
  return rows
}

/* ============ 左侧测站树 ============ */
const kw = ref('')
const openGroups = ref({ 市水文总站: true, 区水文机构: true })
const openUnits = ref({ 吴淞监测中队: true, 松浦监测中队: true, 苏州河监测中队: true })
const curCode = ref('')

const tree = computed(() => {
  const q = kw.value.trim()
  const map = new Map()
  WQ_STATIONS.forEach((s) => {
    if (q && !(s.nm.includes(q) || s.code.includes(q))) return
    const t = unitTreeOf(s)
    if (!map.has(t.group)) map.set(t.group, new Map())
    const units = map.get(t.group)
    if (!units.has(t.unit)) units.set(t.unit, [])
    units.get(t.unit).push(s)
  })
  return [...map.entries()].map(([group, units]) => ({
    group,
    units: [...units.entries()].map(([unit, stations]) => ({ unit, stations }))
  }))
})

function pickStation(code) { curCode.value = curCode.value === code ? '' : code }
function clearStation() { curCode.value = ''; page.value = 1 }

/* ============ 规则表 ============ */
const rows = computed(() => {
  const list = curCode.value ? WQ_STATIONS.filter((s) => s.code === curCode.value) : WQ_STATIONS
  return list.flatMap((st) => WQ_PARAMS.map((p) => {
    const key = `${st.code}|${p.k}`
    const cfg = { ...defaultCfg(p), ...(saved.value[key] || {}) }
    return { key, st, p, cfg }
  }))
})

const PAGE = 15
const page = ref(1)
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE)))
const pageRows = computed(() => rows.value.slice((page.value - 1) * PAGE, page.value * PAGE))
watch([curCode], () => { page.value = 1 })
watch(pages, () => { if (page.value > pages.value) page.value = 1 })

const pageList = computed(() => {
  const out = []
  const cur2 = page.value
  const total = pages.value
  let s = Math.max(1, cur2 - 2)
  let e = Math.min(total, s + 4)
  if (e - s < 4) s = Math.max(1, e - 4)
  for (let i = s; i <= e; i++) out.push(i)
  return out
})

const show = (v, suffix = '') => (v == null || v === '' ? '--' : `${v}${suffix}`)

/* ============ 行内配置 / 历史 ============ */
const editing = ref('')
const editForm = reactive({ upper: null, lower: null })

function startEdit(r) {
  editing.value = r.key
  editForm.upper = r.cfg.upper
  editForm.lower = r.cfg.lower
}
function cancelEdit() { editing.value = '' }

function fmtVal(v) { return v == null || v === '' ? '--' : String(v) }

function saveCfg(r) {
  const k = r.key
  const before = r.cfg
  const changes = []
  if (editForm.upper !== before.upper) {
    changes.push({ label: '上限', before: fmtVal(before.upper), after: fmtVal(editForm.upper) })
  }
  if (editForm.lower !== before.lower) {
    changes.push({ label: '下限', before: fmtVal(before.lower), after: fmtVal(editForm.lower) })
  }
  const next = { ...(saved.value[k] || {}) }
  next.upper = (editForm.upper == null || editForm.upper === '') ? null : editForm.upper
  next.lower = (editForm.lower == null || editForm.lower === '') ? null : editForm.lower
  saved.value = { ...saved.value, [k]: next }

  if (changes.length) {
    const t = new Date().toLocaleString('zh-CN', { hour12: false })
    // 快照：保存后的整行配置
    const cfg = { ...defaultCfg(r.p), ...next }
    const arr = logs.value[k] ? [...logs.value[k]] : []
    arr.unshift({ by: '管理员', t, cfg })
    logs.value = { ...logs.value, [k]: arr }
  }
  editing.value = ''
  ElMessage.success(changes.length ? '校验规则已保存' : '未修改，已取消')
}

const hist = reactive({ open: false, title: '', rows: [] })
function openHist(r) {
  hist.open = true
  hist.title = `${r.st.nm} · ${r.p.n}`
  // 新保存的记录在前，后接预置历史（保证非空）
  hist.rows = [...(logs.value[r.key] || []), ...presetLogs(r.key, r.st, r.p)]
}

/* 快照字段（用于与上一条比较 / 展示初始配置） */
const HIST_FIELDS = [
  ['timeout', '缺数 时间/分'], ['deltaTime', '变幅 时间/分'], ['deltaVal', '变幅 值'], ['deltaPct', '变幅 百分比'],
  ['upper', '上限'], ['lower', '下限'], ['delay', '延迟 时间/分'],
  ['nochangeTime', '无变化 时间/分'], ['nochangeVal', '无变化 值'],
  ['trendTime', '趋势 时间/分'], ['trendVal', '趋势 值'], ['silent', '静默期 时间/时']
]

/** 第 i 条与更早一条（i+1）相比的变动；最早一条返回空数组 */
function diffOf(i) {
  const cur = hist.rows[i].cfg
  const older = hist.rows[i + 1] ? hist.rows[i + 1].cfg : null
  if (!older) return []
  return HIST_FIELDS
    .filter(([f]) => cur[f] !== older[f] && (cur[f] != null || older[f] != null))
    .map(([f, label]) => ({ label, from: fmtVal(older[f]), to: fmtVal(cur[f]) }))
}

/** 最早一条的初始配置文本 */
function initText(i) {
  const cur = hist.rows[i].cfg
  if (i !== hist.rows.length - 1) return ''
  return HIST_FIELDS
    .filter(([f]) => cur[f] != null)
    .map(([f, label]) => `${label}=${cur[f]}`)
    .join('，')
}
</script>

<style scoped>
.vr { display: flex; height: 100%; background: #f2f4f7; }

/* 左树 */
.vr-side {
  width: 272px; flex: none; background: #fff; border-right: 1px solid var(--bnd);
  display: flex; flex-direction: column;
}
.vr-side-hd { flex: none; height: 40px; display: flex; align-items: center; padding: 0 14px; font-size: 13px; font-weight: 700; color: #303133; border-bottom: 1px solid #eef2f6; }
.vr-search { flex: none; display: flex; gap: 6px; padding: 10px 12px; }
.vr-search input { flex: 1; min-width: 0; height: 30px; border: 1px solid #dcdfe6; border-radius: 3px; padding: 0 8px; font-size: 12.5px; outline: none; }
.vr-search .ico { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: 1px solid #dcdfe6; border-radius: 3px; color: #8296a8; font-size: 12px; }
.vr-tree { flex: 1; min-height: 0; overflow: auto; padding-bottom: 8px; }
.vr-g, .vr-u { display: flex; align-items: center; gap: 5px; padding: 7px 12px; font-size: 12.5px; color: #35506a; cursor: pointer; }
.vr-g { font-weight: 600; }
.vr-u { padding-left: 24px; color: #5b6b7b; }
.vr-g:hover, .vr-u:hover { background: #f5f9ff; }
.vr-s { padding: 5px 12px 5px 48px; font-size: 12.5px; color: #5b6b7b; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vr-s:hover { background: #f5f9ff; color: #017de4; }
.vr-s.on { background: #eef6fe; color: #017de4; font-weight: 600; }
.ar { width: 10px; flex: none; font-size: 10px; color: #93a4b5; }
.ic { width: 12px; height: 9px; flex: none; border-radius: 1px; background: #b9d4f2; }
.vr-clear { flex: none; padding: 10px 0 14px; text-align: center; }
.vr-clear button { height: 30px; padding: 0 22px; border: none; border-radius: 3px; background: #e5484d; color: #fff; font-size: 13px; cursor: pointer; }
.vr-clear button:hover { background: #d63d42; }

/* 右表 */
.vr-main { flex: 1; min-width: 0; display: flex; flex-direction: column; background: #fff; }
.vr-scroll { flex: 1; min-height: 0; overflow: auto; }
.vr-tbl { font-size: 12.5px; }
.vr-tbl th, .vr-tbl td { padding: 6px 8px; border-bottom: 1px solid #f2f5f9; border-right: none; white-space: nowrap; text-align: center; }
.vr-tbl thead th { position: sticky; top: 0; z-index: 2; background: #f7f9fc; color: #7b8a9b; font-weight: 600; font-size: 12px; border-bottom: 1px solid #e6ecf4; }
.vr-tbl thead tr:first-child th { top: 0; }
.vr-tbl thead tr + tr th { top: 30px; }
.vr-tbl thead tr:first-child th { height: 30px; }
.vr-tbl tbody tr:hover { background: #f7fbff; }
.vr-tbl .nm { font-weight: 600; color: #1f3145; }
.vr-tbl td.up { color: #2c5a86; font-weight: 600; }
.vr-tbl td.down { color: #2c5a86; font-weight: 600; }
.op { color: #017de4; cursor: pointer; margin: 0 6px; }
.op:hover { text-decoration: underline; }
.vr-page { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding: 8px 14px; border-top: 1px solid #ebeef5; font-size: 13px; color: #909399; }
.vr-page .cnt { margin-right: auto; }
.pg { height: 26px; min-width: 26px; border: 1px solid #d6dfe9; background: #fff; border-radius: 3px; font-size: 12px; color: #5b6b7b; cursor: pointer; }
.pg:disabled { opacity: .45; cursor: default; }
.pn { min-width: 26px; height: 26px; line-height: 26px; text-align: center; border-radius: 3px; cursor: pointer; color: #5b6b7b; }
.pn:hover { background: #f2f8ff; color: #017de4; }
.pn.on { background: #017de4; color: #fff; }

/* 行内编辑 */
.cell-in {
  width: 76px;
  height: 24px;
  border: 1px solid #017de4;
  border-radius: 3px;
  padding: 0 6px;
  font-size: 12.5px;
  color: #303133;
  text-align: center;
  outline: none;
  background: #fff;
}
.op.save { font-weight: 700; }
.op.cancel { color: #909399; }

/* 历史弹窗（同地图站点弹窗样式：蓝渐变标题栏 + 圆形关闭） */
.pop-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .3);
}
.pop {
  width: 720px;
  height: 560px;
  max-width: 96%;
  max-height: 90vh;
  background: #fff;
  border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.pop-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
  color: #fff;
  flex: none;
}
.pop-title { display: flex; align-items: baseline; gap: 10px; }
.pop-title b { font-size: 17px; font-weight: 700; color: #fff; }
.pop-title span { font-size: 12.5px; color: rgba(255, 255, 255, .82); }
.pop-x {
  width: 28px;
  height: 28px;
  padding: 0;
  flex: none;
  border: 1px solid rgba(255, 255, 255, .5);
  border-radius: 50%;
  background: rgba(255, 255, 255, .12);
  color: #fff;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.pop-x:hover { background: rgba(255, 255, 255, .28); }
.pop-body { flex: 1; min-height: 0; overflow: auto; padding: 14px 20px 18px; }

/* 修改日志流程树 */
.hist-empty { color: #93a4b5; font-size: 13px; padding: 30px 0; text-align: center; }
.timeline { position: relative; padding-left: 24px; }
.timeline::before {
  content: '';
  position: absolute;
  left: 7px;
  top: 8px;
  bottom: 8px;
  width: 1.5px;
  background: #dbe6f2;
}
.tl-item { position: relative; margin-bottom: 14px; }
.tl-item:last-child { margin-bottom: 2px; }
.tl-dot {
  position: absolute;
  left: -22px;
  top: 8px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #017de4;
  border: 2px solid #fff;
  box-shadow: 0 0 0 1.5px #bcd8f3;
}
.tl-card { border: 1px solid #e8eef5; border-radius: 4px; background: #fafcff; padding: 9px 12px; }
.tl-hd { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.tl-hd b { font-size: 13px; color: #17324a; }
.tl-tag { font-size: 11px; padding: 0 6px; line-height: 18px; border-radius: 9px; background: #eef6fe; color: #017de4; }
.tl-time { margin-left: auto; font-size: 11.5px; color: #93a4b5; }
.tl-ch { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #35506a; line-height: 1.95; }
.tl-ch.muted { color: #93a4b5; }
.tl-f { min-width: 96px; color: #7f8a99; }
.tl-before { color: #909399; text-decoration: line-through; }
.tl-arrow { color: #93a4b5; }
.tl-after { color: #017de4; font-weight: 700; }
</style>
