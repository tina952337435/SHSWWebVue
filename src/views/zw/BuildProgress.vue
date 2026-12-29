<template>
  <div class="pt">
    <!-- 左侧：水文站网规划任务 / 项目 -->
    <div class="pt-left">
      <div class="pt-hd">
        <div class="ph-row">
          <b>水文站网规划任务</b>
          <select v-model="planId" class="plan-sel">
            <option v-for="pl in PLAN_LIST" :key="pl.id" :value="pl.id">{{ pl.name }}</option>
          </select>
        </div>
        <div class="ph-sub">规划期 {{ curPlan.period }} 年 · 近期 {{ curPlan.near }} 年 / 远期 {{ curPlan.far }} 年 · {{ curPlan.issued }}</div>
      </div>
      <div class="pt-list">
        <div
          v-for="t in PLAN_TASKS"
          :key="t.id"
          class="task-card"
          :class="{ on: activeTaskId === t.id }"
          @click="selectTask(t)"
        >
          <div class="tc-row">
            <span class="tc-name">{{ t.name }}</span>
            <span class="tc-rate">{{ taskStats(t).rate }}<em>%</em></span>
          </div>
          <div class="tc-bar"><i :style="{ width: taskStats(t).rate + '%' }"></i></div>
          <div class="tc-sub">
            已完成 {{ taskStats(t).done }} / {{ taskStats(t).total }} 站 · 投资 {{ fmt(taskStats(t).investDone) }} / {{ fmt(taskStats(t).investTotal) }} 万元
          </div>

          <!-- 选中的任务下展开项目（简短列表） -->
          <div v-if="activeTaskId === t.id" class="proj-list" @click.stop>
            <div
              v-for="p in projectsOfTask(t)"
              :key="p.id"
              class="p-item"
              :class="{ on: sel.type === 'project' && sel.id === p.id }"
              @click="selectProject(p)"
            >
              <span class="p-num">{{ p.num }}</span>
              <span class="p-name">{{ p.name }}</span>
              <span class="p-rate">{{ projectStats(p.id).rate }}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 右侧：地图 + 站点明细 -->
    <div class="pt-right">
      <div class="pt-map">
        <PlanMap :stations="mapRows" :selected-code="selCode" @select="onMapPick" />
      </div>
      <div class="card pt-detail">
        <div class="dt-hd">
          <b>{{ activeTitle }}</b>
          <span class="dt-sub">规划站点 {{ rows.length }} 处 · 已完成 {{ sumProgress('已完成') }} · 在建 {{ sumProgress('在建') }} · 未开工 {{ sumProgress('未开工') }}</span>
          <button class="btn-exp" type="button" @click="exportRows">导出</button>
        </div>
        <div class="bd">
          <table class="dt">
            <thead>
              <tr>
                <th style="width: 56px">序号</th>
                <th style="width: 140px">规划站点</th>
                <th style="width: 130px">站点类型</th>
                <th style="width: 100px">规划类型</th>
                <th style="width: 92px">建设进度</th>
                <th style="width: 90px">行政区</th>
                <th style="width: 100px">水利片区</th>
                <th style="width: 140px">建设时序</th>
                <th style="width: 80px">实施主体</th>
                <th>所属项目</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(s, i) in rows"
                :key="s.code"
                :class="{ sel: s.code === selCode }"
                @click="selCode = s.code"
              >
                <td class="muted">{{ i + 1 }}</td>
                <td><b>{{ s.name }}</b></td>
                <td>{{ s.type }}</td>
                <td><span class="act" :style="{ color: actionColor(s.action), background: bgOf(s.action) }">{{ s.action }}</span></td>
                <td><span class="pg-tag" :class="pgKey(s.progress)">{{ s.progress }}</span></td>
                <td>{{ s.dist }}</td>
                <td>{{ s.slp }}</td>
                <td>{{ s.stage }}</td>
                <td>{{ s.entity }}</td>
                <td class="proj-col">{{ projectName(s.projectId) }}</td>
              </tr>
              <tr v-if="!rows.length">
                <td colspan="10" class="empty">当前任务不涉及规划站点</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import PlanMap from './components/PlanMap.vue'
import {
  PLAN_LIST, PLAN_TASKS, PLAN_PROJECTS, stationsOfProject, stationsOfTask,
  projectStats, actionColor
} from '@/data/planNetwork'
import { downloadCsv } from '@/utils/csv'

