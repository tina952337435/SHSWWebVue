<template>
  <div class="lg">
    <!-- ============ 筛选（摊开式） ============ -->
    <div class="lg-filter">
      <div class="f-line f-line1">
        <label class="f-item">
          <span class="f-lb">关键字</span>
          <input v-model="q.kw" type="text" placeholder="站名 / 站码 / 河道" />
        </label>
        <div class="f-ops">
          <button class="q-btn primary" type="button" @click="doQuery">查询</button>
          <button class="q-btn primary" type="button" @click="createTip">+ 新增测站</button>
          <button class="q-btn" type="button" @click="exportList">导出Excel</button>
          <button class="q-btn" type="button" @click="importDlg = true">导入Excel</button>
          <button class="q-btn" type="button" @click="resetQ">重置</button>
        </div>
      </div>

      <div class="f-line chips-line">
        <span class="f-lb wide">站　类</span>
        <div class="chips">
          <span class="chip" :class="{ on: !q.cls }" @click="q.cls = ''"><i class="ci">▦</i>全部</span>
          <span
            v-for="c in ALL_CLASSES"
            :key="c"
            class="chip"
            :class="{ on: q.cls === c }"
            @click="q.cls = c"
          ><i class="ci">{{ c === '基本站' ? '★' : '▣' }}</i>{{ c }}</span>
        </div>
      </div>

      <div class="f-line chips-line">
        <span class="f-lb wide">统计维度</span>
        <div class="chips">
          <span class="chip" :class="{ on: dim === 'dist' }" @click="setDim('dist')"><i class="ci">▦</i>按行政区</span>
          <span class="chip" :class="{ on: dim === 'slp' }" @click="setDim('slp')"><i class="ci">≋</i>按水利片区</span>
        </div>
      </div>

      <div class="f-line chips-line">
        <span class="f-lb wide">{{ dim === 'dist' ? '行政区' : '水利片区' }}</span>
        <div class="chips">
          <span class="chip" :class="{ on: !q[dim] }" @click="q[dim] = ''"><i class="ci">▦</i>全部</span>
          <span
            v-for="o in (dim === 'dist' ? DISTRICTS : ALL_SLPS)"
            :key="o"
            class="chip"
            :class="{ on: q[dim] === o }"
            @click="q[dim] = o"
          >{{ o }}</span>
        </div>
      </div>

      <div class="f-line chips-line">
        <span class="f-lb wide">管理单位</span>
        <div class="chips">
          <span class="chip" :class="{ on: !q.unit }" @click="q.unit = ''"><i class="ci">▦</i>全部</span>
          <span
            v-for="u in UNITS"
            :key="u"
            class="chip"
            :class="{ on: q.unit === u }"
            @click="q.unit = u"
          >{{ u }}</span>
        </div>
      </div>

      <div class="f-line chips-line">
        <span class="f-lb wide">监测项目</span>
        <div class="chips">
          <span class="chip" :class="{ on: !q.elems.length }" @click="q.elems = []"><i class="ci">▦</i>全部</span>
          <span
            v-for="e in ALL_ELEMENTS"
            :key="e"
            class="chip"
            :class="{ on: q.elems.includes(e) }"
            @click="toggleElem(e)"
          ><i class="ci">{{ elemIcon(e) }}</i>{{ e }}</span>
        </div>
      </div>
    </div>

    <!-- ============ 管理待办 ============ -->
    <div class="lg-todo">
      <span class="td-hd">管理待办</span>
      <div class="td-item" :class="{ on: q.todo === 'audit' }" @click="setTodo('audit')">
        <b>{{ todoCounts.audit }}</b><span>待审核站点</span>
      </div>
    </div>

    <!-- ============ 台账 ============ -->
    <div class="card lg-table">
      <div class="bd" style="padding: 0">
        <table class="dt">
          <thead>
            <tr>
              <th
                v-for="c in cols"
                :key="c.k"
                :draggable="true"
                :style="{ width: c.w + 'px' }"
                class="drg-th"
                title="按住表头可拖动调整列顺序"
                @dragstart="onDragStart($event, c.k)"
                @dragover.prevent
                @drop="onDrop(c.k)"
              >{{ c.n }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, i) in pageRows" :key="s.code" :class="{ off: !s.enabled }">
              <template v-for="c in cols" :key="c.k">
                <td v-if="c.k === 'idx'" class="muted">{{ (page - 1) * PAGE + i + 1 }}</td>
                <td v-else-if="c.k === 'code'">{{ s.code }}</td>
                <td v-else-if="c.k === 'name'" class="nm-cell"><a class="nm-lnk" @click="openStation(s)">{{ s.nm }}</a></td>
                <td v-else-if="c.k === 'cat'">{{ s.cat }}</td>
                <td v-else-if="c.k === 'year'" class="num">{{ s.year }} 年</td>
                <td v-else-if="c.k === 'basin'">{{ basinOf(s) }} · {{ s.system }}</td>
                <td v-else-if="c.k === 'geo'" class="geo-cell">{{ s.dist }} · {{ s.riv || s.slp }}（{{ s.slp }}）</td>
                <td v-else-if="c.k === 'coord'" class="num">{{ s.lon.toFixed(6) }}<br />{{ s.lat.toFixed(6) }}</td>
                <td v-else-if="c.k === 'elems'">{{ s.elems.join(' / ') }}</td>
                <td v-else-if="c.k === 'unit'">{{ unitOf(s) }}</td>
                <td v-else-if="c.k === 'ops'" class="ops">
                  <a class="lnk" @click="openEdit(s)">编辑</a>
                  <a class="lnk" @click="openHistory(s)">日志</a>
                </td>
              </template>
            </tr>
            <tr v-if="!pageRows.length">
              <td :colspan="cols.length" class="empty">没有符合条件的测站，请调整筛选条件</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="lg-page">
        <span class="pg-info">第 {{ page }} / {{ pages }} 页，共 {{ rows.length }} 条</span>
        <button class="pg" type="button" :disabled="page === 1" @click="page--">上一页</button>
        <button
          v-for="p in pageList"
          :key="p"
          class="pg"
          :class="{ on: p === page }"
          type="button"
          @click="page = p"
        >{{ p }}</button>
        <button class="pg" type="button" :disabled="page === pages" @click="page++">下一页</button>
      </div>
    </div>

    <!-- 单站详情弹窗（与站网一张图点站一致） -->
    <StationDetailPopup :open="stPop.open" :st="stPop.st" @close="stPop.open = false" />

    <!-- 编辑测站：测站信息大表 -->
    <el-dialog
      v-model="edit.open"
      :title="edit.st ? edit.st.nm : ''"
      width="1080px"
      append-to-body
      align-center
      class="st-big-dialog"
    >
      <template v-if="edit.st">
        <div class="big-form paper-body">
          <div class="paper-sec">基础信息</div>
          <table class="paper-tb">
            <tbody>
              <tr v-for="(row, ri) in BASE_ROWS" :key="ri">
                <template v-for="f in row" :key="f.k">
                  <template v-if="f.blank">
                    <th class="p-lb"></th>
                    <td class="p-val"></td>
                  </template>
                  <template v-else-if="f.full">
                    <th class="p-lb">{{ f.n }}</th>
                    <td class="p-val" colspan="5">
                      <textarea v-if="f.ta" v-model="edit.f[f.k]" rows="2" class="cell-ipt cell-ta"></textarea>
                      <span v-else-if="f.ro" class="ro p-ro">{{ edit.f[f.k] || '—' }}</span>
                      <template v-else>
                        <input v-model="edit.f[f.k]" class="cell-ipt" type="text" />
                        <a v-if="f.applyName" class="lnk apply-lnk" @click="applyNameChange">变更申请</a>
                      </template>
                    </td>
                  </template>
                  <template v-else>
                    <th class="p-lb">{{ f.n }}</th>
                    <td class="p-val">
                      <select v-if="f.opts" v-model="edit.f[f.k]" class="cell-ipt cell-sel">
                        <option v-for="o in f.opts" :key="o" :value="o">{{ o }}</option>
                      </select>
                      <span v-else-if="f.ro" class="ro p-ro">{{ edit.f[f.k] || '—' }}</span>
                      <template v-else>
                        <input v-model="edit.f[f.k]" class="cell-ipt" type="text" />
                        <a v-if="f.applyName" class="lnk apply-lnk" @click="applyNameChange">变更申请</a>
                      </template>
                    </td>
                  </template>
                </template>
              </tr>
            </tbody>
          </table>

          <div class="paper-sec">特征值</div>
          <table class="paper-tb feat-tb">
            <tbody>
              <tr v-for="(row, ri) in FEATURE_ROWS" :key="ri">
                <template v-for="f in row" :key="f.k">
                  <template v-if="f.full">
                    <th class="p-lb">{{ f.n }}</th>
                    <td class="p-val" colspan="3">
                      <input v-model="edit.f[f.k]" class="cell-ipt" type="text" />
                    </td>
                  </template>
                  <template v-else>
                    <th class="p-lb">{{ f.n }}</th>
                    <td class="p-val">
                      <input v-model="edit.f[f.k]" class="cell-ipt" type="text" />
                    </td>
                  </template>
                </template>
              </tr>
            </tbody>
          </table>

          <div class="paper-sec">主要任务</div>
          <textarea v-model="edit.f.main_task" rows="2" class="paper-ta"></textarea>
          <div class="paper-sec">功能作用</div>
          <textarea v-model="edit.f.function_role" rows="2" class="paper-ta"></textarea>

          <div class="paper-sec sec-flex">
            <span>历史沿革</span>
            <button class="add-row-btn" type="button" @click="addHistRow">＋ 新增</button>
          </div>
          <table class="paper-tb hist-tb">
            <thead>
              <tr>
                <th>设立或变动</th>
                <th>发生年月</th>
                <th>测站名称</th>
                <th>站别</th>
                <th>领导机关</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(h, hi) in edit.hist" :key="hi">
                <td><input v-model="h.action" class="cell-ipt" type="text" /></td>
                <td><input v-model="h.date" class="cell-ipt" type="text" /></td>
                <td><input v-model="h.name" class="cell-ipt" type="text" /></td>
                <td><input v-model="h.cat" class="cell-ipt" type="text" /></td>
                <td><input v-model="h.org" class="cell-ipt" type="text" /></td>
                <td><input v-model="h.note" class="cell-ipt" type="text" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <template #footer>
        <a class="lnk name-apply" @click="applyNameChange">站名变更申请</a>
        <button class="dlg-cancel" type="button" @click="edit.open = false">取消</button>
        <button class="dlg-save" type="button" @click="saveEdit">保存</button>
      </template>
    </el-dialog>

    <!-- 操作日志：居中弹窗 -->
    <el-dialog v-model="his.open" title="操作日志" width="1180px" append-to-body align-center class="st-log-dialog">
      <template v-if="his.st">
        <div class="his-hd"><b>{{ his.st.nm }}</b><span>{{ his.st.code }} · 建于 {{ his.st.year }} 年 · 共 {{ his.logs.length }} 条操作日志</span></div>
        <div class="log-wrap">
          <table class="dt log-tb">
            <thead>
              <tr>
                <th style="width: 56px">序号</th>
                <th style="width: 150px">修改人</th>
                <th style="width: 160px">修改时间</th>
                <th style="width: 150px">修改内容</th>
                <th>修改前 → 修改后</th>
                <th style="width: 140px">发起人</th>
                <th style="width: 110px">状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(c, i) in his.logs" :key="i">
                <td class="muted">{{ i + 1 }}</td>
                <td>{{ c.user }}</td>
                <td class="num">{{ c.time }}</td>
                <td class="field-cell">{{ c.field }}</td>
                <td class="log-change"><span>{{ c.from || '—' }}</span><i>→</i><span>{{ c.to || '—' }}</span></td>
                <td>{{ c.applicant || '—' }}</td>
                <td><span class="cl-st" :class="{ pending: c.status && c.status.includes('待') }">{{ c.status }}</span></td>
              </tr>
              <tr v-if="!his.logs.length">
                <td colspan="7" class="empty">暂无修改日志</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </el-dialog>

    <!-- 批量打标签 -->
    <el-dialog v-model="tagDlg" title="批量打标签" width="440px" append-to-body>
      <div class="tag-hint">将为已选的 {{ sel.size }} 个测站追加以下属性标签：</div>
      <div class="edit-chips">
        <span
          v-for="t in TAG_OPTIONS"
          :key="t"
          class="chip"
          :class="{ on: batchTags.includes(t) }"
          @click="toggleBatchTag(t)"
        >{{ t }}</span>
      </div>
      <template #footer>
        <button class="btn-line" type="button" @click="tagDlg = false">取消</button>
        <button class="btn-exp" type="button" @click="applyTags">保存</button>
      </template>
    </el-dialog>

    <!-- 导入 -->
    <el-dialog v-model="importDlg" title="导入测站台账" width="560px" append-to-body>
      <div class="imp">
        <p>按《测站台账导入模板》填写后上传，系统按 <b>站码</b> 匹配：已存在则更新属性，不存在则由后台审核新增。</p>
        <div class="imp-cols">模板列：站码、站名、站类管理、监测项目、辅助观测项目、管理单位、运行状态</div>
        <div class="imp-btns">
          <button class="btn-line" type="button" @click="downloadTemplate">下载导入模板</button>
          <label class="file-btn">
            选择文件
            <input type="file" accept=".xlsx,.xls,.csv" @change="onImportFile" />
          </label>
        </div>
      </div>
    </el-dialog>

    <!-- 自定义统计报表 -->
    <el-dialog v-model="rep.open" title="自定义统计报表" width="880px" append-to-body>
      <div class="rp-form">
        <label class="rp-f">
          <span>统计维度</span>
          <select v-model="rep.dim">
            <option v-for="d in DIMS" :key="d.k" :value="d.k">{{ d.n }}</option>
          </select>
        </label>
        <div class="rp-f">
          <span>统计指标</span>
          <div class="rp-checks">
            <label v-for="i in INDICATORS" :key="i.k">
              <input v-model="rep.inds" type="checkbox" :value="i.k" />
              {{ i.n }}
            </label>
          </div>
        </div>
        <button class="btn-exp" type="button" @click="genReport">生成报表</button>
      </div>

      <table v-if="rep.rows.length" class="dt rp-tb">
        <thead>
          <tr>
            <th>{{ dimName }}</th>
            <th v-for="i in rep.inds" :key="i">{{ indName(i) }}</th>
            <th>合计</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rep.rows" :key="r.name">
            <td>{{ r.name }}</td>
            <td v-for="i in rep.inds" :key="i" class="num">{{ r.v[i] }}</td>
            <td class="num bold">{{ r.total }}</td>
          </tr>
          <tr class="tot">
            <td>合计</td>
            <td v-for="i in rep.inds" :key="i" class="num">{{ rep.totals[i] }}</td>
            <td class="num">{{ rep.grand }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="rp-empty">选择维度与指标后点击「生成报表」</div>

      <template #footer>
        <button class="btn-exp" type="button" :disabled="!rep.rows.length" @click="exportReport">导出报表</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  STATIONS, ALL_CLASSES, ALL_ELEMENTS, ALL_SLPS, DISTRICTS, EVOLUTION_EVENTS, hashStr
} from '@/data/stationNetwork'
import { downloadCsv } from '@/utils/csv'
import { baseInfo } from '@/data/stationProfile'
import StationDetailPopup from './components/StationDetailPopup.vue'

