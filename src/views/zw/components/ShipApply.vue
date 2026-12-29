<template>
  <div class="lg">
    <!-- 条件栏 -->
    <div class="lg-cond">
      <span class="lb">船舶名称</span>
      <select v-model="q.ship" class="sel">
        <option v-for="s in SHIP_IDS" :key="s" :value="s">{{ s }}</option>
      </select>
      <span class="lb">月份</span>
      <select v-model.number="q.month" class="sel">
        <option v-for="m in MONTHS" :key="m" :value="m">2025 年 {{ m }} 月</option>
      </select>
      <button class="btn-q" type="button" @click="doQuery">查询</button>
      <div class="lg-ops">
        <button class="btn-exp" type="button" @click="exportList">导出</button>
        <button class="btn-add" type="button" @click="openNew">＋ 新增登记</button>
      </div>
    </div>

    <!-- 月度航行记录表 -->
    <div class="card lg-main">
      <div class="bd">
        <table class="dt lg-tb">
          <thead>
            <tr>
              <th style="width: 86px">日期</th>
              <th style="width: 96px">用船部门</th>
              <th style="width: 170px">任务名称</th>
              <th>行驶方向</th>
              <th style="width: 128px">开始结束时间</th>
              <th style="width: 72px">耗时(h)</th>
              <th style="width: 78px">里程(km)</th>
              <th style="width: 72px">耗油(L)</th>
              <th style="width: 78px">加油(L)</th>
              <th style="width: 90px">剩余油量(L)</th>
              <th style="width: 110px">备注</th>
              <th style="width: 56px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr class="carry">
              <td>{{ cur.month }} 月 1 日</td>
              <td>—</td>
              <td>上月结转</td>
              <td>—</td>
              <td class="num">—</td>
              <td class="num">—</td>
              <td class="num">—</td>
              <td class="num">—</td>
              <td class="num">—</td>
              <td class="num">{{ fmt(view.opening) }}</td>
              <td>上月结余</td>
              <td>—</td>
            </tr>
            <tr v-for="r in view.rows" :key="r.id">
              <td class="num">{{ md(r.date) }}</td>
              <td>{{ r.dept }}</td>
              <td class="task">{{ r.task }}</td>
              <td class="route">{{ r.route }}</td>
              <td class="num">{{ r.start }} - {{ r.end }}</td>
              <td class="num">{{ r.hours || '—' }}</td>
              <td class="num">{{ r.km || '—' }}</td>
              <td class="num">{{ r.oil || '—' }}</td>
              <td class="num">
                <template v-if="r.fuel">
                  <span :class="{ out: r.fuelDir === '转出' }">{{ r.fuel }}</span>
                  <span v-if="r.fuelDir && r.fuelDir !== '加油'" class="dir">{{ r.fuelDir }}</span>
                </template>
                <template v-else>—</template>
              </td>
              <td class="num strong">{{ fmt(r.remain) }}</td>
              <td class="remark">{{ r.remark || '' }}</td>
              <td>
                <button class="del" type="button" @click="remove(r)">删除</button>
              </td>
            </tr>
            <tr v-if="!view.rows.length">
              <td colspan="12" class="empty">本月暂无航行记录</td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="tot">
              <td colspan="5">合计</td>
              <td class="num">{{ view.totals.hours }}</td>
              <td class="num">{{ view.totals.km }}</td>
              <td class="num">{{ view.totals.oil }}</td>
              <td class="num">{{ view.totals.fuel }}</td>
              <td class="num">{{ fmt(view.totals.remain) }}</td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <!-- 新增登记弹窗 -->
    <el-dialog v-model="nf.open" title="新增航行登记" width="760px" append-to-body align-center class="lg-dialog">
      <div class="nf">
        <div class="nf-row">
          <label><span class="req">*</span>船舶名称</label>
          <select v-model="nf.ship">
            <option v-for="s in SHIP_IDS" :key="s" :value="s">{{ s }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>日期</label>
          <input v-model="nf.date" type="date" />
        </div>
        <div class="nf-row">
          <label>用船部门</label>
          <select v-model="nf.dept">
            <option v-for="d in DEPTS" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label>任务类型</label>
          <select v-model="nf.type">
            <option v-for="t in TYPES" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>任务名称</label>
          <input v-model="nf.task" type="text" placeholder="请输入任务名称" />
        </div>
        <div class="nf-row">
          <label>行驶方向</label>
          <input v-model="nf.route" type="text" placeholder="如：松浦站 — 渡中站 — 松浦站" />
        </div>
        <div class="nf-row">
          <label>开始时间</label>
          <input v-model="nf.start" type="time" />
        </div>
        <div class="nf-row">
          <label>结束时间</label>
          <input v-model="nf.end" type="time" />
        </div>
        <div class="nf-row">
          <label>耗时（小时）</label>
          <input v-model.number="nf.hours" type="number" min="0" step="0.5" placeholder="请输入耗时" />
        </div>
        <div class="nf-row">
          <label>里程（公里）</label>
          <input v-model.number="nf.km" type="number" min="0" placeholder="请输入里程" />
        </div>
        <div class="nf-row">
          <label>耗油（升）</label>
          <input v-model.number="nf.oil" type="number" min="0" step="0.01" placeholder="请输入耗油量" />
        </div>
        <div class="nf-row">
          <label>加油量（升）</label>
          <input v-model.number="nf.fuel" type="number" min="0" step="0.01" placeholder="无加油可不填" />
        </div>
        <div class="nf-row">
          <label>加油方向</label>
          <select v-model="nf.fuelDir">
            <option value="加油">加油站加注</option>
            <option value="转入">船舶间转入（102轮驳）</option>
            <option value="转出">船舶间转出（转驳其他船）</option>
          </select>
        </div>
        <div class="nf-row">
          <label>备注</label>
          <input v-model="nf.remark" type="text" placeholder="请输入备注" />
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
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { SHIPS } from '@/data/ships'
import { logsOfMonth, RECORDER } from '@/data/shipLogs'
import { shipLogs, addShipLog, removeShipLog } from '@/store/shipLog'
import { downloadCsv } from '@/utils/csv'

const SHIP_IDS = SHIPS.map((s) => s.id)
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const DEPTS = ['松浦站', '吴淞站', '站网管理科', '锦佳船厂']
const TYPES = ['航行', '加油', '维修', '其他']

const q = reactive({ ship: '沪水文102', month: 5 })
const cur = reactive({ ship: '沪水文102', month: 5 })

function doQuery() {
  cur.ship = q.ship
  cur.month = q.month
}

const view = computed(() => logsOfMonth(cur.ship, cur.month, shipLogs.value))

function fmt(n) {
  if (n == null) return '—'
  return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function md(d) {
  return `${Number(d.slice(5, 7))}月${Number(d.slice(8, 10))}日`
}

/* 新增 */
const blank = () => ({
  open: false,
  ship: cur.ship,
  date: `2025-${String(cur.month).padStart(2, '0')}-01`,
  dept: '松浦站',
  task: '',
  type: '航行',
  route: '',
  start: '06:30',
  end: '13:00',
  hours: null,
  km: null,
  oil: null,
  fuel: null,
  fuelDir: '加油',
  remark: ''
})
const nf = reactive(blank())

function openNew() {
  Object.assign(nf, blank(), { open: true })
}

function create() {
  if (!nf.date) { ElMessage.warning('请选择日期'); return }
  if (!nf.task) { ElMessage.warning('请输入任务名称'); return }
  addShipLog({
    ship: nf.ship,
    date: nf.date,
    dept: nf.dept,
    task: nf.task,
    type: nf.type,
    route: nf.route,
    start: nf.start || '00:00',
    end: nf.end || '00:00',
    hours: nf.hours || 0,
    km: nf.km || 0,
    oil: nf.oil || 0,
    fuel: nf.fuel || 0,
    fuelDir: nf.fuel ? nf.fuelDir : '',
    remark: nf.remark,
    recorder: RECORDER
  })
  nf.open = false
  cur.ship = nf.ship
  cur.month = Number(nf.date.slice(5, 7))
  q.ship = cur.ship
  q.month = cur.month
  ElMessage.success('已新增登记')
}

function remove(r) {
  ElMessageBox.confirm(`确认删除「${md(r.date)} ${r.task}」这条记录吗？`, '提示', { type: 'warning' })
    .then(() => {
      removeShipLog(r.id)
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

function exportList() {
  const head = ['日期', '用船部门', '任务名称', '行驶方向', '开始结束时间', '耗时(小时)', '里程(公里)', '耗油(升)', '加油(升)', '剩余油量(升)', '备注']
  const lines = [[`${cur.month}月1日`, '', '上月结转', '', '', '', '', '', '', view.value.opening, '上月结余']]
  view.value.rows.forEach((r) => {
    lines.push([r.date, r.dept, r.task, r.route, `${r.start}-${r.end}`, r.hours, r.km, r.oil, r.fuel, r.remain, r.remark])
  })
  lines.push(['合计', '', '', '', '', view.value.totals.hours, view.value.totals.km, view.value.totals.oil, view.value.totals.fuel, view.value.totals.remain, ''])
  downloadCsv(`${cur.ship}_${cur.month}月航行记录表.csv`, head, lines)
}
</script>

<style scoped>
.lg { display: flex; flex-direction: column; gap: 10px; height: 100%; }

.lg-cond {
  flex: none;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.lg-cond .lb { font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.lg-cond .sel {
  height: 32px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 14px;
  outline: none;
  background: #fff;
  min-width: 130px;
}
.lg-cond .sel:focus { border-color: #017de4; }
.btn-q {
  height: 32px;
  padding: 0 22px;
  border: none;
  border-radius: 3px;
  background: #017de4;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  margin-left: 6px;
}
.btn-q:hover { background: #0168c4; }
.lg-ops { margin-left: auto; display: flex; align-items: center; gap: 10px; }
.btn-exp {
  height: 32px;
  padding: 0 16px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  background: #fff;
  color: #35506a;
  font-size: 14px;
  cursor: pointer;
}
.btn-exp:hover { border-color: #017de4; color: #017de4; }
.btn-add {
  height: 32px;
  padding: 0 18px;
  border: none;
  border-radius: 3px;
  background: #17a673;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}
.btn-add:hover { background: #138a60; }

.lg-main { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.lg-head {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--bnd);
  background: #f7fafd;
}
.lg-title { display: flex; align-items: baseline; gap: 10px; }
.lg-title b { font-size: 16px; color: #17324a; }
.lg-title span { font-size: 15px; color: #35506a; font-weight: 600; }
.lg-meta { font-size: 13px; color: #7a8fa5; white-space: nowrap; }

.lg-main .bd { flex: 1; min-height: 0; overflow: auto; padding: 0; }
.lg-tb { width: 100%; min-width: 1120px; }
.lg-tb th { background: #dbeafb; color: #35506a; font-weight: 500; white-space: nowrap; padding: 10px 6px; }
.lg-tb td { padding: 9px 6px; font-size: 13px; }
.lg-tb .num { white-space: nowrap; font-variant-numeric: tabular-nums; }
.lg-tb .task { white-space: normal; }
.lg-tb .route { white-space: normal; line-height: 1.45; min-width: 150px; }
.lg-tb .remark { white-space: normal; color: #7a8fa5; }
.lg-tb .strong { font-weight: 600; color: #17324a; }
.lg-tb .carry td { background: #f9fbfd; color: #7a8fa5; }
.lg-tb .out { color: #b8860b; }
.lg-tb .dir { display: inline-block; margin-left: 3px; font-size: 11px; color: #7a8fa5; }
.lg-tb tfoot .tot td { background: #eef5fc; font-weight: 700; color: #17324a; }
.lg-tb .empty { color: #93a4b5; padding: 30px 0 !important; }
.lg-tb .del {
  border: none;
  background: transparent;
  color: #017de4;
  font-size: 13px;
  cursor: pointer;
  padding: 2px 4px;
}
.lg-tb .del:hover { text-decoration: underline; }

/* 弹窗表单 */
.nf { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 20px; padding: 4px 4px 6px; }
.nf-row { display: flex; align-items: center; gap: 10px; }
.nf-row > label { width: 96px; flex: none; text-align: right; font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.nf-row .req { color: #f56c6c; margin-right: 3px; }
.nf-row input,
.nf-row select {
  flex: 1;
  min-width: 0;
  height: 34px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 9px;
  font-size: 14px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
  background: #fff;
}
.nf-row input:focus,
.nf-row select:focus { border-color: #017de4; }

.btn-cancel,
.btn-ok { height: 32px; padding: 0 20px; border-radius: 3px; font-size: 14px; cursor: pointer; }
.btn-cancel { border: 1px solid #d6dfe9; background: #fff; color: #5b6b7b; margin-right: 8px; }
.btn-cancel:hover { border-color: #017de4; color: #017de4; }
.btn-ok { border: none; background: #017de4; color: #fff; }
.btn-ok:hover { background: #0168c4; }
</style>
