<template>
  <div class="fm">
    <div class="fm-tabs">
      <span :class="{ on: tab === 'fac' }" @click="tab = 'fac'">设施台账</span>
      <span :class="{ on: tab === 'dev' }" @click="tab = 'dev'">设备台账</span>
    </div>
    <div v-show="tab === 'dev'" class="fm-pane">
    <!-- 条件栏 -->
    <div class="fm-cond">
      <div class="fc-row">
        <label class="fc-item">
          <span class="fc-lb">关键字</span>
          <input v-model="q.kw" type="text" placeholder="设备名称 / 设备编码" />
        </label>
        <div class="fc-item">
          <span class="fc-lb">测站</span>
          <div class="st-picker" ref="stPicker">
            <input
              v-model="q.stationText"
              type="text"
              placeholder="输入站名 / 站码检索"
              class="st-input"
              @focus="stOpen = true"
              @input="onStInput"
            />
            <span v-if="q.stationText" class="st-clear" @click="clearStation">×</span>
            <div v-if="stOpen" class="st-drop">
              <div
                v-for="s in stMatches"
                :key="s.code"
                class="st-item"
                @mousedown.prevent="pickStation(s)"
              >
                <span class="nm">{{ s.nm }}</span>
                <span class="code">{{ s.code }}</span>
              </div>
              <div v-if="!stMatches.length" class="st-empty">无匹配站点</div>
            </div>
          </div>
        </div>
        <label class="fc-item">
          <span class="fc-lb">行政区</span>
          <select v-model="q.dist">
            <option value="">全部</option>
            <option v-for="d in DISTRICTS" :key="d" :value="d">{{ d }}</option>
          </select>
        </label>
        <div class="fc-ops">
          <button class="btn-line" type="button" @click="resetQ">重置</button>
          <ExportButton @export="exportList" />
        </div>
      </div>

      <div class="fc-row chips-row">
        <span class="fc-lb wide">设备类型</span>
        <div class="chips">
          <span class="chip" :class="{ on: !q.type }" @click="q.type = ''">全部</span>
          <span v-for="t in DEVICE_TYPES" :key="t.k" class="chip" :class="{ on: q.type === t.k }" @click="q.type = t.k">{{ t.n }}</span>
        </div>
      </div>

      <div class="fc-row chips-row">
        <span class="fc-lb wide">设备状态</span>
        <div class="chips">
          <span class="chip" :class="{ on: !q.status }" @click="q.status = ''">全部</span>
          <span v-for="s in DEVICE_STATUS" :key="s" class="chip" :class="{ on: q.status === s }" @click="q.status = s">{{ s }}</span>
        </div>
      </div>
    </div>

    <!-- 设备台账 -->
    <div class="card fm-table">
      <div class="bd" style="padding: 0">
        <table class="dt">
          <thead>
            <tr>
              <th style="width: 56px">序号</th>
              <th style="width: 160px">设备编码</th>
              <th style="width: 130px">设备名称</th>
              <th style="width: 110px">型号</th>
              <th style="width: 150px">所属测站</th>
              <th style="width: 110px">安装日期</th>
              <th style="width: 110px">上次更换</th>
              <th style="width: 110px">检定到期</th>
              <th style="width: 80px">状态</th>
              <th style="width: 70px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(d, i) in pageRows" :key="d.devCode" @click="openDetail(d)">
              <td class="muted">{{ (page - 1) * PAGE + i + 1 }}</td>
              <td>{{ d.devCode }}</td>
              <td><b>{{ d.typeName }}</b></td>
              <td>{{ d.model }}</td>
              <td>{{ d.stnm }}</td>
              <td class="num">{{ d.install || '—' }}</td>
              <td class="num">{{ d.replace || '—' }}</td>
              <td class="num" :class="{ warn: d.calib && d.calib < TODAY && d.status !== '报废' }">{{ d.calib || '—' }}</td>
              <td><span class="st" :class="stKey(d.status)">{{ d.status }}</span></td>
              <td><a class="lnk">详情</a></td>
            </tr>
            <tr v-if="!pageRows.length">
              <td colspan="10" class="empty">没有符合条件的设备</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="fm-page">
        <span class="pg-info">第 {{ page }} / {{ pages }} 页，共 {{ rows.length }} 台</span>
        <button class="pg" type="button" :disabled="page === 1" @click="page--">上一页</button>
        <button class="pg" type="button" :disabled="page === pages" @click="page++">下一页</button>
      </div>
    </div>

    <!-- 设备详情：居中弹窗（标题头同「监测总览」断面弹窗） -->
    <div v-if="det.open && det.d" class="dev-mask" @click.self="det.open = false">
      <div class="dev-pop" @click.stop>
        <div class="dev-hd">
          <div class="dev-title">{{ det.d.typeName }}</div>
          <button class="dev-x" type="button" @click="det.open = false">×</button>
        </div>

        <div class="dev-bd">
          <table class="dd-tb">
            <tr><th>设备编码</th><td>{{ det.d.devCode }}</td><th>设备型号</th><td>{{ det.d.model }}</td></tr>
            <tr><th>制造商</th><td>{{ det.d.maker }}</td><th>使用年限</th><td>{{ det.d.age }} 年</td></tr>
            <tr><th>所属测站</th><td>{{ det.d.stnm }}（{{ det.d.stcd }}）</td><th>行政区</th><td>{{ det.d.dist }}</td></tr>
            <tr><th>水利片区</th><td>{{ det.d.slp }}</td><th>管理单位</th><td>{{ det.d.unit }}</td></tr>
            <tr><th>安装日期</th><td>{{ det.d.install }}</td><th>上次更换</th><td>{{ det.d.replace || '—' }}</td></tr>
            <tr><th>检定/校准</th><td colspan="3">{{ det.d.calib || '—' }}</td></tr>
          </table>

          <div class="dd-sec">更换记录</div>
          <div v-if="hist.length" class="dd-hist">
            <div v-for="h in hist" :key="h.id" class="dh-item">
              <span class="dh-date">{{ h.date }}</span>
              <span class="dh-reason">{{ h.reason }}</span>
              <span class="dh-by">{{ h.by }}</span>
            </div>
          </div>
          <div v-else class="dd-empty">暂无更换记录</div>
        </div>

        <div v-if="det.d.status === '待更换' || det.d.status === '维护中'" class="dev-ft">
          <button class="btn-exp" type="button" @click="createOrder(det.d)">生成更换工单</button>
        </div>
      </div>
    </div>
    </div>

    <!-- 设施台账 -->
    <div v-show="tab === 'fac'" class="fm-pane">
      <div class="fm-cond">
        <div class="fc-row">
          <label class="fc-item">
            <span class="fc-lb">关键字</span>
            <input v-model="fq.kw" type="text" placeholder="设施名称 / 设施编码" />
          </label>
          <label class="fc-item">
            <span class="fc-lb">行政区</span>
            <select v-model="fq.dist">
              <option value="">全部</option>
              <option v-for="d in DISTRICTS" :key="d" :value="d">{{ d }}</option>
            </select>
          </label>
          <label class="fc-item">
            <span class="fc-lb">所属测站</span>
            <input v-model="fq.station" type="text" placeholder="站名 / 站码" />
          </label>
          <div class="fc-ops">
            <button class="btn-line" type="button" @click="resetFq">重置</button>
            <ExportButton @export="exportFac" />
          </div>
        </div>
        <div class="fc-row chips-row">
            <span class="fc-lb wide">设施分类</span>
            <div class="chips">
              <span class="chip" :class="{ on: !fq.type }" @click="fq.type = ''">全部</span>
              <span v-for="t in FACILITY_TYPES" :key="t.k" class="chip" :class="{ on: fq.type === t.k }" @click="fq.type = t.k">{{ t.n }}</span>
            </div>
        </div>
      </div>

      <div class="card fm-table">
        <div class="bd" style="padding: 0">
          <table class="dt fac-tb">
            <thead>
              <tr>
                <th style="width: 56px">序号</th>
                <th style="width: 110px">测站/断面</th>
                <th style="width: 130px">设施名称</th>
                <th style="width: 180px">管理单位</th>
                <th style="width: 130px">维护周期(月)</th>
                <th style="width: 150px">规格</th>
                <th style="width: 150px">分类</th>
                <th style="width: 70px">数量</th>
                <th style="width: 76px">状态</th>
                <th style="width: 90px">图片</th>
                <th style="width: 90px">二维码</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(f, i) in facPageRows" :key="f.facCode">
                <td class="muted">{{ (facPage - 1) * PAGE + i + 1 }}</td>
                <td>{{ f.stnm }}</td>
                <td><b>{{ f.name }}</b></td>
                <td>{{ f.unit }}</td>
                <td>{{ f.cycle }}</td>
                <td>{{ f.spec }}</td>
                <td>{{ f.cat }}</td>
                <td class="num">{{ f.qty }}</td>
                <td><span class="st" :class="f.status === '正常' ? 'ok' : 'off'">{{ f.status }}</span></td>
                <td><span class="img-ph">图片</span></td>
                <td>
                  <svg class="qr-svg" viewBox="0 0 11 11" width="34" height="34" aria-label="二维码">
                    <rect v-for="(p, pi) in qrRects(f.qr)" :key="pi" :x="p[0]" :y="p[1]" width="1" height="1" fill="#17324a" />
                  </svg>
                </td>
              </tr>
              <tr v-if="!facPageRows.length">
                <td colspan="11" class="empty">没有符合条件的设施</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="fm-page">
          <span class="pg-info">第 {{ facPage }} / {{ facPages }} 页，共 {{ facRows.length }} 处</span>
          <button class="pg" type="button" :disabled="facPage === 1" @click="facPage--">上一页</button>
          <button class="pg" type="button" :disabled="facPage === facPages" @click="facPage++">下一页</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { DEVICES, DEVICE_TYPES, DEVICE_STATUS, replaceHistory } from '@/data/devices'