/* 点击站名：当前页弹出单站详情（同站网一张图） */
const stPop = reactive({ open: false, st: null })
function openStation(s) {
  stPop.st = s
  stPop.open = true
}

/* 表格列：按客户大表口径，可拖动表头调整顺序（记忆到本地） */
const DEFAULT_COLS = [
  { k: 'idx', n: '序号', w: 56 },
  { k: 'code', n: '测站编码', w: 96 },
  { k: 'name', n: '测站名称', w: 120 },
  { k: 'cat', n: '测站类别', w: 86 },
  { k: 'year', n: '设站年份', w: 86 },
  { k: 'basin', n: '流域水系', w: 130 },
  { k: 'geo', n: '地理位置', w: 180 },
  { k: 'coord', n: '坐标位置', w: 130 },
  { k: 'elems', n: '监测项目', w: 130 },
  { k: 'unit', n: '管理单位', w: 140 },
  { k: 'ops', n: '操作', w: 120 }
]
const COL_KEY = 'shsw-station-cols-v1'
function loadCols() {
  try {
    const raw = JSON.parse(localStorage.getItem(COL_KEY) || '[]')
    const list = raw.map((k) => DEFAULT_COLS.find((c) => c.k === k)).filter(Boolean)
    DEFAULT_COLS.forEach((c) => { if (!list.some((x) => x.k === c.k)) list.push({ ...c }) })
    return list.length ? list : DEFAULT_COLS.map((c) => ({ ...c }))
  } catch (e) {
    return DEFAULT_COLS.map((c) => ({ ...c }))
  }
}
const cols = ref(loadCols())
const dragKey = ref('')
function onDragStart(e, k) {
  dragKey.value = k
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function onDrop(target) {
  const from = dragKey.value
  dragKey.value = ''
  if (!from || from === target) return
  const arr = [...cols.value]
  const fi = arr.findIndex((c) => c.k === from)
  const ti = arr.findIndex((c) => c.k === target)
  if (fi < 0 || ti < 0) return
  const [moved] = arr.splice(fi, 1)
  arr.splice(ti, 0, moved)
  cols.value = arr
  try { localStorage.setItem(COL_KEY, JSON.stringify(arr.map((c) => c.k))) } catch (e) { /* 忽略 */ }
}

const BASIN_MAP = { 黄浦江水系: '太湖流域', 长江口水系: '长江流域', 杭州湾水系: '东南沿海诸河' }
const basinOf = (s) => BASIN_MAP[s.system] || '太湖流域'

const PAGE = 16
const AUX_OPTIONS = ['降水量', '水温', '蒸发', '风向风速', '悬移质输沙']
const TAG_OPTIONS = ['国家基本站', '自动站', '视频站', '闸站', '省界站', '区管站', '应急监测']

const ELEM_ICON = { 水位: '●', 雨量: '■', 流速: '▲', 潮位: '◆', 水质: '⬟', 地下水: '▼' }
const elemIcon = (e) => ELEM_ICON[e] || '·'

/** 本地台账：支持启用/停用、属性维护（仅前端演示） */
const ledger = ref(STATIONS.map((s) => ({
  ...s,
  tags: [...s.tags],
  elems: [...s.elems],
  aux: [...s.aux],
  enabled: true
})))

const q = reactive({ kw: '', cls: '', dist: '', slp: '', unit: '', elems: [], todo: '' })

/** 行政区 / 水利片区是两个维度，只能二选一 */
const dim = ref('dist')
function setDim(k) {
  if (dim.value === k) return
  dim.value = k
  q.dist = ''
  q.slp = ''
  page.value = 1
}

function toggleElem(e) {
  const i = q.elems.indexOf(e)
  if (i >= 0) q.elems.splice(i, 1)
  else q.elems.push(e)
}

/* 管理单位：与「站网一张图」一致（上海市水文总站 3 个监测中队 + 区水文机构 9 个区） */
const ZONGDUI_TEAMS = ['松浦监测中队', '吴淞监测中队', '苏州河监测中队']
const DISTRICT_UNITS = [
  '浦东新区水文水资源管理事务中心',
  '闵行区水文站', '宝山区水文站', '嘉定区水文站', '金山区水文站',
  '松江区水文站', '青浦区水文勘测队', '奉贤区水文站', '崇明区水文站'
]
const UNITS = [...ZONGDUI_TEAMS, ...DISTRICT_UNITS]
const DISTRICT_UNIT_MAP = {
  浦东新区: '浦东新区水文水资源管理事务中心',
  闵行区: '闵行区水文站',
  宝山区: '宝山区水文站',
  嘉定区: '嘉定区水文站',
  金山区: '金山区水文站',
  松江区: '松江区水文站',
  青浦区: '青浦区水文勘测队',
  奉贤区: '奉贤区水文站',
  崇明区: '崇明区水文站'
}
function unitOf(s) {
  if (UNITS.includes(s.unit)) return s.unit
  const du = DISTRICT_UNIT_MAP[s.dist]
  const h = hashStr(s.code + 'mgmt')
  if (du && h % 5 < 3) return du
  return ZONGDUI_TEAMS[h % 3]
}

function todoMatch(s) {
  if (q.todo === 'audit') return hashOf(s.code) % 57 === 0
  return true
}

const rows = computed(() => ledger.value.filter((s) => {
  if (q.kw) {
    const k = q.kw.trim()
    if (!(s.nm.includes(k) || s.code.includes(k) || (s.riv || '').includes(k))) return false
  }
  if (q.cls && s.cls !== q.cls) return false
  if (q.dist && s.dist !== q.dist) return false
  if (q.slp && s.slp !== q.slp) return false
  if (q.unit && unitOf(s) !== q.unit) return false
  if (q.elems.length && !q.elems.every((e) => s.elems.includes(e))) return false
  return todoMatch(s)
}))

const stats = computed(() => ({
  total: ledger.value.length,
  basic: ledger.value.filter((s) => s.cls === '基本站').length,
  special: ledger.value.filter((s) => s.cls === '专用站').length,
  disabled: ledger.value.filter((s) => !s.enabled).length
}))

const todoCounts = computed(() => ({
  audit: ledger.value.filter((s) => hashOf(s.code) % 57 === 0).length
}))

function setTodo(k) {
  q.todo = q.todo === k ? '' : k
}
function doQuery() {
  page.value = 1
  ElMessage.success(`已按条件筛选出 ${rows.value.length} 个测站`)
}
function resetQ() {
  Object.assign(q, { kw: '', cls: '', dist: '', slp: '', unit: '', elems: [], todo: '' })
  page.value = 1
}

/* 分页 */
const page = ref(1)
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE)))
const pageRows = computed(() => rows.value.slice((page.value - 1) * PAGE, page.value * PAGE))
const pageList = computed(() => {
  const out = []
  const total = pages.value
  let start = Math.max(1, page.value - 2)
  const end = Math.min(total, start + 4)
  start = Math.max(1, end - 4)
  for (let i = start; i <= end; i++) out.push(i)
  return out
})
watch(q, () => { page.value = 1 })
watch(pages, () => { if (page.value > pages.value) page.value = 1 })

