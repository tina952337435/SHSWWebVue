<template>
  <div class="rp">
    <!-- 左侧：预览区 -->
    <div class="rp-main">
      <div class="rp-main-hd">
        <span class="l"><span class="ico">▤</span>年报预览</span>
      </div>

      <div class="rp-frame">
        <template v-if="pvOk === true">
          <PdfViewer v-if="usePdfViewer" :src="TEMPLATE_URL" @fallback="usePdfViewer = false" />
          <iframe v-else :src="TEMPLATE_URL" class="f" title="年报预览" />
        </template>
        <div v-else-if="pvOk === false" class="pv-miss">
          <div class="t1">未找到年报模板文件</div>
          <div class="t2">
            请把年报模板 PDF 放到项目 <code>public/templates/</code> 目录，<br />
            并命名为 <code>shuiziyuan.pdf</code>
          </div>
        </div>
        <div v-else class="pv-loading">正在加载模板…</div>
      </div>
    </div>

    <!-- 右侧：归档列表 -->
    <div class="rp-side">
      <div class="rp-side-hd">
        <span class="hd-ops">
          <!-- <ExportButton @export="exportCsv" /> -->
          <button class="btn-dl add" type="button" @click="openUpload">＋ 上传</button>
        </span>
      </div>

      <div class="rp-filter">
        <div class="rp-f-row">
          <span class="lb">年份</span>
          <select v-model="fYear">
            <option value="all">全部年份</option>
            <option v-for="y in YEARS" :key="y" :value="y">{{ y }} 年</option>
          </select>
        </div>
        <div class="rp-f-row">
          <span class="lb">类型</span>
          <div class="chips">
            <button type="button" class="chip" :class="{ on: fType === 'all' }" @click="fType = 'all'">全部</button>
            <button
              v-for="t in TYPES" :key="t" type="button" class="chip"
              :class="{ on: fType === t }" @click="fType = t"
            >{{ t }}</button>
          </div>
        </div>
      </div>

      <div class="rp-list">
        <div
          v-for="r in rows"
          :key="r.id"
          class="rp-item"
        >
          <div class="rp-item-hd">
            <div class="nm">{{ r.year }} 年 · {{ r.type }}</div>
            <button class="x" type="button" title="删除" @click.stop="remove(r)">×</button>
          </div>
          <div class="sub name" :title="r.name">{{ r.name }}</div>
          <div class="sub">{{ sizeText(r.size) }} · {{ r.time }}</div>
        </div>
        <div v-if="!rows.length" class="empty">暂无年报归档，点击右上角「＋ 上传」</div>
      </div>
    </div>

    <!-- 上传弹窗 -->
    <el-dialog v-model="upVisible" title="上传年报" width="520px" append-to-body>
      <div class="up-form">
        <div class="up-row">
          <label>年份</label>
          <select v-model.number="upYear">
            <option v-for="y in YEARS" :key="y" :value="y">{{ y }} 年</option>
          </select>
        </div>
        <div class="up-row">
          <label>类型</label>
          <div class="chips">
            <button
              v-for="t in TYPES" :key="t" type="button" class="chip"
              :class="{ on: upType === t }" @click="upType = t"
            >{{ t }}</button>
          </div>
        </div>
        <div class="up-row">
          <label>文件</label>
          <div class="up-drop" :class="{ has: !!upFile }" @click="pickFile">
            <input ref="fileRef" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx" hidden @change="onFile" />
            <template v-if="upFile">
              <span class="fn">{{ upFile.name }}</span>
              <span class="fs">{{ sizeText(upFile.size) }}</span>
            </template>
            <template v-else>
              <span class="ico">⬆</span>
              <span>点击选择文件（PDF / Word / Excel，≤ 5MB）</span>
            </template>
          </div>
        </div>
        <div class="up-tip">上传后文件进入年报归档列表，支持在线预览、下载和删除；演示版文件仅保存在本机浏览器。</div>
      </div>
      <template #footer>
        <button class="btn-plain" @click="upVisible = false">取消</button>
        <button class="btn-dl" :disabled="!upFile || saving" @click="doUpload">{{ saving ? '上传中…' : '确认上传' }}</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ExportButton from '@/components/ExportButton.vue'