import { FACILITIES, FACILITY_TYPES } from '@/data/facilities'
import { DISTRICTS, STATIONS } from '@/data/stationNetwork'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'

const PAGE = 15
const TODAY = '2026-11-19'

/* 设施 / 设备分两大类 */
const tab = ref('fac')
const fq = reactive({ kw: '', dist: '', station: '', type: '' })
function resetFq() {
  Object.assign(fq, { kw: '', dist: '', station: '', type: '' })
  facPage.value = 1
}
const facRows = computed(() => FACILITIES.filter((f) => {
  if (fq.kw) {
    const k = fq.kw.trim()
    if (!(f.name.includes(k) || f.facCode.includes(k) || String(f.spec).includes(k) || f.stnm.includes(k))) return false
  }
  if (fq.dist && f.dist !== fq.dist) return false
  if (fq.station) {
    const k = fq.station.trim()
    if (!(f.stnm.includes(k) || f.stcd.includes(k))) return false
  }
  if (fq.type && f.cat !== fq.type) return false
  return true
}))
const facPage = ref(1)
const facPages = computed(() => Math.max(1, Math.ceil(facRows.value.length / PAGE)))
const facPageRows = computed(() => facRows.value.slice((facPage.value - 1) * PAGE, facPage.value * PAGE))
watch(fq, () => { facPage.value = 1 })