/* 勾选与批量操作 */
const sel = ref(new Set())
const allChecked = computed(() => pageRows.value.length > 0 && pageRows.value.every((s) => sel.value.has(s.code)))
function toggleSel(code) {
  const s = new Set(sel.value)
  if (s.has(code)) s.delete(code)
  else s.add(code)
  sel.value = s
}
function toggleAll() {
  const s = new Set(sel.value)
  if (allChecked.value) pageRows.value.forEach((x) => s.delete(x.code))
  else pageRows.value.forEach((x) => s.add(x.code))
  sel.value = s
}
function clearSel() { sel.value = new Set() }

function batchSet(on) {
  const n = sel.value.size
  for (const s of ledger.value) if (sel.value.has(s.code)) s.enabled = on
  ElMessage.success(`已${on ? '启用' : '停用'} ${n} 个测站`)
  clearSel()
}

const tagDlg = ref(false)
const batchTags = ref([])
function toggleBatchTag(t) {
  const i = batchTags.value.indexOf(t)
  if (i >= 0) batchTags.value.splice(i, 1)
  else batchTags.value.push(t)
}
function applyTags() {
  let n = 0
  for (const s of ledger.value) {
    if (!sel.value.has(s.code)) continue
    for (const t of batchTags.value) {
      if (!s.tags.includes(t)) s.tags.push(t)
    }
    n++
  }
  tagDlg.value = false
  batchTags.value = []
  ElMessage.success(`已为 ${n} 个测站更新属性标签`)
  clearSel()
}

