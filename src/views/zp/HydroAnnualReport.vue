<template>
  <div class="rp">
    <!-- 左侧：在线预览区 -->
    <div class="rp-main">
      <div class="rp-main-hd">
        <span class="l"><span class="ico">▤</span>{{ cur ? cur.name : '水文年度报告' }}</span>
      </div>
      <div class="rp-frame">
        <template v-if="pvOk === true">
          <PdfViewer v-if="usePdfViewer" :src="TEMPLATE_URL" @fallback="usePdfViewer = false" />
          <iframe v-else :src="TEMPLATE_URL" class="f" title="水文年度报告预览" />
        </template>
        <div v-else-if="pvOk === false" class="pv-miss">
          <div class="t1">未找到年度报告模板文件</div>
          <div class="t2">
            请把年度报告模板 PDF 复制到项目 <code>public/templates/</code> 目录，<br />
            并命名为 <code>hydro-annual-report.pdf</code>
          </div>
        </div>
        <div v-else class="pv-loading">正在加载模板…</div>
      </div>
    </div>

    <!-- 右侧：记录列表 -->
    <div class="rp-side">
      <div class="rp-side-hd">
        <span class="t">年度报告记录</span>
        <button class="btn-dl add" type="button" @click="openAdd">＋ 添加</button>
      </div>
      <div class="rp-filter">
        <select v-model="fYear">
          <option value="all">全部年份</option>
          <option v-for="y in years" :key="y" :value="y">{{ y }}年</option>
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
            <div class="nm">{{ r.period }}</div>
            <button class="x" type="button" title="删除" @click.stop="remove(r)">×</button>
          </div>
          <div class="sub">{{ r.issue }}</div>
        </div>
        <div v-if="!rows.length" class="empty">暂无年度报告记录，点击右上角「＋ 添加」生成</div>
      </div>
    </div>

    <!-- 添加年度报告（弹窗样式与地图站点弹窗一致） -->
    <div v-if="addOpen" class="pop-mask" @click.self="addOpen = false">
      <div class="pop add-pop">
        <div class="pop-hd">
          <div class="pop-title"><b>添加水文年度报告</b></div>
          <button class="pop-x" type="button" title="关闭" @click="addOpen = false">×</button>
        </div>
        <div class="pop-body add-body">
          <div class="add-row">
            <label>年份</label>
            <select v-model.number="addYear">
              <option v-for="y in YEAR_OPTIONS" :key="y" :value="y">{{ y }}年</option>
            </select>
          </div>
          <div class="add-tip">确认后将生成《上海市水文年度报告（{{ addYear }}年）》记录，左侧可在线预览年度报告模板。</div>
          <div class="add-ft">
            <button class="btn-cancel" type="button" @click="addOpen = false">取消</button>
            <button class="btn-ok" type="button" @click="confirmAdd">确定</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PdfViewer from '@/components/PdfViewer.vue'
import {
  hydroAnnualReports,
  saveHydroAnnualReport,
  removeHydroAnnualReport
} from '@/store/hydroAnnualReport'

const TEMPLATE_URL = `${import.meta.env.BASE_URL}templates/hydro-annual-report.pdf`

const fYear = ref('all')

const years = computed(() => [...new Set(hydroAnnualReports.value.map((r) => r.year))].sort((a, b) => b - a))
const rows = computed(() =>
  hydroAnnualReports.value
    .filter((r) => fYear.value === 'all' || r.year === fYear.value)
    .slice()
    .sort((a, b) => b.year - a.year)
)

// 当前选中（默认最新一期）
const cur = ref(null)
function select(r) { cur.value = r }

const pvOk = ref(null)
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

/* ---------- 添加年度报告 ---------- */
const YEAR_OPTIONS = Array.from({ length: 11 }, (_, i) => 2020 + i)
const addOpen = ref(false)
const addYear = ref(new Date().getFullYear() - 1)

function openAdd() {
  addYear.value = new Date().getFullYear() - 1
  addOpen.value = true
}

function confirmAdd() {
  const { created, record } = saveHydroAnnualReport(addYear.value)
  addOpen.value = false
  cur.value = record
  ElMessage.success({ message: `${record.period}年度报告已${created ? '添加' : '更新'}`, offset: 78 })
}

function remove(rec) {
  ElMessageBox.confirm(`确定删除「${rec.period}」水文年度报告吗？`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      removeHydroAnnualReport(rec.id)
      if (cur.value && cur.value.id === rec.id) cur.value = rows.value[0] || null
      ElMessage.success({ message: '年度报告记录已删除', offset: 78 })
    })
    .catch(() => {})
}

onMounted(() => {
  checkTemplate()
  const list = hydroAnnualReports.value.slice().sort((a, b) => b.year - a.year)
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

/* 添加弹窗：沿用地图站点弹窗样式 */
.pop-mask {
  position: fixed; inset: 0; z-index: 2000;
  display: flex; align-items: center; justify-content: center;
  padding: 24px; background: rgba(13, 35, 58, .3);
}
.pop {
  width: 420px; max-width: 94%;
  background: #fff; border-radius: 5px;
  box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
  display: flex; flex-direction: column; overflow: hidden;
}
.pop-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 20px; background: linear-gradient(135deg, #1c86e8, #005db8); color: #fff;
}
.pop-title b { font-size: 17px; font-weight: 700; color: #fff; }
.pop-x {
  width: 28px; height: 28px; padding: 0; flex: none;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 50%;
  background: rgba(255, 255, 255, .12); color: #fff;
  font-size: 18px; line-height: 1; cursor: pointer;
}
.pop-x:hover { background: rgba(255, 255, 255, .28); }
.pop-body { flex: 1; padding: 18px 20px 16px; }
.add-row { display: flex; align-items: center; gap: 12px; }
.add-row label { font-size: 13.5px; color: #35506a; flex: none; }
.add-row select {
  flex: 1; height: 32px; border: 1px solid #dcdfe6; border-radius: 4px;
  padding: 0 8px; font-size: 13px; color: #303133; font-family: inherit; outline: none; background: #fff;
}
.add-row select:focus { border-color: #017de4; }
.add-tip { margin-top: 12px; font-size: 12.5px; line-height: 1.8; color: #7a8fa5; }
.add-ft { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
.btn-cancel, .btn-ok { height: 32px; padding: 0 18px; border-radius: 4px; font-size: 13px; cursor: pointer; }
.btn-cancel { border: 1px solid #dcdfe6; background: #fff; color: #5b6b7b; }
.btn-cancel:hover { border-color: #017de4; color: #017de4; }
.btn-ok { border: none; background: #017de4; color: #fff; }
.btn-ok:hover { background: #0169c2; }
</style>