/** 二维码占位点阵（按设施编码确定性生成） */
function qrRects(code) {
  let s = 2166136261
  const str = String(code || '')
  for (let i = 0; i < str.length; i++) { s ^= str.charCodeAt(i); s = Math.imul(s, 16777619) }
  const next = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
  const out = []
  for (let y = 0; y < 11; y++) {
    for (let x = 0; x < 11; x++) {
      const corner = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7)
      let on
      if (corner) {
        const lx = x < 3 ? x : x - 8
        const ly = y < 3 ? y : y - 8
        on = lx === 0 || lx === 2 || ly === 0 || ly === 2 || (lx === 1 && ly === 1)
      } else {
        on = next() > 0.52
      }
      if (on) out.push([x, y])
    }
  }
  return out
}

function exportFac() {
  const head = ['序号', '测站/断面', '设施名称', '管理单位', '维护周期(月)', '规格', '分类', '数量', '状态']
  const lines = facRows.value.map((f, i) => [i + 1, f.stnm, f.name, f.unit, f.cycle, f.spec, f.cat, f.qty, f.status])
  downloadCsv('设施台账.csv', head, lines)
}

const q = reactive({ kw: '', stationText: '', station: '', dist: '', type: '', status: '' })
function resetQ() {
  Object.assign(q, { kw: '', stationText: '', station: '', dist: '', type: '', status: '' })
  page.value = 1
}

/* 测站下拉：输入即检索，最多列 50 项，点击候选项精确到站码 */
const stOpen = ref(false)
const stPicker = ref(null)
const stMatches = computed(() => {
  const k = (q.stationText || '').trim()
  const list = k ? STATIONS.filter((s) => s.nm.includes(k) || s.code.includes(k)) : STATIONS
  return list.slice(0, 50)
})
function onStInput() {
  q.station = ''
  stOpen.value = true
}
function pickStation(s) {
  q.stationText = s.nm
  q.station = s.code
  stOpen.value = false
}
function clearStation() {
  q.stationText = ''
  q.station = ''
  stOpen.value = false
}
function onDocDown(e) {
  if (stPicker.value && !stPicker.value.contains(e.target)) stOpen.value = false
}
onMounted(() => document.addEventListener('mousedown', onDocDown))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocDown))