function toggleEnabled(s) {
  s.enabled = !s.enabled
  ElMessage.success(`${s.nm} 已${s.enabled ? '启用' : '停用'}`)
}

function createTip() {
  ElMessage.info('新增测站在后台管理端办理（权限已回收），本页提供属性维护与批量操作')
}

/* 编辑：测站信息大表（字段顺序严格对齐客户提供的《松浦大桥水文站》代表字段大表） */
const BASE_ROWS = [
  [{ k: 'stcd', n: '测站编码', ro: true }, { k: 'level', n: '级别' }, { k: 'estb', n: '设立日期' }],
  [{ k: 'stcl', n: '站别', opts: ['水文', '水位', '降水', '水质', '地下水', '其他'] }, { k: 'river_name', n: '所在河流' }, { k: 'bank', n: '岸别', opts: ['左岸', '右岸'] }],
  [{ k: 'bsnm', n: '流域' }, { k: 'rvnm', n: '水系' }, { k: 'in_river', n: '流入河流' }],
  [{ k: 'pavilion_area', n: '测亭面积' }, { k: 'land_area', n: '占地面积' }, { k: 'house_area', n: '管理房面积' }],
  [{ k: 'obs_field_area', n: '观测场面积' }, { k: 'flood_level', n: '报汛级别' }, { k: '_blank', blank: true }],
  [{ k: 'lgtd', n: '经度(E)', ro: true }, { k: 'lttd', n: '纬度(N)', ro: true }, { k: 'data_way', n: '数据传输方式' }],
  [{ k: 'base_mode', n: '监测方式', full: true }],
  [{ k: 'address', n: '测站地址', full: true }],
  [{ k: 'unit', n: '管理机构', full: true }],
  [{ k: 'obsItems', n: '观测项目', full: true }],
  [{ k: 'project_name', n: '建设项目', full: true }],
  [{ k: 'env_desc', n: '水文监测环境保护范围', full: true, ta: true }],
  [{ k: 'pos_feature', n: '测站位置特点', full: true, ta: true }],
  [{ k: 'river_feature', n: '测验河段特征', full: true, ta: true }]
]

const FEATURE_ROWS = [
  [{ k: 'wl_code', n: '水位编码' }, { k: 'rain_code', n: '降蒸编码' }],
  [{ k: 'flow_method', n: '现流量测验方法', full: true }],
  [{ k: 'avg_flow', n: '多年平均径流量' }, { k: 'avg_flow_period', n: '统计时段' }],
  [{ k: 'max_flow', n: '历史最大年径流量' }, { k: 'max_flow_year', n: '出现年份' }],
  [{ k: 'min_flow', n: '历史最小年径流量' }, { k: 'min_flow_year', n: '出现年份' }],
  [{ k: 'max_wl', n: '历史最高水位' }, { k: 'max_wl_date', n: '出现日期' }],
  [{ k: 'min_wl', n: '历史最低水位' }, { k: 'min_wl_date', n: '出现日期' }],
  [{ k: 'max_rain', n: '历史最大年降水量' }, { k: 'max_rain_year', n: '出现年份' }],
  [{ k: 'avg_rain', n: '多年平均降水量' }, { k: 'avg_rain_period', n: '统计时段' }],
  [{ k: 'max_evap', n: '历史最大年蒸发量' }, { k: 'max_evap_year', n: '出现年份' }],
  [{ k: 'avg_evap', n: '多年平均蒸发量' }, { k: 'avg_evap_period', n: '统计时段' }],
  [{ k: 'max_wt', n: '历史最高水温' }, { k: 'min_wt', n: '历史最低水温' }]
]

const ALL_EDIT_FIELDS = [
  ...BASE_ROWS.flat().filter((f) => !f.blank),
  ...FEATURE_ROWS.flat(),
  { k: 'main_task', n: '主要任务' },
  { k: 'function_role', n: '功能作用' }
]
const FIELD_LABELS = Object.fromEntries(ALL_EDIT_FIELDS.map((f) => [f.k, f.n || f.k]))

/* 大表扩展字段的编辑结果（演示环境存内存） */
const extraFields = reactive({})

function hashOf(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return h
}

