<template>
  <div class="sl">
    <!-- 船舶卡片网格 -->
    <div class="ship-grid">
      <div
        v-for="s in rows"
        :key="s.id"
        class="ship-card"
        @click="openDetail(s)"
      >
        <div class="sc-img-wrap">
          <img :src="SHIP_PHOTO" class="sc-img" alt="船舶照片" @click.stop="openPhoto(s)" />
        </div>
        <div class="sc-body">
          <div class="sc-nm">{{ s.id }}</div>
          <div class="sc-sub">船舶类型：{{ s.shipType || '—' }}</div>
          <div class="sc-sub">船籍港：{{ s.port || '—' }}</div>
          <div class="sc-tags">
            <span v-if="alertOf(s.id).urgent" class="lv urg">证件紧急 {{ alertOf(s.id).urgent }}</span>
            <span v-if="alertOf(s.id).near" class="lv near">证件临期 {{ alertOf(s.id).near }}</span>
            <span v-if="!alertOf(s.id).total" class="lv ok">证件正常</span>
          </div>
        </div>
        <div class="sc-foot">
          <span class="more">详情 ›</span>
        </div>
      </div>
      <div v-if="!rows.length" class="empty">暂无船舶</div>
    </div>

    <!-- 船舶详情弹窗 -->
    <div v-if="detail.open && detail.s" class="dl-mask" @click.self="detail.open = false">
      <div class="dl-pop" @click.stop>
        <div class="dl-hd">
          <div class="dl-title">{{ detail.s.id }}</div>
          <button class="dl-x" type="button" @click="detail.open = false">×</button>
        </div>

        <div class="dl-tabs">
          <span
            v-for="t in DETAIL_TABS"
            :key="t.k"
            :class="{ on: detTab === t.k }"
            @click="detTab = t.k"
          >{{ t.n }}</span>
        </div>

        <div class="dl-bd">
          <!-- 基本信息 -->
          <template v-if="detTab === 'base'">
            <div class="sec-hd">基本信息</div>
            <table class="info-grid">
              <tr v-for="(row, ri) in INFO_ROWS" :key="ri">
                <template v-for="cell in row" :key="cell.k">
                  <th>{{ cell.n }}</th>
                  <td>{{ showCell(detail.s[cell.k], cell.u) }}</td>
                </template>
              </tr>
            </table>

            <div class="sec-hd">证件信息</div>
            <table class="cert-tb">
              <thead>
                <tr>
                  <th>证件类型</th>
                  <th>证件编号</th>
                  <th>有效期至</th>
                  <th>剩余天数</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in certsOf(detail.s.id)" :key="c.type">
                  <td>{{ c.type }}</td>
                  <td>{{ c.no }}</td>
                  <td>{{ c.expire }}</td>
                  <td :class="{ urg: c.days <= 7, near: c.days > 7 && c.days <= 30 }">{{ c.days }} 天</td>
                  <td><span class="lv" :class="certLevel(c.days).k">{{ certLevel(c.days).n }}</span></td>
                </tr>
              </tbody>
            </table>
          </template>

          <!-- 船舶设备 -->
          <template v-else-if="detTab === 'dev'">
            <table class="data-tb">
              <thead>
                <tr>
                  <th style="width: 60px">序号</th>
                  <th>设备名称</th>
                  <th>型号</th>
                  <th style="width: 120px">安装日期</th>
                  <th style="width: 100px">状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(d, i) in detailDevices" :key="d.name">
                  <td class="muted">{{ i + 1 }}</td>
                  <td>{{ d.name }}</td>
                  <td>{{ d.model }}</td>
                  <td class="num">{{ d.install }}</td>
                  <td><span class="lv" :class="devKey(d.status)">{{ d.status }}</span></td>
                </tr>
                <tr v-if="!detailDevices.length">
                  <td colspan="5" class="empty">暂无设备信息</td>
                </tr>
              </tbody>
            </table>
          </template>

          <!-- 维护计划 -->
          <template v-else-if="detTab === 'mnt'">
            <table class="data-tb">
              <thead>
                <tr>
                  <th style="width: 60px">序号</th>
                  <th>维护项目</th>
                  <th style="width: 90px">周期</th>
                  <th style="width: 120px">上次维护</th>
                  <th style="width: 120px">下次维护</th>
                  <th style="width: 110px">状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(m, i) in detailMaint" :key="m.name">
                  <td class="muted">{{ i + 1 }}</td>
                  <td>{{ m.name }}</td>
                  <td>{{ m.cycle }}</td>
                  <td class="num">{{ m.last }}</td>
                  <td class="num" :class="{ overdue: m.daysLeft < 0, soon: m.daysLeft >= 0 && m.daysLeft <= 30 }">{{ m.next }}</td>
                  <td><span class="lv" :class="mntKey(m.status)">{{ m.status }}</span></td>
                </tr>
              </tbody>
            </table>
          </template>

          <!-- 档案管理 -->
          <template v-else>
            <table class="data-tb">
              <thead>
                <tr>
                  <th style="width: 60px">序号</th>
                  <th>档案名称</th>
                  <th style="width: 90px">类型</th>
                  <th style="width: 120px">归档日期</th>
                  <th style="width: 100px">文件大小</th>
                  <th style="width: 80px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(a, i) in detailArch" :key="a.name">
                  <td class="muted">{{ i + 1 }}</td>
                  <td class="nm">{{ a.name }}</td>
                  <td>{{ a.type }}</td>
                  <td class="num">{{ a.date }}</td>
                  <td class="num">{{ sizeText(a.size) }}</td>
                  <td><a class="lnk" @click="downloadArch(a)">下载</a></td>
                </tr>
              </tbody>
            </table>
          </template>
        </div>
      </div>
    </div>

    <!-- 照片放大弹窗 -->
    <div v-if="photo.open && photo.ship" class="ph-mask" @click.self="photo.open = false">
      <div class="ph-pop" @click.stop>
        <div class="ph-hd">
          <div class="ph-title">{{ photo.ship.id }}</div>
          <button class="ph-x" type="button" @click="photo.open = false">×</button>
        </div>
        <div class="ph-bd">
          <div class="ph-main">
            <img :src="SHIP_PHOTO" alt="船舶照片" />
          </div>
          <div class="ph-note">{{ photo.ship.id }}（{{ photo.ship.no }}）· 船舶实景照片</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { SHIPS, certsOf, certLevel, shipDevices, shipMaintenance, shipArchives } from '@/data/ships'