const planId = ref(PLAN_LIST[0].id)
const curPlan = computed(() => PLAN_LIST.find((p) => p.id === planId.value) || PLAN_LIST[0])
const sel = reactive({ type: 'project', id: 1 })
const selCode = ref('')

function projectsOfTask(t) {
  return PLAN_PROJECTS.filter((p) => p.taskId === t.id)
}

const rows = computed(() => {
  if (sel.type === 'project') return stationsOfProject(sel.id)
  const t = PLAN_TASKS.find((x) => x.id === sel.id)
  return t ? stationsOfTask(t) : []
})
/** 当前展开项目列表的任务（选中项目时自动展开所属任务） */
const activeTaskId = computed(() => {
  if (sel.type === 'task') return sel.id
  const p = PLAN_PROJECTS.find((x) => x.id === sel.id)
  return p ? p.taskId : ''
})
const mapRows = computed(() => rows.value)
const activeTitle = computed(() => {
  if (sel.type === 'project') {
    const p = PLAN_PROJECTS.find((x) => x.id === sel.id)
    return p ? `项目 ${p.num} · ${p.name}` : ''
  }
  const t = PLAN_TASKS.find((x) => x.id === sel.id)
  return t ? `任务 · ${t.name}` : ''
})

const projectName = (id) => (PLAN_PROJECTS.find((p) => p.id === id) || {}).name || ''
const sumBy = (action) => rows.value.filter((s) => s.action === action).length
const sumProgress = (st) => rows.value.filter((s) => s.progress === st).length
const bgOf = (a) => ({ 规划新建: '#eaf4fe', 规划改建: '#e7f7f6', 规划维持: '#f0f1ff', 信息共享: '#eaf7f0' }[a] || '#f4f6f8')
const pgKey = (s) => ({ 已完成: 'done', 在建: 'ing', 未开工: 'plan' }[s] || '')
const fmt = (n) => Number(n || 0).toLocaleString('zh-CN')

function taskStats(t) {
  const list = stationsOfTask(t)
  const projs = PLAN_PROJECTS.filter((p) => p.taskId === t.id)
  const investTotal = projs.reduce((a, p) => a + (p.investTotal || 0), 0)
  const investDone = projs.reduce((a, p) => a + (p.investDone || 0), 0)
  const done = list.filter((s) => s.progress === '已完成').length
  const building = list.filter((s) => s.progress === '在建').length
  return {
    total: list.length,
    done,
    building,
    notStarted: list.length - done - building,
    investTotal,
    investDone,
    rate: investTotal ? Math.round((investDone / investTotal) * 100) : 0
  }
}

function selectTask(t) {
  sel.type = 'task'
  sel.id = t.id
  selCode.value = ''
}
function selectProject(p) {
  sel.type = 'project'
  sel.id = p.id
  selCode.value = ''
}
function onMapPick(s) {
  selCode.value = s.code
}

function exportRows() {
  const head = ['序号', '规划站点', '站点类型', '规划类型', '建设进度', '行政区', '水利片区', '建设时序', '实施主体', '所属项目']
  const lines = rows.value.map((s, i) => [
    i + 1, s.name, s.type, s.action, s.progress, s.dist, s.slp, s.stage, s.entity, projectName(s.projectId)
  ])
  downloadCsv(`水文站网规划站点_${activeTitle.value.replace(/[\\/:*?"<>|·\s]/g, '_')}.csv`, head, lines)
}
</script>