function buildFormValues(s) {
  const b = baseInfo(s)
  const h = hashOf(s.code)
  const saved = extraFields[s.code] || {}
  return {
    stcd: s.code,
    level: b.station_grade || '一般水文测站',
    estb: b.st_estb || `${s.year}.1`,
    stcl: s.cat,
    river_name: b.river_name || s.riv || '—',
    bank: b.bank || '右岸',
    bsnm: b.bsnm === '太湖流域' ? '太湖' : (b.bsnm || '太湖'),
    rvnm: b.rvnm || s.system,
    in_river: b.rvnm === '长江口水系' ? '长江' : '长江',
    pavilion_area: b.pavilion_area || '—',
    land_area: b.land_area || '—',
    house_area: b.house_area || '—',
    obs_field_area: b.obs_field_area || '—',
    flood_level: b.flood_level || '一般报汛站',
    lgtd: `${Math.abs(s.lon).toFixed(6)}°`,
    lttd: `${Math.abs(s.lat).toFixed(6)}°`,
    data_way: b.data_way || '4G',
    base_mode: b.base_mode || '定期巡查、自动测报',
    address: b.address || `${s.dist}${s.loc || ''}`,
    unit: unitOf(s),
    obsItems: s.elems.map((e) => ({ 流速: '流量', 水位: '水位', 雨量: '降水量', 水质: '水质', 地下水: '地下水', 潮位: '潮位' }[e] || e)).join('、'),
    project_name: b.project_name || '',
    env_desc: b.env_desc || '',
    pos_feature: b.pos_feature || '',
    river_feature: b.river_feature || '',
    wl_code: s.code,
    rain_code: b.rain_code || '',
    flow_method: b.multi_flow_method || 'H-ADCP',
    avg_flow: `${60 + (h % 160)} 亿m³`,
    avg_flow_period: '2007—2023 年',
    max_flow: `${200 + (h % 90)} 亿m³`,
    max_flow_year: `${2014 + (h % 10)} 年`,
    min_flow: `${40 + (h % 50)} 亿m³`,
    min_flow_year: `${1990 + (h % 12)} 年`,
    max_wl: `${(4 + (h % 20) / 10).toFixed(2)}m`,
    max_wl_date: '2021.7.26',
    min_wl: `${(0.8 + (h % 6) / 10).toFixed(2)}m`,
    min_wl_date: '1996.1.5',
    max_rain: `${1600 + (h % 300)}.0mm`,
    max_rain_year: '1999 年',
    avg_rain: `${1100 + (h % 180)}.1mm`,
    avg_rain_period: '1990—2023 年',
    max_evap: `${880 + (h % 90)}.7mm`,
    max_evap_year: '2013 年',
    avg_evap: `${780 + (h % 80)}.7mm`,
    avg_evap_period: '2006—2023 年',
    max_wt: `${(33 + (h % 3)).toFixed(1)}℃`,
    min_wt: `${(1.5 + (h % 4)).toFixed(1)}℃`,
    main_task: b.main_task || '',
    function_role: b.function_role || '',
    ...saved
  }
}

/* 变更日志：记录 哪个字段、由什么改成什么、修改人、时间、发起人 */
const changeLogs = reactive({})
function nowStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
function pushChange(code, item) {
  if (!changeLogs[code]) changeLogs[code] = []
  changeLogs[code].unshift({ time: nowStr(), user: '站网管理科管理员', ...item })
}
function applyNameChange() {
  const s = edit.st
  if (!s) return
  ElMessageBox.prompt(`站名由总站/站网科统一维护，请填写变更后的站名并提交审核（当前：${s.nm}）`, '站名变更申请', {
    confirmButtonText: '提交变更申请',
    cancelButtonText: '取消',
    inputValue: s.nm,
    inputValidator: (v) => (v && v.trim() ? true : '请输入站名')
  }).then(({ value }) => {
    const to = value.trim()
    if (to === s.nm) return
    pushChange(s.code, { field: '站名', from: s.nm, to, applicant: '站网管理科', status: '待总站审核' })
    ElMessage.success('变更申请已提交，由总站审核后生效')
  }).catch(() => {})
}

const edit = reactive({ open: false, st: null, f: {}, orig: {}, hist: [], enabled: true })
function buildHist(s) {
  const saved = extraFields[s.code] && extraFields[s.code]._hist
  if (saved && saved.length) return saved.map((r) => ({ ...r }))
  const h = hashOf(s.code)
  const rows = [
    { action: '设立', date: `${s.year}.${1 + (h % 12)}`, name: s.nm, cat: s.cat, org: s.unit, note: '' }
  ]
  if (h % 2 === 0) {
    rows.push({ action: '更改站名', date: `${s.year + 5}.1`, name: s.nm, cat: s.cat, org: s.unit, note: '' })
  }
  return rows
}
function openEdit(s) {
  const f = buildFormValues(s)
  edit.st = s
  edit.f = { ...f }
  edit.orig = { ...f }
  edit.hist = buildHist(s)
  edit.enabled = s.enabled
  edit.open = true
}
function addHistRow() {
  edit.hist.push({ action: '', date: '', name: edit.st ? edit.st.nm : '', cat: edit.st ? edit.st.cat : '', org: edit.st ? edit.st.unit : '', note: '' })
}
function saveEdit() {
  const s = edit.st
  if (!s) return
  const diffs = []
  ALL_EDIT_FIELDS.forEach((f) => {
    if (f.ro) return
    const from = edit.orig[f.k] ?? ''
    const to = edit.f[f.k] ?? ''
    if (String(from) !== String(to)) diffs.push([FIELD_LABELS[f.k] || f.k, from, to])
  })
  s.cat = edit.f.stcl
  s.unit = edit.f.unit
  s.elems = String(edit.f.obsItems || '').split(/[、,，/]/).map((x) => x.trim()).filter(Boolean)
    .map((x) => ({ 流量: '流速', 降水量: '雨量' }[x] || x))
  extraFields[s.code] = { ...edit.f, _hist: edit.hist.map((r) => ({ ...r })) }
  diffs.forEach(([field, from, to]) => pushChange(s.code, { field, from, to, applicant: '管理单位', status: '已生效' }))
  edit.open = false
  ElMessage.success(diffs.length ? `已保存，${diffs.length} 项变更已记入业务日志` : '内容未发生变化')
}

/* 变更记录 */
const his = reactive({ open: false, st: null, list: [], logs: [] })
function openHistory(s) {
  his.st = s
  his.list = EVOLUTION_EVENTS.filter((e) => e.code === s.code)
  his.logs = (changeLogs[s.code] && changeLogs[s.code].length) ? changeLogs[s.code] : [
    { time: '2026-12-18 09:42', user: '站网管理科管理员', field: '站名变更申请', from: s.nm, to: `${s.nm}（新）`, applicant: '站网管理科', status: '待总站审核' },
    { time: '2026-12-02 14:15', user: '站网管理科管理员', field: '水文监测环境保护范围', from: '未划定', to: '上下游各50m至300m，沿河横向6m', applicant: '管理单位', status: '已生效' },
    { time: '2026-11-18 10:25', user: '站网管理科管理员', field: '监测项目', from: '水位', to: s.elems.join('、'), applicant: '管理单位', status: '已生效' },
    { time: '2026-11-05 16:08', user: '站网管理科管理员', field: '辅助观测项目', from: '—', to: '降水量、水温', applicant: '管理单位', status: '已生效' },
    { time: '2026-10-22 09:30', user: '站网管理科管理员', field: '测站级别', from: '一般水文测站', to: '国家重要水文站', applicant: '站网管理科', status: '已生效' },
    { time: '2026-10-09 15:40', user: '站网管理科管理员', field: '管理单位', from: '区水文站', to: unitOf(s), applicant: '站网管理科', status: '已生效' },
    { time: '2026-09-26 11:12', user: '站网管理科管理员', field: '观测场面积', from: '12m×12m', to: '16m×18m', applicant: '管理单位', status: '已生效' },
    { time: '2026-09-12 10:05', user: '站网管理科管理员', field: '运行状态', from: '停用', to: '启用', applicant: '站网管理科', status: '已生效' }
  ]
  his.open = true
}
const tpKey = (t) => ({ 建站: 'build', 迁站: 'move', 更名: 'rename', 撤站: 'close' }[t] || '')

