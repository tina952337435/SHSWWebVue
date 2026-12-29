<template>
  <div class="fl">
    <div class="fl-cond">
      <span class="lb">船舶名称</span>
      <select v-model="q.ship" class="sel">
        <option v-for="s in SHIPS" :key="s.id" :value="s.id">{{ s.id }}</option>
      </select>
      <span class="lb">开始时间</span>
      <input v-model="q.start" type="date" class="dt-ipt" />
      <span class="lb">结束时间</span>
      <input v-model="q.end" type="date" class="dt-ipt" />
      <button class="btn-q" type="button" @click="doQuery">查询</button>
      <div class="fl-ops">
        <button class="btn-exp" type="button" @click="exportList">导出</button>
        <button class="btn-add" type="button" @click="openNew">＋ 新增用油记录</button>
      </div>
    </div>

    <div class="card fl-table">
      <div class="bd">
        <table class="dt fl-tb">
          <thead>
            <tr>
              <th style="width: 120px">日期</th>
              <th>摘要（用途）</th>
              <th style="width: 120px">加油量（升）</th>
              <th style="width: 130px">金额（元）</th>
              <th style="width: 130px">充值数（元）</th>
              <th style="width: 130px">余额（元）</th>
            </tr>
          </thead>
          <tbody>
            <!-- 表格第一行：累计（油卡信息 + 各数值列合计） -->
            <tr v-if="curCard" class="sum-row">
              <td class="sum-label">累计</td>
              <td class="sum-card-cell">
                <span class="fc-lb">卡号：</span><b class="fc-no">{{ curCard.cardNo }}</b>
              </td>
              <td class="num sum-num">{{ num(curStat.liters, 2) }}</td>
              <td class="num sum-num">{{ num(curStat.amount, 2) }}</td>
              <td class="num sum-num">{{ num(curStat.recharge, 2) }}</td>
              <td class="num sum-num">{{ num(curStat.balance, 2) }}</td>
            </tr>
            <tr v-for="r in rows" :key="r.id">
              <td class="num">{{ r.date }}</td>
              <td>{{ r.summary }}</td>
              <td class="num">{{ num(r.liters, 2) }}</td>
              <td class="num">{{ num(r.amount, 2) }}</td>
              <td class="num">{{ r.recharge ? num(r.recharge, 2) : '—' }}</td>
              <td class="num strong">{{ num(r.balance, 2) }}</td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="6" class="empty">当前条件下暂无油卡流水</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <el-dialog v-model="nf.open" title="新增用油记录" width="640px" append-to-body align-center class="fl-dialog">
      <div class="nf">
        <div class="nf-row">
          <label><span class="req">*</span>油卡号</label>
          <input :value="curCard ? curCard.cardNo : ''" type="text" disabled />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>日期</label>
          <input v-model="nf.date" type="date" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>摘要（用途）</label>
          <input v-model="nf.summary" type="text" placeholder="如：加油 / 沪水文304加油" />
        </div>
        <div class="nf-row">
          <label>加油量（升）</label>
          <input v-model.number="nf.liters" type="number" min="0" step="0.01" placeholder="请输入加油量" />
        </div>
        <div class="nf-row">
          <label>金额（元）</label>
          <input v-model.number="nf.amount" type="number" min="0" step="0.01" placeholder="请输入金额" />
        </div>
        <div class="nf-row">
          <label>充值数（元）</label>
          <input v-model.number="nf.recharge" type="number" min="0" step="0.01" placeholder="无充值可不填" />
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
import { ElMessage } from 'element-plus'
import { SHIPS } from '@/data/ships'
import { FUEL_CARDS } from '@/data/shipLogs'
import { fuelRows, addFuel } from '@/store/shipLog'
import { downloadCsv } from '@/utils/csv'

/* 当前筛选条件（点查询生效） */
const q = reactive({ ship: '沪水文102', start: '', end: '' })
const f = reactive({ ship: '沪水文102', start: '', end: '' })
function doQuery() {
  f.ship = q.ship
  f.start = q.start
  f.end = q.end
}

/* 当前船舶对应的油卡列表（一船一卡） */
const cards = computed(() => FUEL_CARDS.filter((c) => c.ship === f.ship))
const curCard = computed(() => cards.value[0] || null)

/* 流水：当前船舶油卡 + 时间范围 */
const rows = computed(() => fuelRows.value
  .filter((r) => r.ship === f.ship)
  .filter((r) => (!f.start || r.date >= f.start) && (!f.end || r.date <= f.end))
  .sort((a, b) => b.date.localeCompare(a.date)))

/* 开卡以来的全部流水（余额取最近一条） */
const allRowsOf = (c) => fuelRows.value.filter((r) => r.ship === c.ship).sort((a, b) => a.date.localeCompare(b.date))
function stat(c) {
  const list = allRowsOf(c)
  const inRange = list.filter((r) => (!f.start || r.date >= f.start) && (!f.end || r.date <= f.end))
  const sum = (arr, k) => Math.round(arr.reduce((a, b) => a + (Number(b[k]) || 0), 0) * 100) / 100
  const src = (f.start || f.end) ? inRange : list
  return {
    liters: sum(src, 'liters'),
    amount: sum(src, 'amount'),
    recharge: sum(src, 'recharge'),
    balance: sum(src, 'balance')
  }
}
const curStat = computed(() => (curCard.value ? stat(curCard.value) : { liters: 0, amount: 0, recharge: 0, balance: 0 }))