const rows = computed(() => DEVICES.filter((d) => {
  if (q.kw) {
    const k = q.kw.trim()
    if (!(d.typeName.includes(k) || d.devCode.includes(k))) return false
  }
  if (q.stationText) {
    if (q.station) {
      if (d.stcd !== q.station) return false
    } else {
      const k = q.stationText.trim()
      if (!(d.stnm.includes(k) || d.stcd.includes(k))) return false
    }
  }
  if (q.dist && d.dist !== q.dist) return false
  if (q.type && d.type !== q.type) return false
  if (q.status && d.status !== q.status) return false
  return true
}))

const page = ref(1)
const pages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE)))
const pageRows = computed(() => rows.value.slice((page.value - 1) * PAGE, page.value * PAGE))
watch(rows, () => { if (page.value > pages.value) page.value = 1 })

const stKey = (s) => ({ 正常: 'ok', 待更换: 'warn', 维护中: 'doing', 报废: 'off' }[s] || '')

/* 详情 */
const det = reactive({ open: false, d: null })
const hist = ref([])
function openDetail(d) {
  det.d = d
  hist.value = replaceHistory(d.devCode)
  det.open = true
}

async function createOrder(d) {
  try {
    await ElMessageBox.confirm(`确认为「${d.stnm}」的「${d.typeName}」生成设备更换工单？`, '生成工单', { type: 'info', confirmButtonText: '生成', cancelButtonText: '取消' })
  } catch (e) { return }
  ElMessage.success(`已生成设备更换工单 GD2026${String(9000 + hashNum(d.devCode)).slice(-4)}，可在工单系统查看`)
  d.status = '维护中'
}

