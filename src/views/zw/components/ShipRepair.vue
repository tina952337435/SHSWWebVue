<template>
  <div class="rp">
    <div class="rp-cond">
      <span class="lb">船舶名称</span>
      <select v-model="q.ship" class="sel">
        <option value="">全部</option>
        <option v-for="s in SHIP_IDS" :key="s" :value="s">{{ s }}</option>
      </select>
      <span class="lb">开始时间</span>
      <input v-model="q.start" class="sel" type="date" />
      <span class="lb">结束时间</span>
      <input v-model="q.end" class="sel" type="date" />
      <input v-model="q.kw" class="ipt" type="text" placeholder="维修内容 / 供应商" />
      <button class="btn-q" type="button" @click="doQuery">查询</button>
      <div class="rp-ops">
        <button class="btn-exp" type="button" @click="exportList">导出</button>
        <button class="btn-add" type="button" @click="openNew">＋ 新增维修</button>
      </div>
    </div>

    <div class="card rp-table">
      <div class="bd">
        <table class="dt rp-tb">
          <thead>
            <tr>
              <th style="width: 104px">日期</th>
              <th style="width: 120px">经办部门</th>
              <th style="width: 100px">船舶名称</th>
              <th style="width: 100px">维修内容</th>
              <th style="width: 86px">维修方式</th>
              <th>维修原因及维修情况</th>
              <th style="width: 140px">供应商</th>
              <th style="width: 90px">费用（元）</th>
              <th style="width: 110px">备注</th>
              <th style="width: 56px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.id">
              <td class="num">{{ r.date }}</td>
              <td>{{ r.dept }}</td>
              <td>{{ r.ship }}</td>
              <td>{{ r.content }}</td>
              <td><span class="mode" :class="modeKey(r.mode)">{{ r.mode }}</span></td>
              <td class="reason">{{ r.reason || '—' }}</td>
              <td>{{ r.supplier || '—' }}</td>
              <td class="num">{{ r.cost != null ? Number(r.cost).toLocaleString('zh-CN') : '—' }}</td>
              <td class="remark">{{ r.remark || '—' }}</td>
              <td><button class="del" type="button" @click="remove(r)">删除</button></td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="10" class="empty">没有符合条件的维修记录</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <el-dialog v-model="nf.open" title="新增维修记录" width="720px" append-to-body align-center class="rp-dialog">
      <div class="nf">
        <div class="nf-row">
          <label><span class="req">*</span>日期</label>
          <input v-model="nf.date" type="date" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>经办部门</label>
          <select v-model="nf.dept">
            <option v-for="d in DEPTS" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>船舶名称</label>
          <select v-model="nf.ship">
            <option v-for="s in SHIP_IDS" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>维修内容</label>
          <input v-model="nf.content" type="text" placeholder="请输入维修内容" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>维修方式</label>
          <select v-model="nf.mode">
            <option v-for="m in MODE_LIST" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label>供应商</label>
          <input v-model="nf.supplier" type="text" placeholder="请输入供应商" />
        </div>
        <div class="nf-row">
          <label>费用（元）</label>
          <input v-model.number="nf.cost" type="number" min="0" placeholder="请输入费用" />
        </div>
        <div class="nf-row">
          <label>备注</label>
          <input v-model="nf.remark" type="text" placeholder="请输入备注" />
        </div>
        <div class="nf-row full">
          <label>维修原因及情况</label>
          <textarea v-model="nf.reason" rows="2" placeholder="请输入维修原因及维修情况"></textarea>
        </div>
      </div>
      <template #footer>
        <button class="btn-cancel" type="button" @click="nf.open = false">取消</button>
        <button class="btn-ok" type="button" @click="create">确认</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { SHIPS } from '@/data/ships'
import { repairRows, addRepair, removeRepair } from '@/store/shipLog'
import { downloadCsv } from '@/utils/csv'

const SHIP_IDS = SHIPS.map((s) => s.id)
const MODE_LIST = ['修理', '更换', '保养', '改造']
const MODES = ['全部', ...MODE_LIST]
const DEPTS = ['松浦监测中队', '吴淞监测中队', '站网管理科', '苏州河监测中队', '青浦监测中队']

const q = reactive({ ship: '', kw: '', start: '', end: '' })
const ap = reactive({ ship: '', kw: '', start: '', end: '' })

function doQuery() {
  ap.ship = q.ship
  ap.kw = q.kw.trim()
  ap.start = q.start
  ap.end = q.end
}

const rows = computed(() => repairRows.value.filter((r) => {
  if (ap.ship && r.ship !== ap.ship) return false
  if (ap.start && r.date < ap.start) return false
  if (ap.end && r.date > ap.end) return false
  if (ap.kw && !(r.content.includes(ap.kw) || (r.supplier || '').includes(ap.kw) || (r.reason || '').includes(ap.kw))) return false
  return true
}))

const modeKey = (m) => ({ 修理: 'fix', 更换: 'chg', 保养: 'keep', 改造: 'mod' }[m] || '')

const blank = () => ({ open: false, date: '2025-12-01', dept: '松浦监测中队', ship: '沪水文102', content: '', mode: '修理', supplier: '', cost: null, remark: '', reason: '' })
const nf = reactive(blank())
function openNew() { Object.assign(nf, blank(), { open: true }) }

