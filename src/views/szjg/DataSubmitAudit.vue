<template>
  <div class="ewt">
    <div class="ewt-tabs">
      <span v-for="t in TABS" :key="t.k" :class="{ on: cur === t.k }" @click="cur = t.k">{{ t.n }}</span>
    </div>

    <div class="ewt-body">
      <!-- ============ 人工上报 ============ -->
      <div v-show="cur === 'submit'" class="wq-pane">
        <div class="io-cond">
          <div class="io-fld">
            <label>监测单位</label>
            <select v-model="unit" style="width: 150px">
              <option value="">全部单位</option>
              <option v-for="u in MONITOR_UNITS" :key="u" :value="u">{{ u }}</option>
            </select>
          </div>
          <div class="io-fld" style="margin-left: 12px">
            <label>上报状态</label>
            <div class="sc-tabs">
              <span class="sc-item" :class="{ on: status === '' }" @click="status = ''">全部</span>
              <span v-for="s in REPORT_STATUSES" :key="s" class="sc-item" :class="{ on: status === s }" @click="status = s">{{ s }}</span>
            </div>
          </div>
        </div>

        <div class="wq-body">
          <div class="card">
            <div class="ew-toolbar">
              <span class="ew-tip">9 区 · 443 个人工断面 · 月度上报（汇交月 2026-10）· 当前筛选 {{ filteredReports.length }} 条</span>
              <span class="ew-ops">
                <button class="btn-line" type="button" @click="downloadTemplate">下载模板</button>
                <button class="btn-line" type="button" @click="fileRef.click()">上传数据</button>
                <input ref="fileRef" type="file" accept=".csv,.xlsx,.xls" style="display:none" @change="onUpload" />
                <ExportButton @export="exportReports" />
              </span>
            </div>
            <div class="bd">
              <table class="dt">
                <thead>
                  <tr>
                    <th style="width:56px">序号</th>
                    <th>断面</th>
                    <th>河道</th>
                    <th>监测单位</th>
                    <th style="width:110px">上报状态</th>
                    <th style="width:120px">操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in filteredReports" :key="r.id">
                    <td>{{ i + 1 }}</td>
                    <td class="nm"><b>{{ r.nm }}</b><span class="sub">{{ r.code }}</span></td>
                    <td>{{ r.riv }}</td>
                    <td>{{ r.unit }}</td>
                    <td><span class="st-badge" :class="statusKey(r.status)">{{ r.status }}</span></td>
                    <td><button class="btn-line" type="button" @click="openReport(r)">查看/填报</button></td>
                  </tr>
                  <tr v-if="!filteredReports.length">
                    <td colspan="6" class="empty">暂无记录</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- ============ 数据审查（照客户老系统：左测站树 + 右指标级审核表） ============ -->
      <div v-show="cur === 'audit'" class="wq-pane audit-pane">
        <div class="audit-top">
          <div class="at-f">
            <label>查询时间</label>
            <input v-model="qStart" type="datetime-local" />
            <span class="q-sep">至</span>
            <input v-model="qEnd" type="datetime-local" />
          </div>
          <div class="at-f">
            <label>审核状态</label>
            <select v-model="qStatus">
              <option value="">全部</option>
              <option value="未审核">未审核</option>
              <option value="已审核">已审核</option>
            </select>
          </div>
          <div class="at-ops">
            <button class="btn-primary" type="button" @click="exportAudit">导出Excel</button>
            <button class="btn-primary" type="button" @click="auditSelected">一键审核</button>
          </div>
        </div>

        <div class="audit-main">
          <aside class="audit-side" :class="{ collapsed: !sideOpen }">
            <div class="as-hd" @click="sideOpen = !sideOpen">
              测站选择<span class="ar">{{ sideOpen ? '▴' : '▾' }}</span>
            </div>
            <div v-show="sideOpen" class="as-body">
              <div class="as-search">
                <input v-model="treeKw" type="text" placeholder="请输入内容" />
                <span class="as-sico">🔍</span>
              </div>
              <div class="as-tree">
                <div v-for="g in treeData" :key="g.group">
                  <div class="as-g" @click="openGroups[g.group] = openGroups[g.group] === false">
                    <span class="ar">{{ openGroups[g.group] === false ? '▸' : '▾' }}</span>
                    <i class="ic-folder"></i>{{ g.group }}
                  </div>
                  <template v-if="openGroups[g.group] !== false">
                    <div v-for="u in g.units" :key="u.unit">
                      <div class="as-u" @click="toggleUnit(u.unit)">
                        <span class="ar">{{ openUnits[u.unit] === false ? '▸' : '▾' }}</span>
                        <i class="ic-folder"></i>{{ u.unit }}
                      </div>
                      <div v-show="openUnits[u.unit] !== false">
                        <div
                          v-for="s in u.stations"
                          :key="s.code"
                          class="as-s"
                          :class="{ on: qStation === s.code }"
                          @click="pickStation(s.code)"
                        >{{ s.nm }}</div>
                      </div>
                    </div>
                  </template>
                </div>
              </div>
            </div>
          </aside>

          <section class="audit-body">
            <div class="audit-scroll">
              <table class="dt audit-tbl">
                <thead>
                  <tr>
                    <th style="width:40px"><input type="checkbox" :checked="allRowsChecked" @change="toggleAllRows($event.target.checked)" /></th>
                    <th style="width:86px">状态</th>
                    <th style="width:170px">时间</th>
                    <th v-for="p in AUDIT_PARAMS" :key="p.k" class="param-th">
                      <label class="thchk">
                        <input type="checkbox" :checked="colChecked(p.k)" @change="toggleColumn(p.k, $event.target.checked)" />
                        {{ p.n }}
                      </label>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in filteredRecords" :key="r.id">
                    <td><input type="checkbox" :checked="rowChecked(r)" @change="toggleRow(r, $event.target.checked)" /></td>
                    <td><span class="st-pill" :class="stKey(statusOf(r))">{{ statusOf(r) }}</span></td>
                    <td class="tm">{{ r.time }}:00</td>
                    <td v-for="p in AUDIT_PARAMS" :key="p.k" class="pc">
                      <label class="pcw">
                        <input type="checkbox" :checked="!!sel[cellKey(r, p.k)]" @change="toggleCell(r, p.k, $event.target.checked)" />
                        <span class="val" :title="`${p.n}：${r.values[p.k]}`">{{ r.values[p.k] }}</span>
                        <i class="corner" :class="cornerKey(r, p.k)"></i>
                      </label>
                    </td>
                  </tr>
                  <tr v-if="!filteredRecords.length">
                    <td :colspan="3 + AUDIT_PARAMS.length" class="empty">暂无审核数据</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      <!-- ============ 汇交任务 ============ -->
      <div v-show="cur === 'task'" class="wq-pane">
        <div class="wq-body">
          <div class="card">
            <div class="hd">汇交任务流程管理</div>
            <div class="bd">
              <table class="dt">
                <thead>
                  <tr>
                    <th style="width:60px">序号</th>
                    <th>任务类型</th>
                    <th>汇交月</th>
                    <th style="width:220px">上报进度</th>
                    <th style="width:90px">状态</th>
                    <th style="width:220px">操作</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(t, i) in tasks" :key="t.id">
                    <td>{{ i + 1 }}</td>
                    <td class="nm"><b>{{ t.type }}</b></td>
                    <td>{{ t.month }}</td>
                    <td>
                      <div class="prog"><i :style="{ width: (t.done / t.total * 100) + '%' }"></i></div>
                      <span class="prog-txt">{{ t.done }} / {{ t.total }} 站</span>
                    </td>
                    <td><span class="st-badge" :class="taskStatusKey(t.status)">{{ t.status }}</span></td>
                    <td>
                      <button v-if="t.status !== '已完成'" class="btn-line" type="button" @click="confirmTask(t.id)">确认汇交</button>
                      <button v-if="t.status !== '已完成'" class="btn-line gray" type="button" @click="returnTask(t.id)">退回</button>
                      <button class="btn-line gray" type="button" @click="openLog(t)">日志</button>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div class="wq-note">汇交前数据可修改，汇交确认后日均统计结果入库并锁定；未到报站点次日自动提醒（监管）。</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 上报数据查看/填报 -->
    <el-dialog v-model="dlg.open" :title="dlg.report ? dlg.report.nm + ' · 水质监测数据' : ''" width="720px" append-to-body>
      <div v-if="dlg.report" class="rp-form">
        <div class="rp-meta">
          <span>站码：{{ dlg.report.code }}</span>
          <span>河道：{{ dlg.report.riv }}</span>
          <span>监测单位：{{ dlg.report.unit }}</span>
          <span>汇交月：{{ dlg.report.month }}</span>
        </div>
        <div class="rp-grid">
          <label v-for="p in WQ_PARAMS" :key="p.k" class="rp-f">
            <span>{{ p.n }}<template v-if="p.unit">（{{ p.unit }}）</template></span>
            <input v-model.number="dlg.report.values[p.k]" type="number" step="any" />
          </label>
        </div>
        <div class="wq-note">数据修改会自动标记并留日志；提交上报后进入待审核队列。</div>
      </div>
      <template #footer>
        <button class="btn-line" type="button" @click="dlg.open = false">取消</button>
        <button class="btn-line" type="button" @click="saveReport">保存</button>
        <button class="btn-line" type="button" style="background:#017de4;color:#fff;border-color:#017de4" @click="submitReport">提交上报</button>
      </template>
    </el-dialog>

    <!-- 汇交日志 -->
    <el-dialog v-model="logDlg.open" title="汇交日志" width="520px" append-to-body>
      <div class="log-list">
        <div v-for="(l, i) in logDlg.logs" :key="i" class="log-item"><span class="log-dot"></span>{{ l }}</div>
      </div>
    </el-dialog>

    <!-- 审查规则 -->
    <el-dialog v-model="rulesOpen" title="审查规则（自动初审）" width="660px" append-to-body>
      <table class="dt rules-tbl">
        <thead>
          <tr><th style="width:56px">序号</th><th style="width:180px">规则</th><th>说明</th><th style="width:80px">启用</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in rules" :key="r.id">
            <td>{{ i + 1 }}</td>
            <td class="nm"><b>{{ r.name }}</b></td>
            <td class="rule-desc">{{ r.desc }}</td>
            <td><el-switch v-model="r.enabled" @change="persistRules" /></td>
          </tr>
        </tbody>
      </table>
      <div class="wq-note">「一键审核」按启用规则把无异常的待审指标自动审掉，命中异常的指标保留人工复核，单元格右上角显示橙色三角。</div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import { WQ_PARAMS } from '@/data/waterQuality'