import PdfViewer from '@/components/PdfViewer.vue'
import { downloadCsv } from '@/utils/csv'

const KEY = 'shsw-annual-reports-v1'
const TYPES = ['水资源年报', '水文年报', '水资源公报']
const YEARS = (() => {
  const now = new Date().getFullYear()
  return [now, now - 1, now - 2, now - 3, now - 4]
})()
const MAX_SIZE = 5 * 1024 * 1024

function pad(n) { return String(n).padStart(2, '0') }
function now() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function sizeText(n) {
  if (!n && n !== 0) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) return arr
    }
  } catch (e) { /* 忽略损坏数据 */ }
  // 演示：预置两条归档记录
  return [
    { id: 'a1', year: YEARS[1], type: '水资源公报', name: '2025年上海市水资源公报（定稿）.pdf', size: 2_310_144, uploader: '管理员', time: '2026-02-08 10:24' },
    { id: 'a2', year: YEARS[1], type: '水资源年报', name: '2025年上海市水资源年报（定稿）.docx', size: 1_048_576, uploader: '管理员', time: '2026-03-12 15:40' }
  ]
}

const records = ref(load())
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(records.value)) } catch (e) { /* 超出配额时忽略 */ }
}

const fYear = ref('all')
const fType = ref('all')
const rows = computed(() =>
  records.value
    .filter((r) => (fYear.value === 'all' || r.year === fYear.value) && (fType.value === 'all' || r.type === fType.value))
    .sort((a, b) => (a.time < b.time ? 1 : -1))
)

/* ---------- 预览：固定使用年报模板 public/templates/shuiziyuan.pdf ---------- */
const TEMPLATE_URL = `${import.meta.env.BASE_URL}templates/shuiziyuan.pdf`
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

onMounted(checkTemplate)

/* ---------- 上传 ---------- */
const upVisible = ref(false)
const upYear = ref(YEARS[0])
const upType = ref(TYPES[0])
const upFile = ref(null)
const fileRef = ref(null)
const saving = ref(false)

function openUpload() {
  upFile.value = null
  upYear.value = YEARS[0]
  upType.value = TYPES[0]
  upVisible.value = true
}
function pickFile() { fileRef.value && fileRef.value.click() }
function onFile(e) {
  const f = e.target.files && e.target.files[0]
  if (!f) return
  if (f.size > MAX_SIZE) {
    ElMessage.warning({ message: '文件超过 5MB，请压缩后再上传', offset: 78 })
    e.target.value = ''
    return
  }
  upFile.value = f
}

function doUpload() {
  if (!upFile.value) return
  saving.value = true
  setTimeout(() => {
    const f = upFile.value
    const rec = {
      id: `a${Date.now()}`,
      year: upYear.value,
      type: upType.value,
      name: f.name,
      size: f.size,
      uploader: '管理员',
      time: now()
    }
    records.value.unshift(rec)
    persist()
    saving.value = false
    upVisible.value = false
    ElMessage.success({ message: `已归档：${f.name}`, offset: 78 })
  }, 400)
}

/* ---------- 删除 ---------- */
function remove(r) {
  ElMessageBox.confirm(`确定删除「${r.name}」这条归档记录吗？`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'info'
  })
    .then(() => {
      records.value = records.value.filter((x) => x.id !== r.id)
      persist()
      ElMessage.success({ message: '归档记录已删除', offset: 78 })
    })
    .catch(() => {})
}

function exportCsv() {
  const head = ['序号', '年份', '类型', '文件名称', '文件大小', '上传人', '上传时间']
  const lines = rows.value.map((r, i) => [i + 1, `${r.year}年`, r.type, r.name, sizeText(r.size), r.uploader, r.time])
  downloadCsv('年报归档清单.csv', head, lines)
}
</script>

