<template>
  <div class="al">
    <div class="io-cond">
      <div class="io-fld">
        <label>站点</label>
        <select v-model="stCode" style="width: 160px">
          <option value="">全部站点</option>
          <option v-for="s in stationOptions" :key="s.code" :value="s.code">{{ s.nm }}</option>
        </select>
      </div>
      <div class="io-fld">
        <label>开始日期</label>
        <input v-model="start" type="date" min="2024-01-01" max="2026-12-31" />
      </div>
      <div class="io-fld">
        <label>结束日期</label>
        <input v-model="end" type="date" min="2024-01-01" max="2026-12-31" />
      </div>
      <div class="io-fld">
        <button class="btn-query" type="button" @click="applyQuery">查询</button>
      </div>
    </div>

    <div class="al-body">
      <table class="dt al-tbl">
        <thead>
          <tr>
            <th style="width:64px">序号</th>
            <th style="width:120px">站名</th>
            <th style="width:168px">时间</th>
            <th style="width:130px">监测项</th>
            <th style="width:120px">修改前的值</th>
            <th style="width:120px">修改后的值</th>
            <th style="width:130px">修改者</th>
            <th style="width:170px">修改时间</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in pageRows" :key="r.id" :class="{ ignored: r.remark === '已忽略' }">
            <td>{{ (page - 1) * PAGE + i + 1 }}</td>
            <td>{{ r.nm }}</td>
            <td class="tm">{{ r.time }}</td>
            <td>{{ r.item || '—' }}</td>
            <td>{{ r.before }}</td>
            <td>{{ r.after }}</td>
            <td>{{ r.by }}</td>
            <td class="tm">{{ r.at }}</td>
            <td>{{ r.remark }}</td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="9" class="empty">暂无审核日志</td>
          </tr>
        </tbody>
      </table>
      <div class="al-page">
        <span>共 {{ rows.length }} 条</span>
        <button class="pg" type="button" :disabled="page === 1" @click="page--">上一页</button>
        <span>第 {{ page }} / {{ pages }} 页</span>
        <button class="pg" type="button" :disabled="page === pages" @click="page++">下一页</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { auditLogs } from '@/store/waterAudit'
import { WQ_STATIONS } from '@/data/waterQuality'

const stationOptions = WQ_STATIONS
const stCode = ref('')
const start = ref('2025-12-01')
const end = ref('2026-12-31')
const applied = ref({ stCode: '', start: '2025-12-01', end: '2026-12-31' })

function applyQuery() {
  applied.value = { stCode: stCode.value, start: start.value, end: end.value }
  page.value = 1
}

const rows = computed(() => auditLogs.value.filter((r) => {
  const a = applied.value
  if (a.stCode && r.code !== a.stCode) return false
  const day = (r.at || '').slice(0, 10)
  if (a.start && day < a.start) return false
  if (a.end && day > a.end) return false
  return true
}))

const PAGE = 20
const page = ref(1)
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE)))
const pageRows = computed(() => rows.value.slice((page.value - 1) * PAGE, page.value * PAGE))
watch(pages, () => { if (page.value > pages.value) page.value = 1 })
</script>

<style scoped>
.al { display: flex; flex-direction: column; height: 100%; background: #f2f4f7; }
.io-cond { flex: none; display: flex; align-items: center; flex-wrap: wrap; gap: 16px; padding: 12px 16px; background: #fff; border-bottom: 1px solid var(--bnd); }
.io-fld { display: flex; align-items: center; gap: 8px; }
.io-fld > label { font-size: 13.5px; font-weight: 700; color: #3a4a5e; white-space: nowrap; }
.io-fld select, .io-fld input[type="date"] {
  height: 32px; border: 1px solid #dcdfe6; border-radius: 3px; padding: 0 8px;
  font-size: 13px; color: #303133; background: #fff; outline: none;
}
.io-fld select:focus, .io-fld input[type="date"]:focus { border-color: #2f80ed; }
.btn-query {
  height: 32px; padding: 0 22px; border: none; border-radius: 3px;
  background: #2f80ed; color: #fff; font-size: 13px; cursor: pointer;
}
.btn-query:hover { background: #1c6fd8; }
.al-body { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 12px; }
.al-body { background: #fff; }
.al-tbl { font-size: 13px; }
.al-tbl th, .al-tbl td { text-align: center; padding: 10px 8px; border-bottom: 1px solid #eef2f6; border-right: none; white-space: nowrap; }
.al-tbl thead th { background: #f2f8ff; color: #35506a; font-weight: 600; position: sticky; top: 0; z-index: 1; border-bottom: 1px solid #e0eaf5; }
.al-tbl tbody tr:nth-child(even) { background: #fafcff; }
.al-tbl tbody tr:hover { background: #f2f8ff; }
.al-tbl tbody tr.ignored { background: #fff6e9; }
.al-tbl tbody tr.ignored:hover { background: #ffefd9; }
.al-tbl td.tm { color: #35506a; font-variant-numeric: tabular-nums; }
.al-tbl .empty { padding: 30px 0; color: #93a4b5; }
.al-page { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 10px 12px; font-size: 13px; color: #606266; }
.al-page span:first-child { margin-right: auto; color: #8a9aab; }
.pg { height: 28px; border: 1px solid #d6dfe9; background: #fff; border-radius: 3px; font-size: 12.5px; color: #5b6b7b; cursor: pointer; padding: 0 10px; }
.pg:hover:not(:disabled) { border-color: #017de4; color: #017de4; }
.pg:disabled { opacity: .45; cursor: default; }
</style>