import {
  MONITOR_UNITS, reports, records, statusOf, rules, tasks, persist, updateReport,
  updateTask, autoAudit, AUDIT_PARAMS
} from '@/store/waterAudit'

const TABS = [
  { k: 'submit', n: '人工上报' },
  { k: 'audit', n: '数据审查' },
  { k: 'task', n: '汇交任务' }
]
const cur = ref('submit')
const REPORT_STATUSES = ['待上报', '已上报', '已退回', '已审核']

const unit = ref('')
const status = ref('')

const filteredReports = computed(() => reports.value.filter((r) => {
  if (unit.value && r.unit !== unit.value) return false
  if (status.value && r.status !== status.value) return false
  return true
}))

function statusKey(s) {
  return { 待上报: 'gray', 已上报: 'blue', 已退回: 'purple', 已审核: 'green' }[s] || 'gray'
}
function taskStatusKey(s) {
  return { 进行中: 'blue', 待确认: 'teal', 已完成: 'green', 已退回: 'purple' }[s] || 'gray'
}

/* ============ 人工上报 ============ */
const fileRef = ref(null)
function downloadTemplate() {
  const head = ['站码', '断面', '河道', '监测单位', '监测日期', ...WQ_PARAMS.map((p) => p.n + (p.unit ? `(${p.unit})` : ''))]
  const lines = reports.value.map((r) => [r.code, r.nm, r.riv, r.unit, r.month + '-15', ...WQ_PARAMS.map((p) => r.values[p.k])])
  downloadCsv('水质人工监测上报模板.csv', head, lines)
}
function onUpload() {
  const n = reports.value.filter((r) => r.status === '待上报').length
  reports.value = reports.value.map((r) => (r.status === '待上报' ? { ...r, status: '已上报' } : r))
  persist()
  ElMessage.success(`已解析并上传 ${n} 条数据，等待审核`)
  fileRef.value.value = ''
}
function exportReports() {
  const head = ['序号', '断面', '站码', '河道', '监测单位', '上报状态']
  const lines = filteredReports.value.map((r, i) => [i + 1, r.nm, r.code, r.riv, r.unit, r.status])
  downloadCsv('水质人工监测上报.csv', head, lines)
}