function create() {
  if (!nf.date) { ElMessage.warning('请选择日期'); return }
  if (!nf.content) { ElMessage.warning('请输入维修内容'); return }
  addRepair({
    date: nf.date, dept: nf.dept, ship: nf.ship, content: nf.content, mode: nf.mode,
    supplier: nf.supplier, cost: nf.cost || 0, remark: nf.remark, reason: nf.reason
  })
  nf.open = false
  ElMessage.success('已新增维修记录')
}

function remove(r) {
  ElMessageBox.confirm(`确认删除「${r.date} ${r.ship} ${r.content}」这条维修记录吗？`, '提示', { type: 'warning' })
    .then(() => { removeRepair(r.id); ElMessage.success('已删除') })
    .catch(() => {})
}

function exportList() {
  const head = ['日期', '经办部门', '船舶名称', '维修内容', '维修方式', '维修原因及维修情况', '供应商', '费用（元）', '备注']
  const lines = rows.value.map((r) => [r.date, r.dept, r.ship, r.content, r.mode, r.reason, r.supplier, r.cost, r.remark])
  downloadCsv('船舶维修台账.csv', head, lines)
}
</script>

<style scoped>
.rp { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.rp-cond { flex: none; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; padding: 10px 14px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.rp-cond .lb { font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.rp-cond .sel { height: 32px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 8px; font-size: 14px; outline: none; background: #fff; min-width: 130px; }
.rp-cond .ipt { height: 32px; width: 180px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 10px; font-size: 14px; outline: none; }
.rp-cond .ipt:focus, .rp-cond .sel:focus { border-color: #017de4; }
.chips { display: flex; align-items: center; gap: 4px; }
.chips span { padding: 4px 10px; font-size: 13px; border-radius: 3px; color: #5b6b7b; cursor: pointer; white-space: nowrap; }
.chips span:hover { color: #017de4; }
.chips span.on { background: #017de4; color: #fff; }
.btn-q { height: 32px; padding: 0 22px; border: none; border-radius: 3px; background: #017de4; color: #fff; font-size: 14px; cursor: pointer; margin-left: 6px; }
.btn-q:hover { background: #0168c4; }
.rp-ops { margin-left: auto; display: flex; align-items: center; gap: 10px; }
.btn-exp { height: 32px; padding: 0 16px; border: 1px solid #d6dfe9; border-radius: 3px; background: #fff; color: #35506a; font-size: 14px; cursor: pointer; }
.btn-exp:hover { border-color: #017de4; color: #017de4; }
.btn-add { height: 32px; padding: 0 18px; border: none; border-radius: 3px; background: #17a673; color: #fff; font-size: 14px; cursor: pointer; }
.btn-add:hover { background: #138a60; }

.rp-table { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.rp-table .bd { flex: 1; min-height: 0; overflow: auto; padding: 0; }
.rp-tb { width: 100%; min-width: 1080px; }
.rp-tb th { background: #dbeafb; color: #35506a; font-weight: 500; padding: 10px 6px; white-space: nowrap; }
.rp-tb td { padding: 10px 6px; font-size: 13px; }
.rp-tb .num { white-space: nowrap; }
.rp-tb .reason { white-space: normal; text-align: left; line-height: 1.5; }
.rp-tb .remark { white-space: normal; color: #7a8fa5; }
.rp-tb .empty { color: #93a4b5; padding: 30px 0 !important; }
.mode { display: inline-block; padding: 1px 8px; border-radius: 2px; font-size: 12px; white-space: nowrap; }
.mode.fix { color: #017de4; background: #eef5fc; }
.mode.chg { color: #26a869; background: #eef8f2; }
.mode.keep { color: #7b8cff; background: #f1f2ff; }
.mode.mod { color: #5a6b7d; background: #f2f4f7; }
.del { border: none; background: transparent; color: #017de4; font-size: 13px; cursor: pointer; padding: 2px 4px; }
.del:hover { text-decoration: underline; }

.nf { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 20px; padding: 4px 4px 6px; }
.nf-row { display: flex; align-items: center; gap: 10px; }
.nf-row.full { grid-column: 1 / -1; align-items: flex-start; }
.nf-row > label { width: 100px; flex: none; text-align: right; font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.nf-row.full > label { padding-top: 8px; }
.nf-row .req { color: #f56c6c; margin-right: 3px; }
.nf-row input, .nf-row select, .nf-row textarea { flex: 1; min-width: 0; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 9px; font-size: 14px; font-family: inherit; outline: none; box-sizing: border-box; background: #fff; }
.nf-row input, .nf-row select { height: 34px; }
.nf-row textarea { padding: 8px 9px; resize: vertical; min-height: 60px; }
.nf-row input:focus, .nf-row select:focus, .nf-row textarea:focus { border-color: #017de4; }
.btn-cancel, .btn-ok { height: 32px; padding: 0 20px; border-radius: 3px; font-size: 14px; cursor: pointer; }
.btn-cancel { border: 1px solid #d6dfe9; background: #fff; color: #5b6b7b; margin-right: 8px; }
.btn-cancel:hover { border-color: #017de4; color: #017de4; }
.btn-ok { border: none; background: #017de4; color: #fff; }
.btn-ok:hover { background: #0168c4; }
</style>
