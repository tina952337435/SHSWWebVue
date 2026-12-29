<template>
  <div class="sg">
    <!-- 左侧：自定义分组树（站网 → 行政分区 / 水利片区 / 管理单位 / 测站级别 → 具体分组） -->
    <div class="sg-left">
      <div class="sg-ops">
        <button class="op-btn primary" type="button" @click="addNode">增加(节点)</button>
        <button class="op-btn primary" type="button" @click="addChild">增加(子节点)</button>
        <button class="op-btn" type="button" @click="renameNode">编辑(节点)</button>
        <button class="op-btn" type="button" @click="removeNode">删除</button>
      </div>
      <div class="sg-tree">
        <div class="tn-row root">
          <span class="arrow">▾</span>
          <span class="ico">▣</span>
          <span class="nm">站网</span>
        </div>
        <template v-for="g in tree" :key="g.id">
          <div
            class="tn-row folder lv1"
            :class="{ on: activeId === g.id }"
            @click="pickFolder(g)"
          >
            <span class="arrow" @click.stop="toggle(g.id)">{{ openIds[g.id] === false ? '▸' : '▾' }}</span>
            <span class="ico">▣</span>
            <span class="nm">{{ g.name }}</span>
            <span class="cnt">{{ (g.children || []).length }}</span>
          </div>
          <template v-if="openIds[g.id] !== false">
            <div
              v-for="c in g.children || []"
              :key="c.id"
              class="tn-row leaf"
              :class="{ on: activeId === c.id }"
              @click="pickNode(c)"
            >
              <span class="ico">▤</span>
              <span class="nm">{{ c.name }}</span>
              <span class="cnt">{{ (c.codes || []).length }}</span>
            </div>
          </template>
        </template>
      </div>
    </div>

    <!-- 中间：全部测站（待选） -->
    <div class="sg-mid">
      <div class="type-bar">
        <span class="tb-lb">类型：</span>
        <label v-for="t in TYPES" :key="t.k" class="tb-chk">
          <input v-model="types[t.k]" type="checkbox" />{{ t.k }}
        </label>
      </div>
      <div class="card sg-table">
        <div class="bd">
          <table class="dt">
            <thead>
              <tr>
                <th style="width: 42px"><input type="checkbox" :checked="allChecked" @change="toggleAll" /></th>
                <th style="width: 52px">序号</th>
                <th style="width: 96px">站码</th>
                <th>站名</th>
                <th v-for="t in TYPES" :key="t.k" style="width: 74px">{{ t.k }}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td></td>
                <td></td>
                <td colspan="3"><input v-model="kw" class="search-ipt" type="text" placeholder="站名 / 站码" /></td>
                <td v-for="t in TYPES" :key="t.k"></td>
              </tr>
              <tr v-for="(s, i) in midPageRows" :key="s.code" :class="{ picked: checked.has(s.code) }" @click="togglePick(s.code)">
                <td><input type="checkbox" :checked="checked.has(s.code)" @click.stop="togglePick(s.code)" /></td>
                <td class="muted">{{ (midPage - 1) * PAGE + i + 1 }}</td>
                <td>{{ s.code }}</td>
                <td class="nm-lnk">{{ s.nm }}</td>
                <td v-for="t in TYPES" :key="t.k">{{ t.test(s) ? '√' : '' }}</td>
              </tr>
              <tr v-if="!midPageRows.length">
                <td :colspan="4 + TYPES.length" class="empty">暂无数据</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="pg-bar">
          <span>第 {{ midPage }} / {{ midPages }} 页，共 {{ candidates.length }} 站</span>
          <button :disabled="midPage === 1" @click="midPage--">上一页</button>
          <button :disabled="midPage === midPages" @click="midPage++">下一页</button>
        </div>
      </div>
      <div class="save-row">
        <button class="save-btn" type="button" :disabled="!curGroup" @click="saveGroup">保存</button>
      </div>
    </div>

    <!-- 右侧：当前分组已选测站 -->
    <div class="sg-right">
      <div class="type-bar">
        <span class="tb-lb">类型：</span>
        <label v-for="t in TYPES" :key="t.k" class="tb-chk">
          <input v-model="types[t.k]" type="checkbox" />{{ t.k }}
        </label>
      </div>
      <div class="card sg-table">
        <div class="bd">
          <table class="dt">
            <thead>
              <tr>
                <th style="width: 52px">序号</th>
                <th style="width: 96px">站码</th>
                <th>站名</th>
                <th style="width: 74px">排序</th>
                <th style="width: 84px">基本操作</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td></td>
                <td colspan="2"><input v-model="rightKw" class="search-ipt" type="text" placeholder="站名 / 站码" /></td>
                <td></td>
                <td></td>
              </tr>
              <tr v-for="(s, i) in rightRows" :key="s.code">
                <td class="muted">{{ i + 1 }}</td>
                <td>{{ s.code }}</td>
                <td class="nm-lnk">{{ s.nm }}</td>
                <td>{{ s.svgSort }}</td>
                <td>
                  <button class="del-btn" type="button" title="移出分组" @click="removeFromGroup(s.code)">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" />
                    </svg>
                  </button>
                </td>
              </tr>
              <tr v-if="!rightRows.length">
                <td colspan="5" class="empty">请选择左侧分组并添加测站</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { STATIONS, DISTRICTS, ALL_SLPS, ALL_CLASSES, hashStr } from '@/data/stationNetwork'