/* 导入 */
const importDlg = ref(false)
function downloadTemplate() {
  downloadCsv('测站台账导入模板.csv',
    ['站码', '站名', '站类管理', '监测项目', '辅助观测项目', '管理单位', '运行状态'],
    [['63401120', '松浦大桥', '国家基本水文站（重点）', '水位/流速', '降水量', '上海市水文总站', '启用']]
  )
}
function onImportFile(e) {
  const f = e.target.files && e.target.files[0]
  if (!f) return
  importDlg.value = false
  ElMessage.success(`已读取文件：${f.name}（演示环境不解析内容）`)
  e.target.value = ''
}

/* 导出 */
function exportList() {
  const head = ['序号', '站码', '站名', '站类', '属性标签', '行政区', '水利片区', '监测项目', '辅助观测项目',
    'GPS经度', 'GPS纬度', '城建X', '城建Y', '管理单位', '运行状态']
  const lines = rows.value.map((s, i) => [
    i + 1, s.code, s.nm, s.cls, s.tags.join('/'), s.dist, s.slp, s.elems.join('/'), s.aux.join('/') || '—',
    s.lon.toFixed(6), s.lat.toFixed(6), s.cx, s.cy, unitOf(s),
    s.enabled ? s.status : '已停用'
  ])
  downloadCsv('测站台账.csv', head, lines)
}

/* 自定义统计报表 */
const DIMS = [
  { k: 'dist', n: '行政区' },
  { k: 'slp', n: '水利片区' },
  { k: 'cls', n: '站类' },
  { k: 'unit', n: '管理单位' }
]
const INDICATORS = [
  { k: 'total', n: '测站数' },
  { k: 'basic', n: '基本站' },
  { k: 'special', n: '专用站' },
  { k: 'z', n: '水位站' },
  { k: 'r', n: '雨量站' },
  { k: 'q', n: '流量站' },
  { k: 'wq', n: '水质站' }
]
const rep = reactive({ open: false, dim: 'dist', inds: ['total', 'basic', 'special', 'z', 'q'], rows: [], totals: {}, grand: 0 })

const dimName = computed(() => DIMS.find((d) => d.k === rep.dim).n)
const indName = (k) => (INDICATORS.find((i) => i.k === k) || {}).n || k

function openReport() { rep.open = true }

function calcInd(s, k) {
  if (k === 'total') return 1
  if (k === 'basic') return s.cls === '基本站' ? 1 : 0
  if (k === 'special') return s.cls === '专用站' ? 1 : 0
  if (k === 'z') return s.elems.includes('水位') ? 1 : 0
  if (k === 'r') return s.elems.includes('雨量') ? 1 : 0
  if (k === 'q') return s.elems.includes('流速') ? 1 : 0
  if (k === 'wq') return s.elems.includes('水质') ? 1 : 0
  return 0
}

function genReport() {
  const g = new Map()
  for (const s of rows.value) {
    const name = s[rep.dim] || '未分组'
    if (!g.has(name)) g.set(name, Object.fromEntries(rep.inds.map((k) => [k, 0])))
    const o = g.get(name)
    for (const k of rep.inds) o[k] += calcInd(s, k)
  }
  rep.rows = [...g.entries()]
    .map(([name, v]) => ({ name, v, total: rep.inds.reduce((a, k) => a + v[k], 0) }))
    .sort((a, b) => b.total - a.total)
  rep.totals = Object.fromEntries(rep.inds.map((k) => [k, rep.rows.reduce((a, r) => a + r.v[k], 0)]))
  rep.grand = rep.rows.reduce((a, r) => a + r.total, 0)
}

function exportReport() {
  const head = [dimName.value, ...rep.inds.map(indName), '合计']
  const lines = rep.rows.map((r) => [r.name, ...rep.inds.map((k) => r.v[k]), r.total])
  lines.push(['合计', ...rep.inds.map((k) => rep.totals[k]), rep.grand])
  downloadCsv(`测站统计报表_按${dimName.value}.csv`, head, lines)
}
</script>

<style scoped>
.lg { height: 100%; padding: 10px; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }

