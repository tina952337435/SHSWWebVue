<template>
  <div class="sw-page">
    <div class="sw-cond">
      <label>台风场次</label>
      <select v-model="tid">
        <option value="all">全部场次</option>
        <option v-for="t in TYPHOONS" :key="t.id" :value="t.id">{{ t.id }} {{ t.n }}</option>
      </select>
      <span class="sw-cond-right">专报期数：{{ rows.length }} 期</span>
    </div>

    <div class="sw-cards">
      <div v-for="c in cards" :key="c.l" class="io-stat">
        <div class="st-l">{{ c.l }}</div>
        <div class="st-v">{{ c.v }}<span class="st-u">{{ c.u }}</span></div>
        <div class="st-d">{{ c.d }}</div>
      </div>
    </div>

    <div class="card sw-table">
      <div class="hd">台风专报<span class="tag">按影响时段排序</span></div>
      <div class="sw-toolbar">
        <div class="ops"><ExportButton @export="exportCsv" /></div>
      </div>
      <div class="bd">
        <table class="dt">
          <thead>
            <tr>
              <th>序号</th><th>期号</th><th>台风编号</th><th>名称</th><th>影响时段</th>
              <th>过程雨量(mm)</th><th>最高水位(m)</th><th>潮位增水(m)</th><th>编制时间</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="r.id">
              <td>{{ i + 1 }}</td>
              <td>{{ r.id }}</td>
              <td>{{ r.tid }}</td>
              <td>{{ r.name }}</td>
              <td>{{ r.period }}</td>
              <td class="num">{{ r.rain.toFixed(1) }}</td>
              <td class="num">{{ r.maxLevel.toFixed(2) }}</td>
              <td class="num">{{ r.surge.toFixed(2) }}</td>
              <td>{{ r.time }}</td>
              <td><span class="lnk" @click="openDetail(r)">查看</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <el-dialog v-model="showDetail" title="台风专报" width="620px">
      <div v-if="detail" class="tr-paper">
        <h3>{{ detail.title }}</h3>
        <div class="tr-meta">{{ detail.id }} · {{ detail.time }}</div>
        <div class="tr-grid">
          <div><span>台风编号</span>{{ detail.tid }}</div>
          <div><span>台风名称</span>{{ detail.name }}</div>
          <div><span>影响时段</span>{{ detail.period }}</div>
          <div><span>过程雨量</span>{{ detail.rain.toFixed(1) }} mm</div>
          <div><span>最大日雨量</span>{{ detail.maxDay.toFixed(1) }} mm</div>
          <div><span>最高水位</span>{{ detail.maxLevel.toFixed(2) }} m</div>
          <div><span>潮位增水</span>{{ detail.surge.toFixed(2) }} m</div>
          <div><span>超警站数</span>{{ detail.over }} 站</div>
        </div>
        <div class="tr-body">
          <p>{{ detail.content }}</p>
        </div>
        <div class="tr-foot">上海市水文总站<br />{{ detail.time.slice(0, 10) }}</div>
      </div>
      <template #footer>
        <button class="btn-plain" type="button" @click="showDetail = false">关闭</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import { TYPHOONS } from '@/data/swyb'

const tid = ref('all')

const reports = TYPHOONS.map((t, i) => ({
  id: `沪台风专报〔${t.period.slice(0, 4)}〕第${String(i + 1).padStart(2, '0')}期`,
  title: `台风“${t.n}”影响期间水情特征专报`,
  tid: t.id,
  name: t.n,
  period: t.period,
  rain: t.rain,
  maxDay: t.maxDay,
  maxLevel: t.maxLevel,
  surge: t.surge,
  over: t.over,
  time: `${t.period.slice(0, 10)} 09:00`,
  content: `受台风“${t.n}”影响，${t.period.replace(/ ~ /g, '至')}，全市过程雨量 ${t.rain.toFixed(1)} 毫米，最大日雨量 ${t.maxDay.toFixed(1)} 毫米。长江口代表站潮位增水 ${t.surge.toFixed(2)} 米，最高水位 ${t.maxLevel.toFixed(2)} 米，全市共有 ${t.over} 个监测站出现超警戒。`
}))

const rows = computed(() => (tid.value === 'all' ? reports : reports.filter((r) => r.tid === tid.value)))

const cards = computed(() => {
  const maxRain = Math.max(...rows.value.map((r) => r.rain), 0)
  const maxSurge = Math.max(...rows.value.map((r) => r.surge), 0)
  return [
    { l: '专报期数', v: rows.value.length, u: '期', d: '当前筛选范围' },
    { l: '影响场次', v: new Set(rows.value.map((r) => r.tid)).size, u: '场', d: '台风过程' },
    { l: '最大过程雨量', v: maxRain.toFixed(1), u: 'mm', d: '所选场次最大' },
    { l: '最大潮位增水', v: maxSurge.toFixed(2), u: 'm', d: '长江口代表站' }
  ]
})

const showDetail = ref(false)
const detail = ref(null)
function openDetail(r) {
  detail.value = r
  showDetail.value = true
}

function exportCsv() {
  downloadCsv(
    '台风专报.csv',
    ['序号', '期号', '台风编号', '名称', '影响时段', '过程雨量(mm)', '最高水位(m)', '潮位增水(m)', '编制时间'],
    rows.value.map((r, i) => [
      i + 1, r.id, r.tid, r.name, r.period, r.rain.toFixed(1), r.maxLevel.toFixed(2),
      r.surge.toFixed(2), r.time
    ])
  )
}
</script>

<style scoped>
.lnk { color: var(--nav); cursor: pointer; }
.lnk:hover { text-decoration: underline; }

.tr-paper { padding: 4px 8px 0; }
.tr-paper h3 { text-align: center; font-size: 20px; font-weight: 700; margin-bottom: 8px; color: #1f2d3d; }
.tr-meta { text-align: center; font-size: 13px; color: var(--txt3); padding-bottom: 10px; border-bottom: 1px solid #ebeef5; }
.tr-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px 18px; padding: 14px 4px; font-size: 14px; }
.tr-grid > div { display: flex; gap: 10px; }
.tr-grid > div > span { width: 72px; flex: none; color: var(--txt3); }
.tr-body { font-size: 14px; line-height: 2; color: var(--txt); text-indent: 2em; padding: 4px; }
.tr-foot { margin-top: 14px; text-align: right; font-size: 14px; line-height: 1.9; color: var(--txt2); }
</style>
