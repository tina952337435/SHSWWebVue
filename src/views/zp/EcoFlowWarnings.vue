<template>
  <div class="ew">
    <div class="ew-body">
      <div class="card ew-table">
        <div class="ew-toolbar">
          <span class="ew-tip">共 {{ records.length }} 条调度记录</span>
          <span class="ew-ops">
            <ExportButton @export="exportCsv" />
            <button class="add-btn" type="button" @click="warnVisible = true">＋ 添加</button>
          </span>
        </div>
        <div class="bd">
          <table class="dt">
            <thead>
              <tr>
                <th style="width:56px">序号</th>
                <th style="width:160px">填写时间</th>
                <th style="width:130px">断面</th>
                <th class="num" style="width:120px">预降水位(m)</th>
                <th>情况说明</th>
                <th style="width:80px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in records" :key="r.id">
                <td class="muted">{{ i + 1 }}</td>
                <td class="num">{{ r.time }}</td>
                <td><b>{{ r.section }}</b></td>
                <td class="num">{{ r.level || '—' }}</td>
                <td class="desc" :title="r.desc">{{ r.desc }}</td>
                <td><button class="del" type="button" @click="del(r)">删除</button></td>
              </tr>
              <tr v-if="!records.length">
                <td colspan="6" class="empty">暂无调度记录，点击右上角「＋ 添加」</td>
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
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { records, removeRecord } from '@/store/ecoWarnRecords'
import ExportButton from '@/components/ExportButton.vue'
import WarnPublishModal from './components/WarnPublishModal.vue'
import { downloadCsv } from '@/utils/csv'

const warnVisible = ref(false)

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
  const head = ['序号', '填写时间', '断面', '预降水位(m)', '情况说明']
  const lines = records.value.map((r, i) => [i + 1, r.time, r.section, r.level || '—', r.desc])
  downloadCsv('调度记录.csv', head, lines)
}
</script>

<style scoped>
.add-btn {
  height: 30px; padding: 0 14px; border: 1px solid #017de4; border-radius: 4px;
  background: #fff; color: #017de4; font-size: 13px; font-family: inherit; cursor: pointer;
}
.add-btn:hover { background: #eaf4fe; }
.desc { text-align: left; max-width: 420px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.del { border: none; background: none; color: #c0392b; font-size: 12.5px; cursor: pointer; }
.del:hover { text-decoration: underline; }
</style>