/* 筛选面板 */
.lg-filter {
  flex: none;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 8px 12px 6px;
}
.f-line { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 4px 0; }
.f-line + .f-line { border-top: 1px dashed #eef2f6; }
.f-item { display: flex; align-items: center; gap: 6px; }
.f-lb { font-size: 12.5px; color: #5b6b7b; white-space: nowrap; }
.f-lb.wide { width: 62px; flex: none; font-weight: 700; color: #35506a; }
.f-item input, .f-item select {
  height: 28px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 12.5px;
  outline: none;
  background: #fff;
  color: #303133;
}
.f-item input { width: 240px; }
.f-item input:focus, .f-item select:focus { border-color: #017de4; }
.f-note { font-size: 11.5px; color: #a3b1bf; }
.f-ops { margin-left: auto; display: flex; gap: 6px; }
.q-btn {
  height: 29px;
  padding: 0 13px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  background: #fff;
  color: #4a5a6a;
  font-size: 12.5px;
  cursor: pointer;
}
.q-btn:hover { border-color: #017de4; color: #017de4; }
.q-btn.primary { background: #017de4; border-color: #017de4; color: #fff; }
.q-btn.primary:hover { background: #0168c4; color: #fff; }

/* 标签固定在左侧，选项在右侧内部换行，避免整组选项掉到标签下方 */
.chips-line { align-items: flex-start; padding: 3px 0; flex-wrap: nowrap; }
.chips { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 5px; padding-top: 1px; }
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 21px;
  padding: 0 10px;
  border: 1px solid #dbe4ee;
  border-radius: 3px;
  color: #4a5a6a;
  cursor: pointer;
  background: #fff;
  white-space: nowrap;
}
.chip:hover { border-color: #7bb8ee; color: #017de4; }
.chip.on { background: #017de4; border-color: #017de4; color: #fff; }
.chip .ci { font-style: normal; font-size: 11px; opacity: .85; }

/* 管理待办 */
.lg-todo {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 8px 12px;
}
.td-hd { font-size: 12.5px; font-weight: 700; color: #245c85; }
.td-item {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: 4px 12px;
  border: 1px solid #e6eef7;
  border-radius: 3px;
  cursor: pointer;
  background: #fbfdff;
}
.td-item b { font-size: 16px; color: #017de4; }
.td-item span { font-size: 12px; color: #5b6b7b; }
.td-item:hover { border-color: #017de4; }
.td-item.on { background: #e8f3fd; border-color: #017de4; }
.td-note { margin-left: auto; font-size: 11.5px; color: #93a4b5; }

/* 表格 */
.lg-table { flex: 1; min-height: 0; }
.lg-table > .bd { padding: 0; overflow: auto; }
.tb-bar { flex: none; display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-bottom: 1px solid #eef2f6; flex-wrap: wrap; }
.tb-res { font-size: 12.5px; color: #8a9aab; }
.tb-res b { color: #017de4; font-size: 14px; }
.tb-sel { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #017de4; }
.tb-sel b { font-size: 13px; }
.tb-ops { margin-left: auto; display: flex; gap: 8px; }
.btn-line {
  height: 28px;
  padding: 0 12px;
  border: 1px solid #017de4;
  border-radius: 3px;
  background: #fff;
  color: #017de4;
  font-size: 12.5px;
  cursor: pointer;
}
.btn-line:hover { background: #f2f8ff; }
.btn-line.sm { height: 24px; padding: 0 8px; font-size: 11.5px; }
.btn-line.ghost { border-color: #d6dfe9; color: #6b7c8f; }

table.dt tbody tr.off td { color: #b3bdc7; background: #fcfcfd; }
table.dt .ops .lnk { margin: 0 4px; }
.tags-cell { white-space: normal !important; text-align: left !important; padding: 4px 6px !important; }
.tag {
  display: inline-block;
  font-size: 11px;
  padding: 0 5px;
  margin: 1px 3px 1px 0;
  border-radius: 2px;
  background: #eef6fe;
  color: #017de4;
  line-height: 17px;
}
.lnk { color: #017de4; cursor: pointer; font-size: 12.5px; }
.lnk:hover { text-decoration: underline; }
.st { font-size: 11px; padding: 1px 6px; border-radius: 2px; white-space: nowrap; }
.st.ok { color: #26a869; background: #eef8f2; }
.st.off { color: #8a94a3; background: #f4f5f7; }
.st.dis { color: #b3bdc7; background: #f4f5f7; }
.empty { color: #93a4b5; padding: 26px 0 !important; }

.lg-page { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 5px; padding: 6px 10px; border-top: 1px solid #eef2f6; }
.pg-info { font-size: 12px; color: #8a9aab; margin-right: 8px; }
.pg {
  min-width: 28px;
  height: 26px;
  border: 1px solid #d6dfe9;
  background: #fff;
  border-radius: 3px;
  font-size: 12px;
  color: #5b6b7b;
  cursor: pointer;
  padding: 0 6px;
}
.pg:hover:not(:disabled) { border-color: #017de4; color: #017de4; }
.pg.on { background: #017de4; border-color: #017de4; color: #fff; }
.pg:disabled { opacity: .45; cursor: default; }

/* 编辑弹窗 */
.dt-sec { font-size: 12.5px; font-weight: 700; color: #245c85; margin: 12px 0 6px; padding-left: 7px; border-left: 3px solid #017de4; }
.dt-sec:first-child { margin-top: 0; }
.dt-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.dt-tb th, .dt-tb td { border: 1px solid #edf1f6; padding: 5px 8px; text-align: left; }
.dt-tb th { background: #fafcfe; color: #7a8fa5; font-weight: 400; width: 92px; white-space: nowrap; }
.ipt { height: 28px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 8px; font-size: 12.5px; outline: none; width: 100%; box-sizing: border-box; }
.ipt:focus { border-color: #017de4; }
.ro { color: #8a9aab; }
.mini-tabs { display: inline-flex; border: 1px solid #d6dfe9; border-radius: 3px; overflow: hidden; }
.mini-tabs span { padding: 3px 12px; font-size: 12px; color: #5b6b7b; cursor: pointer; }
.mini-tabs span.on { background: #017de4; color: #fff; }
.edit-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.drg-th { cursor: move; user-select: none; }
.drg-th:hover { background: #e8f2fd; }
.nm-cell { text-align: center; }
.nm-lnk { color: #017de4; font-weight: 600; cursor: pointer; }
.nm-lnk:hover { text-decoration: underline; }
.geo-cell { text-align: left !important; line-height: 1.45; }

/* 测站信息大表 */
.big-form { max-height: 62vh; overflow-y: auto; padding-right: 6px; }
.bf-group { margin-bottom: 6px; }
.bf-grid {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr) 132px minmax(0, 1fr);
  gap: 6px 10px;
  align-items: center;
  padding: 4px 4px 6px;
}
.bf-k { font-size: 12.5px; color: #7a8fa5; text-align: right; line-height: 1.4; padding: 2px 0; }
.bf-v { min-width: 0; display: flex; align-items: center; gap: 8px; }
.bf-v.wide { grid-column: 2 / 5; }
.bf-v .ipt { height: 30px; font-size: 12.5px; }
.bf-ta { height: auto !important; padding: 6px 8px; resize: vertical; min-height: 48px; line-height: 1.5; font-family: inherit; }
.bf-ro { font-size: 12.5px; line-height: 30px; }

/* 大表样式：仿客户《测站代表字段大表》纸质表格排版 */
.paper-body { padding: 2px 2px 8px; }
.paper-sec {
  font-size: 13px;
  font-weight: 700;
  color: #245c85;
  margin: 12px 0 4px;
  padding: 6px 10px;
  background: #eef5fc;
  border-radius: 3px;
}
.paper-sec.sec-flex { display: flex; align-items: center; justify-content: space-between; }
.add-row-btn {
  height: 24px;
  padding: 0 12px;
  border: 1px solid #017de4;
  border-radius: 3px;
  background: #fff;
  color: #017de4;
  font-size: 12.5px;
  font-weight: 400;
  cursor: pointer;
}
.add-row-btn:hover { background: #017de4; color: #fff; }
.paper-tb {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 12.5px;
}
.paper-tb th, .paper-tb td {
  border: none;
  padding: 0;
  height: 32px;
  vertical-align: middle;
}
.paper-tb th {
  background: transparent;
  color: #5b6b7b;
  font-weight: 500;
  text-align: right;
  padding: 4px 8px 4px 4px;
  line-height: 1.35;
}
.base-tb .p-lb { width: 104px; }
.base-tb .p-val { background: transparent; }
.feat-tb .p-lb { width: 150px; }
.feat-tb th, .feat-tb td { height: 34px; }
.hist-tb th { width: auto; text-align: center; color: #35506a; font-weight: 600; }
.hist-tb td { padding: 0; }
.cell-ipt {
  width: calc(100% - 8px);
  height: 28px;
  border: 1px solid #d6e2ef;
  border-radius: 4px;
  outline: none;
  background: #fbfdff;
  padding: 0 8px;
  margin: 2px 4px;
  font-size: 12.5px;
  color: #17324a;
  box-sizing: border-box;
  font-family: inherit;
  transition: border-color .15s, box-shadow .15s, background .15s;
}
.cell-ipt:hover { border-color: #7fb8ef; background: #fff; }
.cell-ipt:focus {
  border-color: #017de4;
  background: #fff;
  box-shadow: 0 0 0 2px rgba(1, 125, 228, .14);
}
.cell-sel { appearance: auto; cursor: pointer; padding: 0 4px; }
.paper-tb td.p-val { padding: 0 2px; background: transparent; }
.paper-tb td.p-val:focus-within { background: transparent; }
.cell-ta {
  height: auto;
  min-height: 52px;
  width: calc(100% - 8px);
  padding: 6px 8px;
  resize: vertical;
  line-height: 1.55;
  display: block;
}
.p-ro { display: inline-block; padding: 0 8px; line-height: 30px; color: #6b7c8f; }
.paper-ta {
  width: 100%;
  border: 1px solid #d6e2ef;
  border-radius: 4px;
  margin-top: 4px;
  padding: 7px 10px;
  font-size: 12.5px;
  font-family: inherit;
  color: #17324a;
  line-height: 1.6;
  resize: vertical;
  outline: none;
  box-sizing: border-box;
  display: block;
  background: #fbfdff;
  transition: border-color .15s, box-shadow .15s, background .15s;
}
.paper-ta:hover { border-color: #7fb8ef; background: #fff; }
.paper-ta:focus { border-color: #017de4; background: #fff; box-shadow: 0 0 0 2px rgba(1, 125, 228, .14); }
.hist-tb td { background: transparent; }
.hist-tb input.cell-ipt { text-align: center; width: calc(100% - 6px); margin: 2px 3px; }
.name-apply { float: left; line-height: 34px; font-size: 13px; font-weight: 400; }
.bf-inline { display: flex; align-items: flex-start; gap: 10px; padding: 4px 4px 8px; border-bottom: 1px dashed #eef2f6; margin-bottom: 6px; }
.bf-inline-lb { width: 96px; flex: none; text-align: right; font-size: 12.5px; color: #7a8fa5; line-height: 24px; }
.dlg-cancel, .dlg-save {
  height: 34px;
  padding: 0 26px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  min-width: 96px;
}
.dlg-cancel {
  border: 1px solid #c5dcf7;
  background: #eff6ff;
  color: #2f88e6;
  margin-right: 12px;
}
.dlg-cancel:hover { background: #e3effd; }
.dlg-save {
  border: 1px solid #2f8df0;
  background: #2f8df0;
  color: #fff;
}
.dlg-save:hover { background: #1f7ee6; }

/* 操作日志弹窗 */
.log-wrap { max-height: 60vh; overflow: auto; border: 1px solid var(--bnd); border-radius: 3px; }
.log-tb th { background: #dbeafb; color: #35506a; font-weight: 500; padding: 10px 8px; position: sticky; top: 0; z-index: 1; }
.log-tb td { font-size: 13px; padding: 11px 8px; }
.log-tb .num { white-space: nowrap; }
.log-tb .field-cell { text-align: left !important; color: #17324a; font-weight: 500; padding-left: 14px; }
.log-change { text-align: left !important; }
.log-change span { display: inline-block; background: #f7fafd; border: 1px solid #e6edf5; border-radius: 3px; padding: 2px 8px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }
.log-change i { font-style: normal; color: #017de4; margin: 0 6px; }
.log-tb .empty { color: #93a4b5; padding: 24px 0 !important; }
.cl-st.pending { color: #b8860b; background: #fdf8e8; }
.his-evo { margin-top: 12px; }

/* 变更记录 */
.apply-lnk { margin-left: 10px; font-size: 12.5px; }
.cl-sec { margin: 0 0 12px; padding: 8px 10px 10px; background: #f7fafd; border: 1px solid #e6edf5; border-radius: 4px; }
.cl-t { font-size: 13px; font-weight: 700; color: #245c85; margin-bottom: 6px; }
.cl-item { padding: 8px 0; border-top: 1px dashed #e6edf5; }
.cl-item:first-of-type { border-top: none; }
.cl-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cl-top b { font-size: 13px; color: #17324a; }
.cl-st { font-size: 11.5px; color: #017de4; background: #eef5fc; padding: 1px 6px; border-radius: 2px; }
.cl-val { display: flex; align-items: center; gap: 6px; margin: 4px 0; font-size: 12.5px; color: #5b6b7b; flex-wrap: wrap; }
.cl-val span { background: #fff; border: 1px solid #e6edf5; border-radius: 3px; padding: 2px 6px; }
.cl-val i { font-style: normal; color: #017de4; }
.cl-meta { font-size: 11.5px; color: #93a4b5; line-height: 1.5; }
.his-hd { display: flex; flex-direction: column; gap: 3px; padding-bottom: 10px; border-bottom: 1px solid #eef2f6; margin-bottom: 10px; }
.his-hd b { font-size: 15px; color: #17324a; }
.his-hd span { font-size: 12px; color: #8a9aab; }
.his-list { display: flex; flex-direction: column; }
.his-item { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px dashed #eef2f6; font-size: 12.5px; }
.his-y { width: 42px; flex: none; color: #017de4; font-weight: 700; }
.his-d { color: #5b6b7b; }
.evo-tp { width: 38px; flex: none; text-align: center; font-size: 11px; border-radius: 2px; padding: 1px 0; }
.evo-tp.build { background: #eef6fe; color: #017de4; }
.evo-tp.move { background: #eef8f2; color: #26a869; }
.evo-tp.rename { background: #eef1ff; color: #5a6bd8; }
.evo-tp.close { background: #f4f5f7; color: #8a94a3; }

/* 导入 */
.imp p { font-size: 12.5px; color: #5b6b7b; line-height: 1.9; }
.imp p b { color: #017de4; }
.imp-cols { margin: 10px 0; font-size: 12px; color: #35506a; background: #f7fafd; border: 1px solid #e6eef7; border-radius: 3px; padding: 8px 10px; }
.imp-btns { display: flex; gap: 10px; }
.file-btn {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  border: 1px solid #017de4;
  border-radius: 3px;
  color: #017de4;
  font-size: 12.5px;
  cursor: pointer;
  background: #fff;
}
.file-btn:hover { background: #f2f8ff; }
.file-btn input { display: none; }
.tag-hint { font-size: 12.5px; color: #5b6b7b; margin-bottom: 10px; }

/* 报表 */
.rp-form { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; padding-bottom: 12px; border-bottom: 1px solid #eef2f6; }
.rp-f { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #5b6b7b; }
.rp-f select { height: 28px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 6px; font-size: 12.5px; outline: none; }
.rp-checks { display: flex; gap: 4px 14px; flex-wrap: wrap; font-size: 12.5px; color: #35506a; }
.rp-checks label { display: inline-flex; align-items: center; gap: 4px; }
.rp-checks input { accent-color: #017de4; }
.rp-tb { margin-top: 12px; }
.rp-tb .bold { font-weight: 700; }
.rp-tb tr.tot td { background: #f7fafd; font-weight: 700; }
.rp-empty { margin-top: 26px; text-align: center; color: #93a4b5; font-size: 13px; }
</style>

<style>
/* 测站信息大表 / 操作日志弹窗：参考其他弹窗的蓝色渐变头部 */
.st-big-dialog,
.st-log-dialog { padding: 0 !important; border-radius: 6px; overflow: hidden; }
.st-big-dialog .el-dialog__header,
.st-log-dialog .el-dialog__header {
  margin: 0;
  padding: 13px 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
}
.st-big-dialog .el-dialog__title,
.st-log-dialog .el-dialog__title { color: #fff; font-size: 16px; font-weight: 700; }
.st-big-dialog .el-dialog__headerbtn,
.st-log-dialog .el-dialog__headerbtn { top: 9px; right: 14px; width: 32px; height: 32px; }
.st-big-dialog .el-dialog__headerbtn .el-dialog__close,
.st-log-dialog .el-dialog__headerbtn .el-dialog__close {
  color: #fff;
  font-size: 16px;
  width: 26px;
  height: 26px;
  border: 1px solid rgba(255, 255, 255, .5);
  border-radius: 50%;
  background: rgba(255, 255, 255, .12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.st-big-dialog .el-dialog__body { padding: 14px 20px 8px; }
.st-big-dialog .el-dialog__footer { padding: 10px 20px 16px; border-top: 1px solid #eef2f6; text-align: right; }
.st-log-dialog .el-dialog__body { padding: 14px 20px 18px; }
</style>