const SHIP_PHOTO = `${import.meta.env.BASE_URL}images/船只.png`

const alertMap = computed(() => {
  const m = {}
  for (const s of SHIPS) {
    let urgent = 0
    let near = 0
    for (const c of certsOf(s.id)) {
      if (c.days <= 7) urgent++
      else if (c.days <= 30) near++
    }
    m[s.id] = { urgent, near, total: urgent + near }
  }
  return m
})
const alertOf = (id) => alertMap.value[id] || { urgent: 0, near: 0, total: 0 }

const rows = computed(() => SHIPS)

/* 基本信息字段（与客户提供的船舶参数表一致） */
const INFO_ROWS = [
  [{ k: 'id', n: '船　名' }, { k: 'no', n: '船检登记号' }],
  [{ k: 'shipType', n: '船舶类型' }, { k: 'port', n: '船籍港' }],
  [{ k: 'totalLen', n: '总　长', u: 'm' }, { k: 'len', n: '船　长', u: 'm' }],
  [{ k: 'width', n: '船　宽', u: 'm' }, { k: 'depth', n: '型　深', u: 'm' }],
  [{ k: 'maxWidth', n: '最大船宽', u: 'm' }, { k: 'maxHeight', n: '最大船高', u: 'm' }],
  [{ k: 'waterlineLen', n: '满载水线长', u: 'm' }, { k: 'lightDraft', n: '空载吃水', u: 'm' }],
  [{ k: 'lightDisplace', n: '空载排水量', u: 't' }, { k: 'lightWeight', n: '空船重量', u: 't' }],
  [{ k: 'fullDisplace', n: '满载排水量', u: 't' }, { k: 'fullDraft', n: '满载吃水', u: 'm' }],
  [{ k: 'navArea', n: '航　区' }, { k: 'rapidSection', n: '急流航段' }],
  [{ k: 'grossTonnage', n: '总吨位', u: 't' }, { k: 'netTonnage', n: '净吨位', u: 't' }],
  [{ k: 'designer', n: '设计单位' }, { k: 'drawingApproval', n: '图纸审批号' }],
  [{ k: 'reviewer', n: '审图单位' }, { k: 'drawingNo', n: '图　号' }],
  [{ k: 'passengerQuota', n: '乘客定额' }, { k: 'callSign', n: '船舶呼号' }],
  [{ k: 'keelDate', n: '安放龙骨日期' }, { k: 'designSpeed', n: '设计航速', u: 'kn' }]
]