/* ============ 查看/填报 ============ */
const dlg = ref({ open: false, report: null })
function openReport(r) { dlg.value = { open: true, report: { ...r, values: { ...r.values } } } }
function saveReport() {
  updateReport(dlg.value.report.id, { values: dlg.value.report.values, modified: true, log: [...(dlg.value.report.log || []), '人工修改数据'] })
  ElMessage.success('已保存')
  dlg.value.open = false
}
function submitReport() {
  updateReport(dlg.value.report.id, { values: dlg.value.report.values, status: '已上报', modified: false, log: [...(dlg.value.report.log || []), '提交上报'] })
  ElMessage.success('已提交上报，进入待审核')
  dlg.value.open = false
}

/* ============ 数据审查（照老系统：左测站树 + 指标级勾选审核） ============ */
const qStart = ref('2026-10-26T00:00')
const qEnd = ref('2026-10-30T23:59')
const qStatus = ref('')
const qKw = ref('')
const qStation = ref('')
const rulesOpen = ref(false)
const openGroups = ref({ 市水文总站: true, 区水文机构: true })
const openUnits = ref({ 吴淞监测中队: true, 松浦监测中队: true, 苏州河监测中队: true })
const sideOpen = ref(true)
const treeKw = ref('')

/** 勾选表：key = `${记录id}|${指标k}` */
const sel = ref({})
const cellKey = (r, k) => `${r.id}|${k}`

