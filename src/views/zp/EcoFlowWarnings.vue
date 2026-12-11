<template>
  <div class="ew">
    <div class="ew-body">
      <div class="card ew-table">
        <!-- 筛选条件 -->
        <div class="ew-cond">
          <div class="fld">
            <label>开始时间</label>
            <select v-model="startYear">
              <option v-for="y in years" :key="y" :value="y">{{ y }} 年</option>
            </select>
            <select v-model="startMonth">
              <option value="all">全年</option>
              <option v-for="m in 12" :key="m" :value="m">{{ m }} 月</option>
            </select>
          </div>
          <div class="fld">
            <label>结束时间</label>
            <select v-model="endYear">
              <option v-for="y in years" :key="y" :value="y">{{ y }} 年</option>
            </select>
            <select v-model="endMonth">
              <option value="all">全年</option>
              <option v-for="m in 12" :key="m" :value="m">{{ m }} 月</option>
            </select>
          </div>
          <div class="fld">
            <label>行政分区</label>
            <select v-model="fDistrict">
              <option value="all">全部</option>
              <option v-for="d in districts" :key="d" :value="d">{{ d }}</option>
            </select>
          </div>
          <div class="fld">
            <label>断面名称</label>
            <select v-model="fSection">
              <option value="all">全部</option>
              <option v-for="s in sections" :key="s" :value="s">{{ s }}</option>
            </select>
          </div>
          <button class="query-btn" type="button" @click="applyQuery">查询</button>
          <ExportButton @export="exportCsv" />
          <button class="add-btn" type="button" @click="warnVisible = true">＋ 添加</button>
        </div>

        <div class="bd">
          <table class="dt">
            <thead>
              <tr>
                <th style="width:56px">序号</th>
                <th style="width:160px">填写时间</th>
                <th style="width:120px">行政分区</th>
                <th style="width:120px">断面</th>
                <th class="num" style="width:120px">预降水位(m)</th>
                <th>情况说明</th>
                <th style="width:80px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in filtered" :key="r.id">
                <td class="muted">{{ i + 1 }}</td>
                <td class="num">{{ r.time }}</td>
                <td>{{ districtOf(r.section) }}</td>
                <td><b>{{ r.section }}</b></td>
                <td class="num">{{ r.level || '—' }}</td>
                <td class="desc" :title="r.desc">{{ r.desc }}</td>
                <td><button class="del" type="button" @click="del(r)">删除</button></td>
              </tr>
              <tr v-if="!filtered.length">
                <td colspan="7" class="empty">暂无调度记录</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <WarnPublishModal v-model="warnVisible" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { records, removeRecord, districtOf } from '@/store/ecoWarnRecords'
import { WL_SECTIONS } from '@/data/waterLevel'
import ExportButton from '@/components/ExportButton.vue'
import WarnPublishModal from './components/WarnPublishModal.vue'
import { downloadCsv } from '@/utils/csv'

const warnVisible = ref(false)

const districts = [...new Set(WL_SECTIONS.map((s) => s.district))]
const sections = WL_SECTIONS.map((s) => s.name)

const nowYear = new Date().getFullYear()
const years = computed(() => {
  const s = new Set(records.value.map((r) => Number(r.time.slice(0, 4))).filter(Boolean))
  s.add(nowYear)
  s.add(nowYear - 1)
  return [...s].sort((a, b) => b - a)
})

/* 草稿态（输入） */
const startYear = ref(nowYear)
const startMonth = ref('all')
const endYear = ref(nowYear)
const endMonth = ref('all')
const fDistrict = ref('all')
const fSection = ref('all')

/* 生效态（点「查询」后应用） */
const q = ref({
  startYear: nowYear, startMonth: 'all',
  endYear: nowYear, endMonth: 'all',
  district: 'all', section: 'all'
})

function applyQuery() {
  q.value = {
    startYear: startYear.value,
    startMonth: startMonth.value,
    endYear: endYear.value,
    endMonth: endMonth.value,
    district: fDistrict.value,
    section: fSection.value
  }
}

const filtered = computed(() => {
  const sm = q.value.startMonth === 'all' ? '01' : String(q.value.startMonth).padStart(2, '0')
  const em = q.value.endMonth === 'all' ? '12' : String(q.value.endMonth).padStart(2, '0')
  const lo = `${q.value.startYear}${sm}`
  const hi = `${q.value.endYear}${em}`
  return records.value.filter((r) => {
    const ym = r.time.slice(0, 7).replace('-', '')
    if (ym < lo || ym > hi) return false
    if (q.value.district !== 'all' && districtOf(r.section) !== q.value.district) return false
    if (q.value.section !== 'all' && r.section !== q.value.section) return false
    return true
  })
})

function del(r) {
  ElMessageBox.confirm(`确定删除「${r.section}」这条调度记录吗？`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'info'
  })
    .then(() => {
      removeRecord(r.id)
      ElMessage.success({ message: '已删除', offset: 78 })
    })
    .catch(() => {})
}

function exportCsv() {
  const head = ['序号', '填写时间', '行政分区', '断面', '预降水位(m)', '情况说明']
  const lines = filtered.value.map((r, i) => [i + 1, r.time, districtOf(r.section), r.section, r.level || '—', r.desc])
  downloadCsv('调度记录.csv', head, lines)
}
</script>

<style scoped>
.ew-cond {
  flex: none; display: flex; align-items: center; flex-wrap: wrap; gap: 14px;
  padding: 12px 16px; border-bottom: 1px solid #ebeef5;
}
.ew-cond .fld { display: flex; align-items: center; gap: 8px; }
.ew-cond .fld label { font-size: 13px; color: #5b6b7b; white-space: nowrap; }
.ew-cond select {
  height: 32px; padding: 0 8px; border: 1px solid #dcdfe6; border-radius: 3px;
  font-size: 13px; font-family: inherit; color: #303133; background: #fff; outline: none; cursor: pointer;
}
.ew-cond select:focus { border-color: #017de4; }

.query-btn {
  height: 32px; padding: 0 20px; border: none; border-radius: 4px;
  background: #017de4; color: #fff; font-size: 13px; font-family: inherit; cursor: pointer;
}
.query-btn:hover { background: #0b6bb5; }

.add-btn {
  height: 30px; padding: 0 14px; border: 1px solid #017de4; border-radius: 4px;
  background: #fff; color: #017de4; font-size: 13px; font-family: inherit; cursor: pointer;
}
.add-btn:hover { background: #eaf4fe; }
.desc { text-align: left; max-width: 380px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.del { border: none; background: none; color: #c0392b; font-size: 12.5px; cursor: pointer; }
.del:hover { text-decoration: underline; }
</style>