function num(n, d = 2) {
  if (n == null) return '—'
  return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: d, maximumFractionDigits: d })
}

const blank = () => ({ open: false, date: '2026-12-20', summary: '加油', liters: null, amount: null, recharge: null })
const nf = reactive(blank())
function openNew() { Object.assign(nf, blank(), { open: true }) }

function create() {
  if (!curCard.value) { ElMessage.warning('请先选择船舶'); return }
  if (!nf.date) { ElMessage.warning('请选择日期'); return }
  if (!nf.summary) { ElMessage.warning('请输入摘要（用途）'); return }
  addFuel({
    cardNo: curCard.value.cardNo,
    ship: curCard.value.ship,
    date: nf.date,
    summary: nf.summary,
    liters: nf.liters || 0,
    amount: nf.amount || 0,
    recharge: nf.recharge || 0
  })
  nf.open = false
  ElMessage.success('已新增用油记录')
}

function exportList() {
  const head = ['油卡号', '船舶名称', '日期', '摘要（用途）', '加油量（升）', '金额（元）', '充值数（元）', '余额（元）']
  const lines = rows.value.map((r) => [r.cardNo || '', r.ship || '', r.date, r.summary, r.liters, r.amount, r.recharge || '', r.balance])
  downloadCsv(`船用油卡使用统计表_${f.ship}.csv`, head, lines)
}
</script>

<style scoped>
.fl { display: flex; flex-direction: column; gap: 10px; height: 100%; }
.fl-cond { flex: none; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; padding: 10px 14px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.fl-cond .lb { font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.fl-cond .sel, .fl-cond .dt-ipt {
  height: 32px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 14px;
  color: #35506a;
  outline: none;
  background: #fff;
  font-family: inherit;
}
.fl-cond .sel { min-width: 130px; }
.fl-cond .sel:focus, .fl-cond .dt-ipt:focus { border-color: #017de4; }
.btn-q {
  height: 32px;
  padding: 0 22px;
  border: none;
  border-radius: 3px;
  background: #017de4;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  margin-left: 4px;
}
.btn-q:hover { background: #0168c4; }
.fl-ops { margin-left: auto; display: flex; align-items: center; gap: 10px; }
.btn-exp { height: 32px; padding: 0 16px; border: 1px solid #d6dfe9; border-radius: 3px; background: #fff; color: #35506a; font-size: 14px; cursor: pointer; }
.btn-exp:hover { border-color: #017de4; color: #017de4; }
.btn-add { height: 32px; padding: 0 18px; border: none; border-radius: 3px; background: #17a673; color: #fff; font-size: 14px; cursor: pointer; }
.btn-add:hover { background: #138a60; }

/* 表格第一行：累计行（与各列对齐） */
.sum-row td { background: #eef5fc !important; font-weight: 700; border-top: 1px solid #cfe3f8; border-bottom: 1px solid #dbe8f5; }
.sum-row .sum-label { color: #017de4; font-size: 14px; }
.sum-row .sum-card-cell { text-align: center; font-weight: 400; white-space: nowrap; }
.sum-row .sum-num { color: #17324a; font-size: 14.5px; font-variant-numeric: tabular-nums; }
.fc-tag { font-size: 12px; color: #fff; background: #017de4; border-radius: 3px; padding: 1px 7px; margin-right: 4px; }
.fc-lb { font-size: 13px; color: #5b6b7b; }
.fc-no { font-size: 13.5px; color: #17324a; letter-spacing: .3px; font-variant-numeric: tabular-nums; margin-right: 6px; }
.fc-ship { font-size: 13px; color: #017de4; font-weight: 600; margin-right: 6px; }
.fc-bank { font-size: 12.5px; color: #7a8fa5; margin-right: 6px; }
.fc-st { font-size: 12.5px; color: #26a869; display: inline-flex; align-items: center; gap: 4px; }
.fc-st i { width: 7px; height: 7px; border-radius: 50%; background: #26a869; display: inline-block; }

.fl-table { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.fl-table .bd { flex: 1; min-height: 0; overflow: auto; padding: 0; }
.fl-tb { width: 100%; }
.fl-tb th { background: #dbeafb; color: #35506a; font-weight: 500; padding: 10px 8px; }
.fl-tb td { padding: 11px 8px; font-size: 14px; }
.fl-tb .num { font-variant-numeric: tabular-nums; }
.fl-tb .strong { font-weight: 600; color: #17324a; }
.fl-tb .empty { color: #93a4b5; padding: 26px 0 !important; }

.nf { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 20px; padding: 4px 4px 6px; }
.nf-row { display: flex; align-items: center; gap: 10px; }
.nf-row > label { width: 104px; flex: none; text-align: right; font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.nf-row .req { color: #f56c6c; margin-right: 3px; }
.nf-row input { flex: 1; min-width: 0; height: 34px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 9px; font-size: 14px; font-family: inherit; outline: none; box-sizing: border-box; }
.nf-row input:disabled { background: #f5f7fa; color: #7a8fa5; }
.nf-row input:focus { border-color: #017de4; }
.btn-cancel, .btn-ok { height: 32px; padding: 0 20px; border-radius: 3px; font-size: 14px; cursor: pointer; }
.btn-cancel { border: 1px solid #d6dfe9; background: #fff; color: #5b6b7b; margin-right: 8px; }
.btn-cancel:hover { border-color: #017de4; color: #017de4; }
.btn-ok { border: none; background: #017de4; color: #fff; }
.btn-ok:hover { background: #0168c4; }
</style>