const PAGE = 15
const KEY = 'shsw-station-groups-v2'

/* 站点类型（列与筛选） */
const TYPES = [
  { k: '水位站', test: (s) => s.elems.includes('水位') },
  { k: '雨量站', test: (s) => s.elems.includes('雨量') },
  { k: '泵站', test: (s) => hashStr(s.code + 'pump') % 7 === 0 },
  { k: '闸站', test: (s) => s.tags.includes('闸站') || hashStr(s.code + 'gate') % 9 === 0 },
  { k: '气象站', test: (s) => hashStr(s.code + 'wx') % 11 === 0 }
]
const types = reactive({ 水位站: true, 雨量站: true, 泵站: true, 闸站: true, 气象站: true })

/* 管理单位（与站网一张图一致） */
const ZONGDUI_TEAMS = ['松浦监测中队', '吴淞监测中队', '苏州河监测中队']
const DISTRICT_UNITS = [
  '浦东新区水文水资源管理事务中心',
  '闵行区水文站', '宝山区水文站', '嘉定区水文站', '金山区水文站',
  '松江区水文站', '青浦区水文勘测队', '奉贤区水文站', '崇明区水文站'
]
const UNIT_OPTIONS = [...ZONGDUI_TEAMS, ...DISTRICT_UNITS]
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
  if (UNIT_OPTIONS.includes(s.unit)) return s.unit
  const du = DISTRICT_UNIT_MAP[s.dist]
  const h = hashStr(s.code + 'mgmt')
  if (du && h % 5 < 3) return du
  return ZONGDUI_TEAMS[h % 3]
}

/* 默认分组树：站网 → 行政分区 / 水利片区 / 管理单位 / 测站级别 → 具体站点分组 */
function codesBy(pred, n = 12) {
  return STATIONS.filter(pred).slice(0, n).map((s) => s.code)
}
function leaf(id, name, pred) {
  return { id, name, codes: codesBy(pred) }
}
function defaultTree() {
  return [
    {
      id: 'dist',
      name: '行政分区',
      children: DISTRICTS.map((d, i) => leaf('dist-' + i, d, (s) => s.dist === d))
    },
    {
      id: 'slp',
      name: '水利片区',
      children: ALL_SLPS.map((p, i) => leaf('slp-' + i, p, (s) => s.slp === p))
    },
    {
      id: 'unit',
      name: '管理单位',
      children: UNIT_OPTIONS.map((u, i) => leaf('unit-' + i, u, (s) => unitOf(s) === u))
    },
    {
      id: 'cls',
      name: '测站级别',
      children: ALL_CLASSES.map((c, i) => leaf('cls-' + i, c, (s) => s.cls === c || (c === '辅助站' && s.cls === '辅助站')))
    }
  ]
}

function loadTree() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch (e) { /* 忽略 */ }
  return defaultTree()
}
const tree = ref(loadTree())
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(tree.value)) } catch (e) { /* 忽略 */ }
}

const openIds = reactive({})
function toggle(id) {
  openIds[id] = openIds[id] === false ? true : false
}

function findNode(id) {
  for (const g of tree.value) {
    if (g.id === id) return { node: g, parent: null, list: tree.value, isFolder: true }
    for (const c of g.children || []) {
      if (c.id === id) return { node: c, parent: g, list: g.children, isFolder: false }
    }
  }
  return null
}