const selMap = ref({})
const allSel = ref(false)
const PAGE = 15
const page = ref(1)

function toggleGroup(g) { openGroups.value[g] = openGroups.value[g] === false }

/** 左侧「归口 → 单位 → 站点」树（带搜索） */
const treeData = computed(() => {
  const kw = treeKw.value.trim()
  const map = new Map()
  records.value.forEach((r) => {
    if (!map.has(r.group)) map.set(r.group, new Map())
    const units = map.get(r.group)
    if (!units.has(r.unit)) units.set(r.unit, new Map())
    units.get(r.unit).set(r.code, r.nm)
  })
  return [...map.entries()].map(([group, units]) => ({
    group,
    units: [...units.entries()].map(([unit, sts]) => ({
      unit,
      stations: [...sts.entries()]
        .map(([code, nm]) => ({ code, nm }))
        .filter((s) => !kw || s.nm.includes(kw))
    })).filter((u) => u.stations.length > 0)
  })).filter((g) => g.units.length > 0)
})

function toggleUnit(u) {
  openUnits.value[u] = openUnits.value[u] === false
}
function pickStation(code) {
  qStation.value = qStation.value === code ? '' : code
}

const filteredRecords = computed(() => {
  let s = (qStart.value || '').slice(0, 10)
  let e = (qEnd.value || '').slice(0, 10)
  if (s && e && s > e) [s, e] = [e, s]
  return records.value.filter((r) => {
    if (s && r.date < s) return false
    if (e && r.date > e) return false
    if (qStation.value && r.code !== qStation.value) return false
    if (qStatus.value && statusOf(r) !== qStatus.value) return false
    return true
  })
})

/* ---- 勾选：单元格 / 行 / 列 / 全表 ---- */
function rowChecked(r) {
  return AUDIT_PARAMS.every((p) => sel.value[cellKey(r, p.k)])
}
const allRowsChecked = computed(() =>
  filteredRecords.value.length > 0 && filteredRecords.value.every((r) => rowChecked(r)))
