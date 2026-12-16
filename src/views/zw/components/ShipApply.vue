<template>
  <div class="ap">
    <!-- 条件栏 -->
    <div class="ap-cond">
      <input v-model="q.kw" class="kw" type="text" placeholder="请输入船舶名称" />
      <select v-model="q.status" class="st-sel">
        <option value="">全部状态</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
      </select>
      <button class="btn-q" type="button" @click="doQuery">查询</button>
      <button class="btn-add" type="button" @click="openNew">＋ 新增</button>
    </div>

    <!-- 申请列表 -->
    <div class="card ap-table">
      <div class="bd" style="padding: 0">
        <table class="dt ap-tb">
          <thead>
            <tr>
              <th style="width: 120px">航行编号</th>
              <th style="width: 130px">申请部门</th>
              <th style="width: 100px">任务负责人</th>
              <th style="width: 110px">出航船舶</th>
              <th style="width: 110px">出航时间</th>
              <th style="width: 130px">出航码头</th>
              <th style="width: 90px">出航人数</th>
              <th style="width: 130px">返航码头</th>
              <th>用船事由</th>
              <th style="width: 90px">状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in rows" :key="a.id">
              <td><span class="code">{{ a.id }}</span></td>
              <td>{{ a.team }}</td>
              <td>{{ a.owner }}</td>
              <td>{{ a.ship }}</td>
              <td class="num">{{ a.start }}</td>
              <td>{{ a.fromPort }}</td>
              <td class="num">{{ a.crew }}</td>
              <td>{{ a.toPort }}</td>
              <td class="reason">{{ a.reason }}</td>
              <td><span class="st" :class="stKey(a.status)">{{ a.status }}</span></td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="10" class="empty">没有符合条件的用船申请</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 新增弹窗 -->
    <el-dialog v-model="nf.open" title="新增" width="760px" append-to-body align-center class="ap-dialog">
      <div class="nf">
        <div class="nf-row">
          <label><span class="req">*</span>申请部门</label>
          <select v-model="nf.team">
            <option value="" disabled>请选择申请部门</option>
            <option v-for="t in TEAMS" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>出航码头</label>
          <input v-model="nf.fromPort" type="text" placeholder="请输入出航码头" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>任务负责人</label>
          <div class="input-ico">
            <input v-model="nf.owner" type="text" placeholder="请搜索任务负责人" />
            <span class="ico">⌕</span>
          </div>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>出航人数</label>
          <div class="input-unit">
            <input v-model.number="nf.crew" type="number" min="1" placeholder="请输入出航人数" />
            <span>人</span>
          </div>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>出航船舶</label>
          <select v-model="nf.ship">
            <option value="" disabled>请选择船舶</option>
            <option v-for="s in SHIPS" :key="s.id" :value="s.id">{{ s.id }}</option>
          </select>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>返航码头</label>
          <input v-model="nf.toPort" type="text" placeholder="请输入返航码头" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>出航时间</label>
          <input v-model="nf.start" type="datetime-local" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>用船事由</label>
          <textarea v-model="nf.reason" rows="2" placeholder="请输入用船事由"></textarea>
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
import { ElMessage } from 'element-plus'
import { SHIPS } from '@/data/ships'
import { useShipApply } from '@/store/shipApply'

const { list, addApplication } = useShipApply()

const STATUSES = ['审批中', '已完成', '已驳回']
const TEAMS = ['松浦监测中队', '吴淞监测中队', '站网管理科', '苏州河监测中队', '青浦监测中队']

const q = reactive({ kw: '', status: '' })

const rows = computed(() => list.value.filter((a) => {
  if (q.kw) {
    const k = q.kw.trim()
    if (!(a.ship.includes(k) || a.id.includes(k) || a.owner.includes(k))) return false
  }
  if (q.status && a.status !== q.status) return false
  return true
}))

function doQuery() {
  // 筛选即输入即生效，这里只需保持交互反馈
  if (q.status && !STATUSES.includes(q.status)) q.status = ''
}

const stKey = (s) => ({ 审批中: 'wait', 已完成: 'done', 已驳回: 'rej' }[s] || '')

/* 新增 */
const blank = () => ({
  open: false,
  team: '',
  fromPort: '',
  owner: '',
  crew: null,
  ship: '',
  toPort: '',
  start: '',
  reason: ''
})
const nf = reactive(blank())

function openNew() {
  Object.assign(nf, blank(), { open: true })
}

function nextId(shipId) {
  const h = '0123456789'
  for (let i = 0; i < 20; i++) {
    const suffix = h[i % 10] + h[(i + 3) % 10] + h[(i + 7) % 10]
    const id = `${new Date().getFullYear()}-${suffix}-${list.value.length + 1}`
    if (!list.value.some((a) => a.id === id)) return id
  }
  return `${Date.now()}`
}