/* 默认选中第一个具体分组，保证页面有数据展示 */
const firstLeaf = () => {
  for (const g of tree.value) {
    if (g.children && g.children.length) return g.children[0]
  }
  return null
}
const activeId = ref(firstLeaf() ? firstLeaf().id : '')
const curGroup = computed(() => {
  const r = findNode(activeId.value)
  return r && !r.isFolder ? r.node : null
})
const working = ref([])
watch(curGroup, (g) => {
  working.value = g ? [...(g.codes || [])] : []
}, { immediate: true })

function pickFolder(g) {
  activeId.value = g.id
  checked.value = new Set()
}
function pickNode(c) {
  activeId.value = c.id
  checked.value = new Set()
}

/* 分组树操作 */
async function addNode() {
  try {
    const { value } = await ElMessageBox.prompt('请输入节点名称（如：专项规划）', '增加节点', { confirmButtonText: '确定', cancelButtonText: '取消' })
    const name = (value || '').trim()
    if (!name) return
    tree.value.push({ id: 'g' + Date.now(), name, children: [] })
    persist()
  } catch (e) { /* 取消 */ }
}
async function addChild() {
  const r = findNode(activeId.value)
  if (!r) { ElMessage.warning('请先选择一个节点'); return }
  const parent = r.isFolder ? r.node : r.parent
  if (!parent) { ElMessage.warning('请在站网下的分类节点上增加子节点'); return }
  try {
    const { value } = await ElMessageBox.prompt('请输入子节点名称', '增加子节点', { confirmButtonText: '确定', cancelButtonText: '取消' })
    const name = (value || '').trim()
    if (!name) return
    if (!parent.children) parent.children = []
    parent.children.push({ id: 'g' + Date.now(), name, codes: [] })
    activeId.value = parent.children[parent.children.length - 1].id
    openIds[parent.id] = true
    persist()
  } catch (e) { /* 取消 */ }
}
async function renameNode() {
  const r = findNode(activeId.value)
  if (!r) return
  try {
    const { value } = await ElMessageBox.prompt('请输入新的名称', '编辑节点', { inputValue: r.node.name, confirmButtonText: '确定', cancelButtonText: '取消' })
    const name = (value || '').trim()
    if (!name) return
    r.node.name = name
    persist()
  } catch (e) { /* 取消 */ }
}
function removeNode() {
  const r = findNode(activeId.value)
  if (!r) return
  ElMessageBox.confirm(`确认删除「${r.node.name}」吗？`, '提示', { type: 'warning' }).then(() => {
    r.list.splice(r.list.indexOf(r.node), 1)
    const f = firstLeaf()
    activeId.value = f ? f.id : ''
    persist()
    ElMessage.success('已删除')
  }).catch(() => {})
}

/* 中间：全部测站（未加入当前分组） */
const kw = ref('')
const checked = ref(new Set())
const typeOk = (s) => TYPES.some((t) => types[t.k] && t.test(s))
const candidates = computed(() => {
  const inGroup = new Set(working.value)
  const k = kw.value.trim()
  return STATIONS.filter((s) => !inGroup.has(s.code) && typeOk(s) && (!k || s.nm.includes(k) || s.code.includes(k)))
})
const midPage = ref(1)
const midPages = computed(() => Math.max(1, Math.ceil(candidates.value.length / PAGE)))
const midPageRows = computed(() => candidates.value.slice((midPage.value - 1) * PAGE, midPage.value * PAGE))
watch([kw, types], () => { midPage.value = 1 })
watch(candidates, () => { if (midPage.value > midPages.value) midPage.value = 1 })

const allChecked = computed(() => midPageRows.value.length > 0 && midPageRows.value.every((s) => checked.value.has(s.code)))
function togglePick(code) {
  const s = new Set(checked.value)
  if (s.has(code)) s.delete(code)
  else s.add(code)
  checked.value = s
}
function toggleAll() {
  const s = new Set(checked.value)
  if (allChecked.value) midPageRows.value.forEach((x) => s.delete(x.code))
  else midPageRows.value.forEach((x) => s.add(x.code))
  checked.value = s
}

/* 右侧：当前分组已选测站 */
const rightKw = ref('')
const rightRows = computed(() => {
  const k = rightKw.value.trim()
  return working.value
    .map((code) => STATIONS.find((s) => s.code === code))
    .filter(Boolean)
    .filter((s) => typeOk(s) && (!k || s.nm.includes(k) || s.code.includes(k)))
    .map((s, i) => ({ ...s, svgSort: i + 1 }))
})
function removeFromGroup(code) {
  working.value = working.value.filter((c) => c !== code)
}