function colChecked(k) {
  return filteredRecords.value.length > 0 && filteredRecords.value.every((r) => sel.value[cellKey(r, k)])
}
function toggleCell(r, k, on) {
  const next = { ...sel.value }
  if (on) next[cellKey(r, k)] = true
  else delete next[cellKey(r, k)]
  sel.value = next
}
function toggleRow(r, on) {
  const next = { ...sel.value }
  AUDIT_PARAMS.forEach((p) => {
    if (on) next[cellKey(r, p.k)] = true
    else delete next[cellKey(r, p.k)]
  })
  sel.value = next
}
function toggleColumn(k, on) {
  const next = { ...sel.value }
  filteredRecords.value.forEach((r) => {
    if (on) next[cellKey(r, k)] = true
    else delete next[cellKey(r, k)]
  })
  sel.value = next
}
function toggleAllRows(on) {
  const next = { ...sel.value }
  filteredRecords.value.forEach((r) => {
    AUDIT_PARAMS.forEach((p) => {
      if (on) next[cellKey(r, p.k)] = true
      else delete next[cellKey(r, p.k)]
    })
  })
  sel.value = next
}

/** 一键审核：审勾选的指标；没勾选则把当前筛选里所有待审指标审掉 */
function auditSelected() {
  const keys = Object.keys(sel.value)
  let n = 0
  if (keys.length) {
    filteredRecords.value.forEach((r) => {
      AUDIT_PARAMS.forEach((p) => {
        if (sel.value[cellKey(r, p.k)] && r.audit[p.k] !== 'audited') {
          r.audit[p.k] = 'audited'
          n += 1
        }
      })
    })
    sel.value = {}
    ElMessage.success(`已审核勾选的 ${n} 项指标`)
    return
  }
  filteredRecords.value.forEach((r) => {
    AUDIT_PARAMS.forEach((p) => {
      if (r.audit[p.k] === 'pending') { r.audit[p.k] = 'audited'; n += 1 }
    })
  })
  ElMessage.success(`已一键审核 ${n} 项指标`)
}

/** 单元格右上角角标：ok 已审 / bad 退回 / warn 自动审查异常 / 空 待审 */
function cornerKey(r, k) {
  if (r.audit[k] === 'rejected') return 'bad'
  if (autoAudit(r).some((x) => x.rule.field === k)) return 'warn'
  return r.audit[k] === 'audited' ? 'ok' : ''
}

const pendingCount = computed(() => filteredRecords.value.filter((r) => statusOf(r) === '未审核').length)
const pages = computed(() => Math.max(1, Math.ceil(filteredRecords.value.length / PAGE)))
const pageRows = computed(() => filteredRecords.value.slice((page.value - 1) * PAGE, page.value * PAGE))
watch([qStart, qEnd, qStatus, qKw, qStation], () => { page.value = 1; allSel.value = false; selMap.value = {} })
watch(pages, () => { if (page.value > pages.value) page.value = 1 })

function stKey(s) {
  return { 未审核: 'gray', 已审核: 'green', 已退回: 'purple' }[s] || 'gray'
}

/** 指标单元格状态：pending / audited / rejected / 自动审查异常 */
function pvClass(r, k) {
  const state = r.audit[k]
  if (state === 'rejected') return 'pv bad'
  const hit = autoAudit(r).some((x) => x.rule.field === k)
  if (hit) return 'pv warn'
  return state === 'audited' ? 'pv ok' : 'pv'
}

const auditLabel = (s) => ({ audited: '已审核', pending: '未审核', rejected: '已退回' }[s] || '未审核')

function toggleParam(r, k) {
  const cur = r.audit[k]
  r.audit[k] = cur === 'audited' ? 'pending' : 'audited'
  r.log = [...r.log, `${r.time} ${k} 改为${auditLabel(r.audit[k])}`]
}

/** 点列头：把该指标在当前筛选结果里的所有待审值一次审掉 */
function auditColumn(k) {
  let n = 0
  filteredRecords.value.forEach((r) => {
    if (r.audit[k] !== 'audited') { r.audit[k] = 'audited'; n += 1 }
  })
  const p = WQ_PARAMS.find((x) => x.k === k)
  ElMessage.success(`「${p.n}」已审核 ${n} 条`)
}

function approveRow(r) {
  WQ_PARAMS.forEach((p) => { if (r.audit[p.k] !== 'audited') r.audit[p.k] = 'audited' })
  r.log = [...r.log, `${r.time} 整条通过`]
  ElMessage.success('已通过')
}