<style scoped>
.rp { display: flex; height: 100%; background: #f2f4f7; }

/* 左侧预览 */
.rp-main { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 12px; gap: 10px; }
.rp-main-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between;
  height: 42px; padding: 0 14px; background: #fff; border: 1px solid var(--bnd); border-radius: 4px;
}
.rp-main-hd .l {
  display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: #1f2d3d;
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.rp-main-hd .ico { color: #017de4; }
.rp-frame { flex: 1; min-height: 0; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; overflow: hidden; }
.rp-frame .f { width: 100%; height: 100%; border: none; display: block; }
.pv-loading { height: 100%; display: flex; align-items: center; justify-content: center; color: #8a94a3; font-size: 13px; }
.pv-miss {
  height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 24px; text-align: center;
}
.pv-miss .t1 { font-size: 15px; font-weight: 700; color: #5b6b7b; word-break: break-all; }
.pv-miss .t2 { font-size: 12.5px; line-height: 2; color: #8296a8; }
.pv-miss code { padding: 1px 6px; border-radius: 3px; background: #eaf1f9; color: #1f6fb5; font-size: 12px; }

/* 右侧列表 */
.rp-side {
  width: 340px; flex: none; display: flex; flex-direction: column;
  background: #fff; border-left: 1px solid var(--bnd);
}
.rp-side-hd {
  flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 8px;
  height: 54px; padding: 0 14px; border-bottom: 1px solid #ebeef5;
}
.rp-side-hd .hd-ops { display: flex; align-items: center; gap: 8px; }
.rp-side-hd .add { height: 30px; padding: 0 13px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.rp-filter { flex: none; display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border-bottom: 1px solid #ebeef5; }
.rp-f-row { display: flex; align-items: center; gap: 6px; }
.rp-f-row .lb { flex: none; width: 30px; font-size: 13px; color: #5b6b7b; }
.rp-filter select {
  flex: 1; min-width: 0; height: 30px; padding: 0 8px; border: 1px solid #dcdfe6; border-radius: 3px;
  font-size: 13px; font-family: inherit; color: #303133; background: #fff; outline: none; cursor: pointer;
}
.rp-filter select:focus { border-color: #017de4; }

/* 类型：少选项直接用按钮组，不用下拉 */
.chips { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 5px; }
.chip {
  height: 28px; padding: 0 6px; border: 1px solid #dcdfe6; border-radius: 3px;
  background: #fff; color: #303133; font-size: 12px; font-family: inherit;
  line-height: 1; cursor: pointer; white-space: nowrap; transition: all .15s ease;
}
.chip:hover { border-color: #017de4; color: #017de4; }
.chip.on {
  border-color: #017de4; background: #017de4; color: #fff; font-weight: 600;
}
.chip.on:hover { color: #fff; }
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
.rp-item .sub.name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.empty { padding: 30px 0; text-align: center; color: #909399; font-size: 13px; }

/* 上传表单 */
.up-form { display: flex; flex-direction: column; gap: 14px; }
.up-row { display: flex; align-items: center; gap: 12px; }
.up-row > label { width: 60px; flex: none; font-size: 14px; color: #5b6b7b; }
.up-row select {
  height: 34px; padding: 0 10px; border: 1px solid #dcdfe6; border-radius: 4px;
  font-size: 14px; font-family: inherit; color: #303133; background: #fff; outline: none; cursor: pointer;
  min-width: 180px;
}
.up-row select:focus { border-color: #017de4; }
.up-drop {
  flex: 1; min-height: 84px; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 4px; padding: 12px; border: 1px dashed #c7d5e5; border-radius: 6px; background: #fafcff;
  font-size: 12.5px; color: #8296a8; cursor: pointer; transition: border-color .15s, background .15s;
}
.up-drop:hover { border-color: #017de4; background: #f5f9ff; }
.up-drop.has { border-style: solid; border-color: #b7d4ef; background: #f5f9ff; }
.up-drop .ico { font-size: 20px; color: #7fb2e8; }
.up-drop .fn { font-size: 13px; color: #1f2d3d; font-weight: 600; word-break: break-all; text-align: center; }
.up-drop .fs { font-size: 12px; color: #8a94a3; }
.up-tip { font-size: 12px; color: #8a94a3; line-height: 1.8; }
</style>