function showCell(v, u) {
  if (v == null || v === '') return '—'
  return u ? `${v} ${u}` : v
}

const DETAIL_TABS = [
  { k: 'base', n: '基本信息' },
  { k: 'dev', n: '船舶设备' },
  { k: 'mnt', n: '维护计划' },
  { k: 'arch', n: '档案管理' }
]
const detTab = ref('base')

const detail = reactive({ open: false, s: null })
function openDetail(s) {
  detail.s = s
  detTab.value = 'base'
  detail.open = true
}

const detailDevices = computed(() => (detail.s ? shipDevices(detail.s.id) : []))
const detailMaint = computed(() => (detail.s ? shipMaintenance(detail.s.id) : []))
const detailArch = computed(() => (detail.s ? shipArchives(detail.s.id) : []))

const devKey = (s) => ({ 正常: 'ok', 待检修: 'near', 已更换: 'off' }[s] || '')
const mntKey = (s) => ({ 正常: 'ok', 即将到期: 'near', 已到期: 'urg' }[s] || '')

function sizeText(n) {
  if (n == null) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

function downloadArch(a) {
  ElMessage.info(`演示环境未接入档案原文：${a.name}`)
}

const photo = reactive({ open: false, ship: null })
function openPhoto(s) {
  photo.ship = s
  photo.open = true
}
</script>

<style scoped>
.sl {
  height: 100%;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
  box-sizing: border-box;
}

/* 卡片网格 */
.ship-grid {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  align-content: start;
}
@media (max-width: 1200px) {
  .ship-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.ship-card {
  background: #fff;
  border: 1px solid #e2e9f2;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  transition: border-color .15s, box-shadow .15s, transform .15s;
}
.ship-card:hover {
  border-color: #6fb3ec;
  box-shadow: 0 6px 18px rgba(20, 80, 140, .12);
  transform: translateY(-2px);
}
.sc-img-wrap {
  position: relative;
  aspect-ratio: 16 / 10;
  background: #eef3f8;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.sc-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  cursor: zoom-in;
}

.sc-body { padding: 12px 14px 8px; display: flex; flex-direction: column; gap: 5px; }
.sc-nm { font-size: 16px; font-weight: 700; color: #17324a; }
.sc-sub { font-size: 12.5px; color: #8296a8; }
.sc-meta { display: flex; gap: 8px; flex-wrap: wrap; font-size: 12px; color: #5b6b7b; }
.sc-meta span { background: #f3f7fb; padding: 1px 7px; border-radius: 2px; }
.sc-tags { display: flex; gap: 5px; flex-wrap: wrap; min-height: 20px; }

.sc-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 8px 14px;
  border-top: 1px solid #f0f4f8;
  font-size: 12px;
  color: #8a9aab;
  background: #fbfdff;
}
.sc-foot .more { font-weight: 600; color: #5b8fc0; }
.ship-card:hover .more { color: #017de4; }
.empty { grid-column: 1 / -1; text-align: center; color: #93a4b5; padding: 40px 0; font-size: 13px; }

/* 详情弹窗 */
.dl-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .36);
}
.dl-pop {
  width: 960px;
  height: 760px;
  max-width: 96vw;
  max-height: 94vh;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 24px 60px rgba(10, 35, 60, .4);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.dl-hd {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
  color: #fff;
}
.dl-title { font-size: 17px; font-weight: 700; }
.dl-x {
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
.dl-x:hover { background: rgba(255, 255, 255, .28); }
.dl-tabs {
  flex: none;
  display: flex;
  gap: 6px;
  padding: 0 20px;
  background: #fff;
  border-bottom: 1px solid #eef2f6;
}
.dl-tabs span {
  padding: 11px 14px 9px;
  font-size: 14px;
  color: #5b6b7b;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: color .15s, border-color .15s;
}
.dl-tabs span:hover { color: #017de4; }
.dl-tabs span.on { color: #017de4; border-bottom-color: #017de4; font-weight: 700; }

.dl-bd { flex: 1; min-height: 0; overflow: auto; padding: 16px 20px 20px; }

.data-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.data-tb th, .data-tb td { border: 1px solid #e6edf5; padding: 7px 9px; text-align: center; }
.data-tb th { background: #f2f7fc; color: #245c85; font-weight: 700; }
.data-tb td.nm { text-align: left; padding-left: 14px; }
.data-tb td.num { font-variant-numeric: tabular-nums; }
.data-tb td.overdue { color: #f56c6c; font-weight: 700; }
.data-tb td.soon { color: #b8860b; font-weight: 700; }
.data-tb .lnk { color: #017de4; cursor: pointer; }
.data-tb .lnk:hover { text-decoration: underline; }
.data-tb .muted { color: #93a4b5; }

.sec-hd {
  font-size: 13px;
  font-weight: 700;
  color: #245c85;
  padding-left: 8px;
  border-left: 3px solid #017de4;
  margin: 4px 0 10px;
}
.sec-hd + .sec-hd { margin-top: 16px; }
.info-grid {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 12.5px;
  margin-bottom: 16px;
}
.info-grid th,
.info-grid td {
  width: 25%;
  border: 1px solid #e6edf3;
  padding: 6px 10px;
  text-align: left;
  word-break: break-all;
}
.info-grid th { background: #eef4fb; color: #35506a; font-weight: 400; }
.info-grid td { color: #17324a; }

.cert-tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.cert-tb th, .cert-tb td { border: 1px solid #e6edf5; padding: 6px 8px; text-align: center; }
.cert-tb th { background: #f2f7fc; color: #245c85; }
.cert-tb td.urg { color: #f56c6c; font-weight: 700; }
.cert-tb td.near { color: #b8860b; font-weight: 700; }

.st { font-size: 11px; padding: 1px 6px; border-radius: 2px; }
.st.sail { color: #017de4; background: #eef6fe; }
.st.moor { color: #26a869; background: #eef8f2; }
.st.fix { color: #8a94a3; background: #f4f5f7; }
.lv { font-size: 11px; padding: 1px 6px; border-radius: 2px; white-space: nowrap; }
.lv.urg, .lv.urgent { color: #f56c6c; background: #fef0f0; font-weight: 700; }
.lv.near { color: #b8860b; background: #fdf8e8; }
.lv.ok { color: #26a869; background: #eef8f2; }
.lv.off { color: #8a94a3; background: #f4f5f7; }

/* 照片弹窗 */
.ph-mask {
  position: fixed;
  inset: 0;
  z-index: 3100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(13, 35, 58, .36);
}
.ph-pop {
  width: 860px;
  max-width: 96%;
  max-height: 92vh;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 24px 60px rgba(10, 35, 60, .4);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.ph-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  background: linear-gradient(135deg, #1c86e8, #005db8);
  color: #fff;
}
.ph-title { font-size: 17px; font-weight: 700; }
.ph-x {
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
.ph-x:hover { background: rgba(255, 255, 255, .28); }
.ph-bd { padding: 16px 20px 18px; overflow: auto; }
.ph-main {
  width: 100%;
  border-radius: 6px;
  overflow: hidden;
  background: #eef2f6;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ph-main img {
  display: block;
  width: 100%;
  height: auto;
  max-height: 66vh;
  object-fit: contain;
}
.ph-note { margin-top: 10px; font-size: 12px; color: #8a9aab; text-align: center; }
</style>