function rejectRow(r) {
  ElMessageBox.prompt('请填写退回原因（将记入留痕）', '退回数据', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputPlaceholder: '如：氨氮数值与在线数据偏差过大'
  }).then(({ value }) => {
    WQ_PARAMS.forEach((p) => { r.audit[p.k] = 'rejected' })
    r.log = [...r.log, `${r.time} 退回：${value || '未填写原因'}`]
    ElMessage.warning('已退回')
  }).catch(() => {})
}

/** 表头全选：作用于当前筛选结果的全部记录（跨页），不是只选当前页 */
function toggleAll(v) {
  const next = { ...selMap.value }
  filteredRecords.value.forEach((r) => { if (v) next[r.id] = true; else delete next[r.id] })
  selMap.value = next
}

/** 当前筛选结果整批通过 */
function approveAll() {
  const list = filteredRecords.value
  if (!list.length) { ElMessage.info('没有可审核的数据'); return }
  ElMessageBox.confirm(`将「当前筛选结果」中 ${list.length} 条记录全部通过？`, '全部通过', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    list.forEach((r) => {
      WQ_PARAMS.forEach((p) => { r.audit[p.k] = 'audited' })
      r.log = [...r.log, `${r.time} 全部通过`]
    })
    ElMessage.success(`已通过 ${list.length} 条`)
  }).catch(() => {})
}

/** 当前筛选结果整批退回 */
function rejectAll() {
  const list = filteredRecords.value
  if (!list.length) { ElMessage.info('没有可退回的数据'); return }
  ElMessageBox.prompt(`将「当前筛选结果」中 ${list.length} 条记录全部退回，请填写原因`, '全部退回', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputPlaceholder: '如：本月人工监测数据整体需复核'
  }).then(({ value }) => {
    list.forEach((r) => {
      WQ_PARAMS.forEach((p) => { r.audit[p.k] = 'rejected' })
      r.log = [...r.log, `${r.time} 全部退回：${value || '未填写原因'}`]
    })
    ElMessage.warning(`已退回 ${list.length} 条`)
  }).catch(() => {})
}

function batchApprove() {
  const list = filteredRecords.value.filter((r) => selMap.value[r.id])
  if (!list.length) { ElMessage.info('请先勾选记录'); return }
  list.forEach((r) => {
    WQ_PARAMS.forEach((p) => { r.audit[p.k] = 'audited' })
    r.log = [...r.log, `${r.time} 批量通过`]
  })
  selMap.value = {}
  allSel.value = false
  ElMessage.success(`已批量通过 ${list.length} 条`)
}

function batchReject() {
  const list = filteredRecords.value.filter((r) => selMap.value[r.id])
  if (!list.length) { ElMessage.info('请先勾选记录'); return }
  ElMessageBox.prompt('请填写批量退回原因', '批量退回', {
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  }).then(({ value }) => {
    list.forEach((r) => {
      WQ_PARAMS.forEach((p) => { r.audit[p.k] = 'rejected' })
      r.log = [...r.log, `${r.time} 批量退回：${value || '未填写原因'}`]
    })
    selMap.value = {}
    allSel.value = false
    ElMessage.warning(`已批量退回 ${list.length} 条`)
  }).catch(() => {})
}

function persistRules() { persist() }

/** 一键审核：按启用规则自动审掉无异常的待审指标 */
function autoAuditAll() {
  let n = 0
  filteredRecords.value.forEach((r) => {
    const issues = autoAudit(r).map((x) => x.rule.field)
    WQ_PARAMS.forEach((p) => {
      if (r.audit[p.k] === 'pending' && !issues.includes(p.k)) {
        r.audit[p.k] = 'audited'
        n += 1
      }
    })
  })
  ElMessage.success(`自动审核通过 ${n} 项指标，异常项保留待人工复核`)
}

function exportAudit() {
  const head = ['序号', '状态', '时间', '站码', '断面', '管理单位',
    ...AUDIT_PARAMS.map((p) => `${p.n}${p.unit ? '（' + p.unit + '）' : ''}`)]
  const lines = filteredRecords.value.map((r, i) => [
    i + 1, statusOf(r), `${r.time}:00`, r.code, r.nm, r.unit,
    ...AUDIT_PARAMS.map((p) => r.values[p.k])
  ])
  downloadCsv('水质数据审核.csv', head, lines)
}