<style scoped>
.pt { height: 100%; padding: 10px; display: flex; gap: 10px; overflow: hidden; background: #f5f7fa; }

/* 任务清单（放在右侧） */
.pt-left { width: 420px; flex: none; order: 2; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; display: flex; flex-direction: column; overflow: hidden; }
.pt-hd { flex: none; padding: 10px 12px; border-bottom: 1px solid #eef2f6; background: #f7fafd; }
.ph-row { display: flex; align-items: center; gap: 8px; }
.pt-hd b { font-size: 15px; color: #17324a; white-space: nowrap; }
.plan-sel {
  flex: 1;
  min-width: 0;
  height: 28px;
  border: 1px solid #cfe0f2;
  border-radius: 3px;
  background: #fff;
  color: #245c85;
  font-size: 12px;
  outline: none;
  padding: 0 4px;
  font-family: inherit;
}
.plan-sel:focus { border-color: #017de4; }
.ph-sub { margin-top: 5px; font-size: 11.5px; color: #8a9aab; line-height: 1.5; }
.pt-list { flex: 1; overflow: auto; padding: 8px; }
/* 任务卡片：一屏一眼看清 4 项任务及完成率，选中任务后展开其项目 */
.task-card {
  border: 1px solid #e2ecf6;
  border-radius: 6px;
  padding: 11px 13px 10px;
  margin-bottom: 9px;
  cursor: pointer;
  background: #fff;
  transition: border-color .15s, box-shadow .15s;
}
.task-card:hover { border-color: #9fc9f0; }
.task-card.on { border-color: #017de4; box-shadow: 0 2px 10px rgba(1, 125, 228, .12); background: #fafdff; }
.tc-row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.tc-name { font-size: 14px; font-weight: 700; color: #17324a; line-height: 1.4; }
.tc-rate { flex: none; font-size: 22px; font-weight: 700; color: #017de4; line-height: 1; font-variant-numeric: tabular-nums; }
.tc-rate em { font-style: normal; font-size: 12px; font-weight: 400; color: #7a8fa5; margin-left: 1px; }
.tc-bar { height: 6px; margin: 9px 0 6px; background: #edf2f7; border-radius: 3px; overflow: hidden; }
.tc-bar i { display: block; height: 100%; background: linear-gradient(90deg, #35a2f5, #017de4); border-radius: 3px; }
.tc-sub { font-size: 12px; color: #8a9aab; }

.proj-list { margin-top: 10px; padding-top: 8px; border-top: 1px dashed #dbe8f5; }
.p-item { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 4px; cursor: pointer; font-size: 12.5px; color: #35506a; }
.p-item:hover { background: #f2f8fe; }
.p-item.on { background: #e8f3fd; color: #017de4; font-weight: 600; }
.p-num { width: 20px; height: 20px; flex: none; border-radius: 3px; background: #eef5fc; color: #017de4; font-size: 11.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.p-item.on .p-num { background: #017de4; color: #fff; }
.p-name { flex: 1; min-width: 0; line-height: 1.4; }
.p-rate { flex: none; font-size: 12.5px; font-variant-numeric: tabular-nums; }
.pg-tag { font-size: 11.5px; padding: 1px 7px; border-radius: 2px; white-space: nowrap; }
.pg-tag.done { color: #26a869; background: #eef8f2; }
.pg-tag.ing { color: #017de4; background: #eaf4fe; }
.pg-tag.plan { color: #7a8fa5; background: #f2f4f7; }

/* 地图 + 明细（放在左侧） */
.pt-right { flex: 1; min-width: 0; order: 1; display: flex; flex-direction: column; gap: 10px; }
.pt-map { flex: 1; min-height: 0; border: 1px solid var(--bnd); border-radius: 4px; overflow: hidden; }
.pt-detail { flex: none; height: 252px; display: flex; flex-direction: column; }
.dt-hd {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-bottom: 1px solid #eef2f6;
  background: #f7fafd;
}
.dt-hd b { font-size: 13.5px; color: #245c85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 46%; }
.dt-sub { font-size: 12.5px; color: #7a8fa5; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.btn-exp {
  margin-left: auto;
  height: 28px;
  padding: 0 12px;
  border: 1px solid #017de4;
  border-radius: 3px;
  background: #fff;
  color: #017de4;
  font-size: 12.5px;
  cursor: pointer;
  flex: none;
}
.btn-exp:hover { background: #f2f8ff; }
.pt-detail .bd { flex: 1; min-height: 0; overflow: auto; padding: 0; }
.pt-detail table.dt th { background: #dbeafb; color: #35506a; font-weight: 500; padding: 8px 6px; position: sticky; top: 0; z-index: 1; white-space: nowrap; }
.pt-detail table.dt td { padding: 7px 6px; font-size: 13px; }
.pt-detail table.dt tbody tr { cursor: pointer; }
.pt-detail table.dt tbody tr:hover { background: #f5f9fe; }
.pt-detail table.dt tbody tr.sel { background: #eaf4fe; }
.act { font-size: 11.5px; padding: 1px 7px; border-radius: 2px; font-weight: 600; }
.proj-col { text-align: center !important; color: #5b6b7b; }
.empty { color: #93a4b5; padding: 24px 0 !important; }
</style>