/* 保存：把中间勾选的站加入当前分组 */
function saveGroup() {
  const g = curGroup.value
  if (!g) { ElMessage.warning('请先在左侧选择一个具体分组'); return }
  const add = [...checked.value]
  if (add.length) {
    working.value = [...working.value, ...add]
    checked.value = new Set()
  }
  g.codes = [...working.value]
  persist()
  ElMessage.success(add.length ? `已保存，新增 ${add.length} 个测站到「${g.name}」` : '已保存当前分组')
}
</script>

<style scoped>
.sg { height: 100%; padding: 10px; display: flex; gap: 10px; overflow: hidden; background: #f5f7fa; }

/* 左：分组树 */
.sg-left { width: 270px; flex: none; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; display: flex; flex-direction: column; overflow: hidden; }
.sg-ops { flex: none; display: flex; flex-wrap: wrap; gap: 6px; padding: 10px; border-bottom: 1px solid #eef2f6; }
.op-btn { height: 28px; padding: 0 10px; border: 1px solid #bcd9f7; border-radius: 3px; background: #f5faff; color: #2b7be0; font-size: 12.5px; cursor: pointer; }
.op-btn:hover { background: #e8f3ff; }
.op-btn.primary { background: #2b8df0; border-color: #2b8df0; color: #fff; }
.op-btn.primary:hover { background: #1f7ee6; }
.sg-tree { flex: 1; overflow: auto; padding: 6px 4px; }
.tn-row { display: flex; align-items: center; gap: 5px; height: 32px; padding: 0 8px; border-radius: 3px; cursor: pointer; font-size: 13px; color: #35506a; white-space: nowrap; }
.tn-row:hover { background: #f3f8fe; }
.tn-row.on { background: #e8f3fd; color: #017de4; font-weight: 600; }
.tn-row.root { font-weight: 700; color: #17324a; padding-left: 6px; }
.tn-row.folder { font-weight: 600; color: #17324a; padding-left: 16px; }
.tn-row.leaf { padding-left: 46px; }
.tn-row .arrow { width: 12px; color: #8a9aab; font-size: 11px; }
.tn-row .ico { color: #f0b429; font-size: 13px; }
.tn-row.leaf .ico { color: #8fb8e0; }
.tn-row .nm { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.tn-row .cnt { font-size: 11.5px; color: #8a9aab; }

/* 中 / 右 */
.sg-mid { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; position: relative; }
.sg-right { width: 400px; flex: none; display: flex; flex-direction: column; gap: 8px; }
.type-bar { flex: none; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; padding: 8px 12px; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; font-size: 13px; color: #35506a; }
.tb-lb { font-weight: 600; }
.tb-chk { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.tb-chk input { accent-color: #017de4; }

.sg-table { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.sg-table .bd { flex: 1; min-height: 0; overflow: auto; padding: 0; }
.sg-table table.dt th { background: #dbeafb; color: #35506a; font-weight: 500; padding: 9px 6px; }
.sg-table table.dt td { padding: 8px 6px; font-size: 13px; }
.sg-table tbody tr { cursor: pointer; }
.sg-table tbody tr:hover { background: #f5f9fe; }
.sg-table tbody tr.picked { background: #fff5e6; }
.nm-lnk { color: #1f7ee6; }
.search-ipt { width: 100%; height: 28px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 8px; font-size: 12.5px; outline: none; box-sizing: border-box; }
.search-ipt:focus { border-color: #017de4; }
.empty { color: #93a4b5; padding: 30px 0 !important; }
.pg-bar { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding: 7px 10px; border-top: 1px solid #eef2f6; font-size: 12.5px; color: #7a8fa5; }
.pg-bar button { height: 26px; padding: 0 10px; border: 1px solid #d6dfe9; background: #fff; border-radius: 3px; font-size: 12.5px; color: #5b6b7b; cursor: pointer; }
.pg-bar button:disabled { opacity: .45; cursor: default; }
.pg-bar button:hover:not(:disabled) { border-color: #017de4; color: #017de4; }

.save-row { flex: none; display: flex; justify-content: flex-end; }
.save-btn { height: 34px; padding: 0 26px; border: none; border-radius: 4px; background: #2b8df0; color: #fff; font-size: 14px; cursor: pointer; }
.save-btn:hover { background: #1f7ee6; }
.save-btn:disabled { opacity: .5; cursor: default; }

.del-btn { border: none; background: transparent; color: #d9534f; cursor: pointer; padding: 2px 4px; line-height: 1; display: inline-flex; }
.del-btn:hover { opacity: .75; }
</style>