/* ============ 汇交任务 ============ */
const logDlg = ref({ open: false, logs: [] })
function confirmTask(id) {
  updateTask(id, { status: '已完成', log: [...(tasks.value.find((t) => t.id === id)?.log || []), '汇交成果确认，日均统计结果入库并锁定'] })
  ElMessage.success('已确认汇交')
}
function returnTask(id) {
  updateTask(id, { status: '已退回', log: [...(tasks.value.find((t) => t.id === id)?.log || []), '汇交成果退回'] })
  ElMessage.warning('已退回')
}
function openLog(t) {
  logDlg.value = { open: true, logs: t.log || [] }
}
</script>

<style scoped>
.wq-pane { height: 100%; overflow: auto; padding: 12px 0; }

/* ================= 数据审查（照老系统版式） ================= */
.audit-pane { padding: 0; overflow: hidden; display: flex; flex-direction: column; }

/* 顶部：标题 + 查询时间 + 审核状态 + 两个蓝按钮 */
.audit-top {
  flex: none;
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid var(--bnd);
}
.at-f { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #5b6b7b; }
.at-f input[type="datetime-local"], .at-f select {
  height: 34px;
  border: 1px solid #dcdfe6;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 13px;
  color: #303133;
  background: #fff;
  outline: none;
}
.at-f select { width: 120px; }
.q-sep { color: #93a4b5; font-size: 12px; }
.at-ops { margin-left: auto; display: flex; gap: 10px; }
.btn-primary {
  height: 34px;
  padding: 0 18px;
  border: none;
  border-radius: 3px;
  background: #017de4;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.btn-primary:hover { background: #0168c4; }

/* 左：测站树 */
.audit-main { flex: 1; min-height: 0; display: flex; background: #f2f4f7; }
.audit-side { width: 272px; flex: none; background: #fff; border-right: 1px solid var(--bnd); display: flex; flex-direction: column; }
.audit-side.collapsed { width: 40px; }
.audit-side.collapsed .as-hd { writing-mode: vertical-rl; justify-content: center; padding: 0; }
.audit-side.collapsed .ar { writing-mode: horizontal-tb; }
.as-hd { flex: none; display: flex; align-items: center; gap: 6px; height: 40px; padding: 0 14px; font-size: 13px; font-weight: 700; color: #303133; border-bottom: 1px solid #eef2f6; cursor: pointer; user-select: none; }
.as-hd:hover { color: #017de4; }
.as-hd .ar { font-size: 10px; color: #93a4b5; }
.as-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.as-search { flex: none; display: flex; gap: 6px; padding: 10px 12px; }
.as-search select { width: 92px; height: 30px; border: 1px solid #dcdfe6; border-radius: 3px; font-size: 12.5px; padding: 0 4px; outline: none; }
.as-search input { flex: 1; min-width: 0; height: 30px; border: 1px solid #dcdfe6; border-radius: 3px; padding: 0 8px; font-size: 12.5px; outline: none; }
.as-sico { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border: 1px solid #dcdfe6; border-radius: 3px; color: #8296a8; font-size: 12px; }
.as-tree { flex: 1; min-height: 0; overflow: auto; padding-bottom: 12px; }
.as-g { display: flex; align-items: center; gap: 5px; padding: 7px 12px; font-size: 12.5px; color: #35506a; font-weight: 600; cursor: pointer; }
.as-g:hover { background: #f5f9ff; }
.as-u { display: flex; align-items: center; gap: 5px; padding: 6px 12px 6px 24px; font-size: 12.5px; color: #5b6b7b; cursor: pointer; }
.as-u:hover { background: #f5f9ff; }
.as-u.on { background: #eef6fe; color: #017de4; }
.as-s { padding: 5px 12px 5px 48px; font-size: 12.5px; color: #5b6b7b; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.as-s:hover { background: #f5f9ff; color: #017de4; }
.as-s.on { background: #eef6fe; color: #017de4; font-weight: 600; }
.ar { width: 10px; flex: none; font-size: 10px; color: #93a4b5; }
.ic-folder { width: 12px; height: 9px; flex: none; border-radius: 1px; background: #b9d4f2; }

/* 右：审核表 */
.audit-body { flex: 1; min-width: 0; background: #fff; }
.audit-scroll { height: 100%; overflow: auto; }
.audit-tbl { font-size: 13px; }
.audit-tbl th, .audit-tbl td { padding: 8px 10px; border-bottom: 1px solid #f2f5f9; border-right: none; }
.audit-tbl thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f7f9fc;
  color: #7b8a9b;
  font-weight: 600;
  font-size: 12.5px;
  border-bottom: 1px solid #e6ecf4;
}
.audit-tbl tbody tr:hover { background: #f7fbff; }
.thchk { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; font-weight: 600; }
.param-th { width: 118px; }
.audit-tbl input[type="checkbox"] { accent-color: #017de4; cursor: pointer; }
.tm { color: #5b6b7b; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pc { text-align: center; }
.pcw { position: relative; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
.pcw .val { color: #2c7be5; font-weight: 600; font-variant-numeric: tabular-nums; }
.pcw .corner {
  position: absolute;
  right: -10px;
  top: -8px;
  width: 0;
  height: 0;
  border-top: 10px solid #d3d9e0;
  border-left: 10px solid transparent;
}
.pcw .corner.ok { border-top-color: #26a869; }
.pcw .corner.warn { border-top-color: #d9a021; }
.pcw .corner.bad { border-top-color: #7b6bc4; }

/* 状态胶囊 */
.st-pill { display: inline-block; min-width: 66px; text-align: center; font-size: 12px; line-height: 22px; border-radius: 3px; color: #fff; }
.st-pill.gray { background: #9aa3ad; }
.st-pill.green { background: #26a869; }
.st-pill.purple { background: #7b6bc4; }
.wq-body { padding: 0 12px; }
.wq-note { margin-top: 10px; font-size: 12px; color: #93a4b5; line-height: 1.7; }
.wq-rule-hint { font-size: 12px; color: #93a4b5; }
.wq-issues { font-size: 11.5px; color: #8a6d1a; margin-top: 2px; line-height: 1.5; }

.btn-line {
  height: 26px;
  padding: 0 10px;
  border: 1px solid #017de4;
  border-radius: 3px;
  background: #fff;
  color: #017de4;
  font-size: 12px;
  cursor: pointer;
  margin-right: 6px;
}
.btn-line:hover { background: #f2f8ff; }
.btn-line.gray { border-color: #d6dfe9; color: #5b6b7b; }
.btn-line.gray:hover { background: #f7f9fb; }

.st-badge {
  display: inline-block;
  font-size: 12px;
  line-height: 20px;
  padding: 0 9px;
  border-radius: 10px;
}
.st-badge.gray { background: #f4f5f7; color: #8a94a3; }
.st-badge.blue { background: #eef6fe; color: #017de4; }
.st-badge.green { background: #eef8f2; color: #26a869; }
.st-badge.purple { background: #eef1ff; color: #5a6bd8; }
.st-badge.teal { background: #eaf6f5; color: #119a8f; }

.ok-tag { color: #26a869; font-size: 12.5px; font-weight: 600; }
.warn-tag { color: #b8860b; font-size: 12.5px; font-weight: 600; }

.prog { display: inline-block; width: 150px; height: 8px; background: #eef2f6; border-radius: 4px; overflow: hidden; vertical-align: middle; }
.prog i { display: block; height: 100%; background: #017de4; border-radius: 4px; }
.prog-txt { margin-left: 8px; font-size: 12px; color: #5b6b7b; }

.rp-meta { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 12.5px; color: #5b6b7b; padding-bottom: 10px; border-bottom: 1px solid #eef2f6; margin-bottom: 12px; }
.rp-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px 14px; }
.rp-f { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: #5b6b7b; }
.rp-f input { height: 30px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 8px; font-size: 13px; outline: none; }
.rp-f input:focus { border-color: #017de4; }

.log-list { max-height: 360px; overflow: auto; }
.log-item { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #5b6b7b; padding: 7px 4px; border-bottom: 1px solid #f2f5f9; }
.log-dot { width: 7px; height: 7px; border-radius: 50%; background: #017de4; flex: none; }

table.dt .nm b { font-weight: 700; }
table.dt .sub { display: block; font-size: 11px; color: #93a4b5; font-weight: 400; }
</style>
