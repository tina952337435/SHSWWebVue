<template>
  <div class="rm">
    <div class="rm-bar">
      <div class="l"><span class="ico">▤</span>水质自动监测月报</div>
      <div class="r">
        <span>年份</span>
        <select v-model="fYear">
          <option value="all">全部</option>
          <option v-for="y in years" :key="y" :value="y">{{ y }}年</option>
        </select>
        <span>月份</span>
        <select v-model="fMonth">
          <option value="all">全部</option>
          <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}月</option>
        </select>
        <span class="cnt">共 {{ rows.length }} 份</span>
        <ExportButton @export="exportCsv" />
        <button class="btn-dl rm-add" type="button" @click="addReport">＋ 添加</button>
      </div>
    </div>

    <div class="rm-body">
      <div class="rm-card">
        <table class="dt">
          <thead>
            <tr>
              <th style="width:64px">序号</th>
              <th>报告名称</th>
              <th style="width:110px">期号</th>
              <th style="width:110px">统计月份</th>
              <th style="width:110px">监测站点数</th>
              <th style="width:100px">优良率</th>
              <th style="width:110px">超标站点</th>
              <th style="width:150px">生成时间</th>
              <th style="width:170px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="r.id">
              <td>{{ i + 1 }}</td>
              <td>{{ r.year }}年{{ r.month }}月上海市水质自动监测月报</td>
              <td>第 {{ r.month }} 期</td>
              <td>{{ r.id }}</td>
              <td class="num">{{ stats(r).total }}</td>
              <td class="num">{{ stats(r).goodRate.toFixed(1) }}%</td>
              <td class="num">{{ stats(r).exceed }}</td>
              <td>{{ r.savedAt }}</td>
              <td>
                <span class="op" @click="preview">预览</span>
                <span class="op" @click="openTemplate">下载</span>
                <span class="op del" @click="remove(r)">删除</span>
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="9" class="empty">暂无月报记录，点击右上角「＋ 添加」生成月报</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 预览弹窗：打开官方月报模板 PDF -->
    <div v-if="pv.open" class="pv-mask" @click.self="pv.open = false">
      <div class="pv-box">
        <div class="pv-hd">
          <span>月报预览</span>
          <button class="pv-x" type="button" @click="pv.open = false">×</button>
        </div>
        <div class="pv-bd">
          <iframe v-if="pvOk === true" :src="TEMPLATE_URL" class="pv-frame" />
          <div v-else-if="pvOk === false" class="pv-miss">
            <div class="t1">未找到月报模板文件</div>
            <div class="t2">
              请把《2026年9月上海市水质自动监测月报.pdf》<br />
              复制到项目 <code>public/templates/</code> 目录，并命名为 <code>water-auto-monthly.pdf</code>
            </div>
          </div>
          <div v-else class="pv-loading">正在加载模板…</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import ExportButton from '@/components/ExportButton.vue'
import { AUTO_REPORT_MONTHS, statsOf } from '@/data/waterAutoReport'
import { records, removeRecord } from '@/store/waterAutoReport'
import { downloadCsv } from '@/utils/csv'

const TEMPLATE_URL = `${import.meta.env.BASE_URL}templates/water-auto-monthly.pdf`

const MONTHS = AUTO_REPORT_MONTHS
const router = useRouter()

const fYear = ref('all')
const fMonth = ref('all')

function addReport() { router.push('/szjg/szyybg') }

const years = computed(() => [...new Set(records.value.map((r) => r.year))].sort((a, b) => b - a))
const rows = computed(() =>
  records.value.filter(
    (r) => (fYear.value === 'all' || r.year === fYear.value) && (fMonth.value === 'all' || r.month === fMonth.value)
  )
)

/** 列表里的站点数 / 优良率 / 超标数按年月现算，保证与纸面一致 */
const ST = new Map()
function stats(r) {
  const k = r.id
  if (!ST.has(k)) ST.set(k, statsOf(r.year, r.month))
  return ST.get(k)
}

/* ============ 预览 / 下载：打开官方月报模板 PDF ============ */
const pv = ref({ open: false })
const pvOk = ref(null) // null=检测中 true=可预览 false=文件缺失

/** 先确认模板文件确实存在且是 PDF（避免 404 时 iframe 渲染成首页） */
async function preview() {
  pv.value = { open: true }
  pvOk.value = null
  try {
    const res = await fetch(TEMPLATE_URL)
    const buf = await res.arrayBuffer()
    const sig = new TextDecoder().decode(buf.slice(0, 4))
    pvOk.value = res.ok && sig === '%PDF'
  } catch (e) {
    pvOk.value = false
  }
}

function openTemplate() { window.open(TEMPLATE_URL, '_blank', 'noopener,noreferrer') }

/* ============ 导出 / 删除 ============ */
function exportCsv() {
  const head = ['序号', '报告名称', '期号', '统计月份', '监测站点数', '优良率', '超标站点', '生成时间']
  const lines = rows.value.map((r, i) => [
    i + 1, `${r.year}年${r.month}月上海市水质自动监测月报`, `第 ${r.month} 期`, r.id,
    stats(r).total, stats(r).goodRate.toFixed(1) + '%', stats(r).exceed, r.savedAt
  ])
  downloadCsv('水质自动监测月报记录.csv', head, lines)
}

function remove(rec) {
  ElMessageBox.confirm(`确定删除「${rec.id}」期月报记录吗？`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'info'
  })
    .then(() => {
      removeRecord(rec.id)
      ElMessage.success({ message: '月报记录已删除', offset: 78 })
    })
    .catch(() => {})
}
</script>

<style scoped>
.rm-add {
  height: 30px;
  padding: 0 14px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  margin-left: 2px;
}

/* 预览弹窗 */
.pv-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .45);
}
.pv-box {
  width: min(1400px, 94vw);
  height: 92vh;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(10, 35, 60, .4);
}
.pv-hd {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 52px;
  padding: 0 18px;
  border-bottom: 1px solid #ebeef5;
  font-size: 16px;
  font-weight: 700;
  color: #1f2d3d;
}
.pv-x {
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #909399;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.pv-x:hover { background: #f2f4f7; color: #017de4; }
.pv-bd { flex: 1; min-height: 0; padding: 0; background: #f5f7fa; }
.pv-frame { width: 100%; height: 100%; border: none; background: #fff; display: block; }
.pv-loading { height: 100%; display: flex; align-items: center; justify-content: center; color: #8a94a3; font-size: 13px; }
.pv-miss {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  text-align: center;
}
.pv-miss .t1 { font-size: 15px; font-weight: 700; color: #5b6b7b; }
.pv-miss .t2 { font-size: 12.5px; line-height: 2; color: #8296a8; }
.pv-miss code { padding: 1px 6px; border-radius: 3px; background: #eaf1f9; color: #1f6fb5; font-size: 12px; }
</style>