function hashNum(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

function exportList() {
  const head = ['序号', '设备编码', '设备名称', '型号', '制造商', '所属测站', '行政区', '水利片区', '安装日期', '上次更换', '检定到期', '状态']
  const lines = rows.value.map((d, i) => [
    i + 1, d.devCode, d.typeName, d.model, d.maker, d.stnm, d.dist, d.slp, d.install || '', d.replace || '', d.calib || '', d.status
  ])
  downloadCsv('设施设备台账.csv', head, lines)
}
</script>

<style scoped>
.fm { height: 100%; padding: 10px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.fm-tabs { flex: none; display: flex; gap: 4px; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; padding: 0 10px; }
.fm-tabs span { padding: 9px 14px; font-size: 14px; color: #5b6b7b; cursor: pointer; border-bottom: 2px solid transparent; }
.fm-tabs span:hover { color: #017de4; }
.fm-tabs span.on { color: #017de4; font-weight: 700; border-bottom-color: #017de4; }
.fm-pane { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }

.fm-cond { flex: none; background: #fff; border: 1px solid var(--bnd); border-radius: 4px; padding: 9px 12px 7px; }
.fc-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.fc-row + .fc-row { margin-top: 7px; padding-top: 7px; border-top: 1px dashed #eef2f6; }
.fc-item { display: flex; align-items: center; gap: 6px; }
.fc-lb { font-size: 12.5px; color: #7a8fa5; }
.fc-lb.wide { width: 62px; flex: none; font-weight: 700; color: #35506a; }
.fc-item input, .fc-item select { height: 28px; border: 1px solid #d6dfe9; border-radius: 3px; padding: 0 8px; font-size: 12.5px; outline: none; background: #fff; color: #303133; }
.fc-item input { width: 200px; }
.fc-item select { width: 130px; }
.fc-item input:focus, .fc-item select:focus { border-color: #017de4; }
/* 测站可检索下拉 */
.st-picker { position: relative; width: 220px; }
.fc-item .st-picker .st-input { width: 100%; padding-right: 22px; }
.st-clear {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  color: #b6c2ce;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}
.st-clear:hover { color: #017de4; }
.st-drop {
  position: absolute;
  top: 31px;
  left: 0;
  width: 260px;
  max-height: 240px;
  overflow: auto;
  background: #fff;
  border: 1px solid #d6dfe9;
  border-radius: 4px;
  box-shadow: 0 8px 22px rgba(20, 50, 80, .14);
  z-index: 30;
  padding: 4px 0;
}
.st-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 12px;
  font-size: 12.5px;
  color: #303133;
  cursor: pointer;
}
.st-item:hover { background: #eef6fe; color: #017de4; }
.st-item .code { color: #93a4b5; font-size: 11.5px; }
.st-item:hover .code { color: #017de4; }
.st-empty { padding: 10px; text-align: center; font-size: 12px; color: #93a4b5; }
.fc-ops { margin-left: auto; display: flex; gap: 8px; align-items: center; }
.btn-line { height: 29px; padding: 0 13px; border: 1px solid #d6dfe9; border-radius: 3px; background: #fff; color: #4a5a6a; font-size: 12.5px; cursor: pointer; }
.btn-line:hover { border-color: #017de4; color: #017de4; }

.chips-row { align-items: flex-start; flex-wrap: nowrap; }
.chips { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 5px; }
.chip { font-size: 12.5px; line-height: 24px; padding: 0 12px; border: 1px solid #dbe4ee; border-radius: 3px; color: #4a5a6a; cursor: pointer; background: #fff; white-space: nowrap; }
.chip:hover { border-color: #7bb8ee; color: #017de4; }
.chip.on { background: #017de4; border-color: #017de4; color: #fff; }

.fm-table { flex: 1; min-height: 0; }
.fm-table .bd { overflow: auto; }
.fm-table tbody tr { cursor: pointer; }
.num.warn { color: #b8860b; font-weight: 700; }
.lnk { color: #017de4; cursor: pointer; font-size: 13px; }
.lnk:hover { text-decoration: underline; }
.empty { color: #93a4b5; padding: 26px 0 !important; }

.fm-page { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 5px; padding: 7px 12px; border-top: 1px solid #ebeef5; }
.fac-tb th { background: #dbeafb; color: #35506a; white-space: nowrap; padding: 10px 6px; }
.fac-tb td { padding: 8px 6px; font-size: 13px; }
.fac-tb .num { white-space: nowrap; }
.img-ph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 30px;
  border: 1px dashed #c9d8e6;
  border-radius: 3px;
  font-size: 11px;
  color: #9fb0c1;
  background: #fafcfe;
}
.qr-svg { display: block; margin: 0 auto; background: #fff; }
.pg-info { font-size: 13px; color: #909399; margin-right: 8px; }
.pg { min-width: 28px; height: 26px; border: 1px solid #d6dfe9; background: #fff; border-radius: 3px; font-size: 12.5px; color: #5b6b7b; cursor: pointer; padding: 0 8px; }
.pg:hover:not(:disabled) { border-color: #017de4; color: #017de4; }
.pg:disabled { opacity: .45; cursor: default; }

.st { font-size: 11px; padding: 1px 7px; border-radius: 2px; white-space: nowrap; }
.st.ok { color: #26a869; background: #eef8f2; }
.st.warn { color: #b8860b; background: #fdf8e8; }
.st.doing { color: #017de4; background: #eef6fe; }
.st.off { color: #8a94a3; background: #f4f5f7; }

/* 设备详情居中弹窗（标题头同「监测总览」断面弹窗） */
.dev-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .36);
}
.dev-pop {
  width: 700px;
  max-width: 96%;
  max-height: 86vh;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 24px 60px rgba(10, 35, 60, .4);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.dev-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 22px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
  color: #fff;
  flex: none;
}
.dev-title { font-size: 17px; font-weight: 700; }
.dev-x {
  width: 28px;
  height: 28px;
  padding: 0;
  flex: none;
  border: 1px solid rgba(255, 255, 255, .5);
  border-radius: 50%;
  background: rgba(255, 255, 255, .12);
  color: #fff;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.dev-x:hover { background: rgba(255, 255, 255, .28); }
.dev-bd { flex: 1; min-height: 0; overflow: auto; padding: 16px 22px 4px; }
.dev-ft {
  flex: none;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 22px 16px;
  border-top: 1px solid #eef2f6;
}

.dd-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.dd-tb th, .dd-tb td { border: 1px solid #edf1f6; padding: 6px 9px; text-align: left; }
.dd-tb th { background: #fafcfe; color: #7a8fa5; font-weight: 400; width: 88px; white-space: nowrap; }
.dd-sec { font-size: 12.5px; font-weight: 700; color: #245c85; margin: 16px 0 9px; padding-left: 7px; border-left: 3px solid #017de4; }
.dd-hist { display: flex; flex-direction: column; }
.dh-item { display: flex; align-items: center; gap: 10px; padding: 7px 0; border-bottom: 1px dashed #eef2f6; font-size: 12.5px; }
.dh-date { width: 82px; flex: none; color: #017de4; font-weight: 600; }
.dh-reason { flex: 1; color: #35506a; }
.dh-by { color: #93a4b5; }
.dd-empty { color: #93a4b5; font-size: 12.5px; padding: 10px 0; }
</style>
