<template>
  <div class="rp">
    <!-- 左侧：在线预览区（默认展示当前选中月报） -->
    <div class="rp-main">
      <div class="rp-main-hd">
        <span class="l"><span class="ico">▤</span>{{ cur ? cur.name : '水质自动监测月报' }}</span>
      </div>
      <div class="rp-frame">
        <template v-if="pvOk === true">
          <PdfViewer v-if="usePdfViewer" :src="TEMPLATE_URL" @fallback="usePdfViewer = false" />
          <iframe v-else :src="TEMPLATE_URL" class="f" />
        </template>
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

    <!-- 右侧：记录列表 -->
    <div class="rp-side">
      <div class="rp-side-hd">
        <span class="t">月报记录</span>
        <button class="btn-dl add" type="button" @click="addReport">＋ 添加</button>
      </div>
      <div class="rp-filter">
        <select v-model="fYear">
          <option value="all">全部年份</option>
          <option v-for="y in years" :key="y" :value="y">{{ y }}年</option>
        </select>
        <select v-model="fMonth">
          <option value="all">全部月份</option>
          <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}月</option>
        </select>
      </div>
      <div class="rp-list">
        <div
          v-for="r in rows"
          :key="r.id"
          class="rp-item"
          :class="{ on: cur && cur.id === r.id }"
          @click="select(r)"
        >
          <div class="rp-item-hd">
            <div class="nm">{{ r.year }}年{{ r.month }}月</div>
            <button class="x" type="button" title="删除" @click.stop="remove(r)">×</button>
          </div>
          <div class="sub">第 {{ r.month }} 期 · 保存于 {{ r.savedAt }}</div>
        </div>
        <div v-if="!rows.length" class="empty">暂无月报记录，点击右上角「＋ 添加」生成</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import PdfViewer from '@/components/PdfViewer.vue'
import { AUTO_REPORT_MONTHS } from '@/data/waterAutoReport'
import { records, removeRecord } from '@/store/waterAutoReport'

const TEMPLATE_URL = `${import.meta.env.BASE_URL}templates/water-auto-monthly.pdf`

const MONTHS = AUTO_REPORT_MONTHS
const router = useRouter()

function addReport() { router.push('/szjg/szyybg') }

const fYear = ref('all')
const fMonth = ref('all')

const years = computed(() => [...new Set(records.value.map((r) => r.year))].sort((a, b) => b - a))
const rows = computed(() =>
  records.value
    .filter((r) => (fYear.value === 'all' || r.year === fYear.value) && (fMonth.value === 'all' || r.month === fMonth.value))
    .sort((a, b) => (a.id < b.id ? 1 : -1))
)

// 当前选中（默认最新一期）
const cur = ref(null)
function select(r) { cur.value = r }

function remove(rec) {
  ElMessageBox.confirm(`确定删除「${rec.id}」期月报记录吗？`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      removeRecord(rec.id)
      if (cur.value && cur.value.id === rec.id) {
        cur.value = rows.value[0] || null
      }
      ElMessage.success({ message: '月报记录已删除', offset: 78 })
    })
    .catch(() => {})
}

const pvOk = ref(null) // null=检测中 true=可预览 false=文件缺失
const usePdfViewer = ref(true)

async function checkTemplate() {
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

onMounted(() => {
  checkTemplate()
  const list = records.value.slice().sort((a, b) => (a.id < b.id ? 1 : -1))
  cur.value = list[0] || null
})
</script>

<style scoped>
.rp { display: flex; height: 100%; background: #f2f4f7; }

/* 左侧预览 */
.rp-main { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 12px; gap: 10px; }
.rp-main-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between;
  height: 42px; padding: 0 14px; background: #fff; border: 1px solid var(--bnd); border-radius: 4px;
}
.rp-main-hd .l { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: #1f2d3d; }
.rp-main-hd .ico { color: #017de4; }
.rp-frame { flex: 1; min-height: 0; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; overflow: hidden; }
.rp-frame .f { width: 100%; height: 100%; border: none; display: block; }
.pv-loading { height: 100%; display: flex; align-items: center; justify-content: center; color: #8a94a3; font-size: 13px; }
.pv-miss {
  height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 24px; text-align: center;
}
.pv-miss .t1 { font-size: 15px; font-weight: 700; color: #5b6b7b; }
.pv-miss .t2 { font-size: 12.5px; line-height: 2; color: #8296a8; }
.pv-miss code { padding: 1px 6px; border-radius: 3px; background: #eaf1f9; color: #1f6fb5; font-size: 12px; }

/* 右侧列表 */
.rp-side {
  width: 320px; flex: none; display: flex; flex-direction: column;
  background: #fff; border-left: 1px solid var(--bnd);
}
.rp-side-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between;
  height: 54px; padding: 0 14px; border-bottom: 1px solid #ebeef5;
}
.rp-side-hd .t { font-size: 15px; font-weight: 700; color: #1f2d3d; }
.rp-side-hd .add { height: 30px; padding: 0 13px; font-size: 13px; font-weight: 600; }
.rp-filter { flex: none; display: flex; gap: 8px; padding: 10px 12px; border-bottom: 1px solid #ebeef5; }
.rp-filter select {
  flex: 1; height: 30px; padding: 0 8px; border: 1px solid #dcdfe6; border-radius: 3px;
  font-size: 13px; font-family: inherit; color: #303133; background: #fff; outline: none; cursor: pointer;
}
.rp-filter select:focus { border-color: #017de4; }
.rp-list { flex: 1; min-height: 0; overflow: auto; padding: 8px; }
.rp-item {
  padding: 10px 12px; border: 1px solid #e6ebf2; border-radius: 5px; cursor: pointer;
  margin-bottom: 8px; transition: border-color .15s, background .15s;
}
.rp-item:hover { border-color: #b9cde3; }
.rp-item.on { border-color: #017de4; background: #eef6ff; }
.rp-item-hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.rp-item .nm { font-size: 14px; font-weight: 700; color: #1f2d3d; }
.rp-item .x {
  flex: none; width: 20px; height: 20px; padding: 0; border: none; border-radius: 50%;
  background: transparent; color: #b0bcc9; font-size: 16px; line-height: 1; cursor: pointer;
}
.rp-item .x:hover { background: #fdecea; color: #e5484d; }
.rp-item .sub { margin-top: 3px; font-size: 12px; color: #8296a8; }
.empty { padding: 30px 0; text-align: center; color: #909399; font-size: 13px; }
</style>