function create() {
  if (!nf.team) { ElMessage.warning('请选择申请部门'); return }
  if (!nf.fromPort || !nf.toPort) { ElMessage.warning('请填写出航码头和返航码头'); return }
  if (!nf.owner) { ElMessage.warning('请填写任务负责人'); return }
  if (!nf.crew || nf.crew < 1) { ElMessage.warning('请填写出航人数'); return }
  if (!nf.ship) { ElMessage.warning('请选择出航船舶'); return }
  if (!nf.start) { ElMessage.warning('请选择出航时间'); return }
  if (!nf.reason) { ElMessage.warning('请填写用船事由'); return }

  addApplication({
    id: nextId(nf.ship),
    team: nf.team,
    owner: nf.owner,
    ship: nf.ship,
    start: nf.start.replace('T', ' '),
    fromPort: nf.fromPort,
    crew: nf.crew,
    toPort: nf.toPort,
    reason: nf.reason
  })
  nf.open = false
  ElMessage.success('用船申请已提交')
}
</script>

<style scoped>
.ap { display: flex; flex-direction: column; gap: 10px; height: 100%; }

.ap-cond {
  flex: none;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.ap-cond .kw {
  height: 32px;
  width: 220px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 10px;
  font-size: 13px;
  outline: none;
}
.ap-cond .st-sel {
  height: 32px;
  width: 140px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 13px;
  outline: none;
  background: #fff;
}
.ap-cond .kw:focus,
.ap-cond .st-sel:focus { border-color: #017de4; }
.btn-q {
  height: 32px;
  padding: 0 20px;
  border: none;
  border-radius: 3px;
  background: #017de4;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.btn-q:hover { background: #0168c4; }
.btn-add {
  margin-left: auto;
  height: 32px;
  padding: 0 18px;
  border: none;
  border-radius: 3px;
  background: #17a673;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.btn-add:hover { background: #138a60; }

.ap-table { flex: 1; min-height: 0; }
.ap-table .bd { overflow: auto; height: 100%; }
.ap-tb th { background: #e8f1fb; color: #35506a; }
.ap-tb td { padding: 10px 8px; }
.ap-tb .code { color: #017de4; font-weight: 500; }
.ap-tb .reason { white-space: normal; text-align: center; line-height: 1.5; }
.empty { color: #93a4b5; padding: 30px 0 !important; }

.st { font-size: 11.5px; padding: 1px 7px; border-radius: 2px; white-space: nowrap; }
.st.wait { color: #b8860b; background: #fdf8e8; }
.st.done { color: #26a869; background: #eef8f2; }
.st.rej { color: #8a94a3; background: #f4f5f7; }

/* 新增弹窗表单 */
.nf { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 24px; padding: 4px 4px 6px; }
.nf-row { display: flex; align-items: flex-start; gap: 10px; }
.nf-row > label {
  width: 86px;
  flex: none;
  text-align: right;
  font-size: 13px;
  color: #5b6b7b;
  line-height: 34px;
  white-space: nowrap;
}
.nf-row .req { color: #f56c6c; margin-right: 3px; }
.nf-row input,
.nf-row select,
.nf-row textarea {
  flex: 1;
  min-width: 0;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 6px 9px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
}
.nf-row input,
.nf-row select { height: 34px; }
.nf-row textarea { resize: vertical; min-height: 54px; }
.nf-row input:focus,
.nf-row select:focus,
.nf-row textarea:focus { border-color: #017de4; }

.input-ico { position: relative; flex: 1; display: flex; }
.input-ico input { padding-right: 28px; }
.input-ico .ico {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  color: #6b9ac4;
  font-size: 16px;
  pointer-events: none;
}
.input-unit { flex: 1; display: flex; }
.input-unit input { border-radius: 3px 0 0 3px; border-right: none; }
.input-unit span {
  flex: none;
  width: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #d6dfe9;
  border-radius: 0 3px 3px 0;
  background: #f5f7fa;
  font-size: 13px;
  color: #5b6b7b;
}

.btn-cancel,
.btn-ok {
  height: 32px;
  padding: 0 20px;
  border-radius: 3px;
  font-size: 13px;
  cursor: pointer;
}
.btn-cancel {
  border: 1px solid #d6dfe9;
  background: #fff;
  color: #5b6b7b;
  margin-right: 8px;
}
.btn-cancel:hover { border-color: #017de4; color: #017de4; }
.btn-ok {
  border: none;
  background: #017de4;
  color: #fff;
}
.btn-ok:hover { background: #0168c4; }
</style>
