<template>
  <div class="sw-page">
    <div class="sw-cond">
      <label>通报类型</label>
      <div class="sw-chips">
        <span class="sw-chip" :class="{ on: fType === 'all' }" @click="fType = 'all'">全部</span>
        <span
          v-for="t in BULLETIN_TYPES"
          :key="t.k"
          class="sw-chip"
          :class="{ on: fType === t.k }"
          @click="fType = t.k"
        >
          {{ t.n }}
        </span>
      </div>
      <input v-model="d1" type="date" />
      <span>至</span>
      <input v-model="d2" type="date" />
    </div>

    <div class="sw-cards">
      <div v-for="c in cards" :key="c.l" class="io-stat">
        <div class="st-l">{{ c.l }}</div>
        <div class="st-v">{{ c.v }}<span class="st-u">{{ c.u }}</span></div>
        <div class="st-d">{{ c.d }}</div>
      </div>
    </div>

    <div class="card sw-table">
      <div class="hd">水情通报<span class="tag">共 {{ rows.length }} 期</span></div>
      <div class="sw-toolbar">
        <div class="ops"><ExportButton @export="exportCsv" /></div>
      </div>
      <div class="bd">
        <table class="dt">
          <thead>
            <tr>
              <th>序号</th><th>期号</th><th>标题</th><th>类型</th>
              <th>发布对象</th><th>编制人</th><th>发布时间</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="r.id">
              <td>{{ i + 1 }}</td>
              <td>{{ r.id }}</td>
              <td class="bul-tit">{{ r.title }}</td>
              <td>{{ typeName(r.type) }}</td>
              <td>{{ r.area }}</td>
              <td>{{ r.editor }}</td>
              <td>{{ r.time }}</td>
              <td><span class="lnk" @click="openDetail(r)">查看</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <el-dialog v-model="showDetail" title="水情通报" width="640px">
      <div v-if="detail" class="bul-paper">
        <h3>{{ detail.title }}</h3>
        <div class="bul-meta">
          <span>{{ detail.id }}</span>
          <span>{{ detail.time }}</span>
        </div>
        <div class="bul-body">
          <p>{{ detail.content }}</p>
        </div>
        <div class="bul-foot">
          <div>{{ detail.editor }}</div>
          <div>{{ detail.time.slice(0, 10) }}</div>
        </div>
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
import { BULLETINS, BULLETIN_TYPES } from '@/data/swyb'

const fType = ref('all')
const d1 = ref('2026-11-01')
const d2 = ref('2026-11-23')

const typeName = (k) => (BULLETIN_TYPES.find((t) => t.k === k) || {}).n || k

const rows = computed(() =>
  BULLETINS.filter((r) => {
    if (fType.value !== 'all' && r.type !== fType.value) return false
    const day = r.time.slice(0, 10)
    if (d1.value && day < d1.value) return false
    if (d2.value && day > d2.value) return false
    return true
  })
)

const cards = computed(() => [
  { l: '通报总数', v: BULLETINS.length, u: '期', d: '本年度累计' },
  { l: '本月通报', v: BULLETINS.filter((r) => r.time.startsWith('2026-11')).length, u: '期', d: '2026 年 11 月' },
  { l: '日常通报', v: BULLETINS.filter((r) => r.type === 'daily').length, u: '期', d: '全市水情综述' },
  { l: '台风专报', v: BULLETINS.filter((r) => r.type === 'typhoon').length, u: '期', d: '台风影响专题' }
])

const showDetail = ref(false)
const detail = ref(null)
function openDetail(r) {
  detail.value = r
  showDetail.value = true
}

function exportCsv() {
  downloadCsv(
    '水情通报.csv',
    ['序号', '期号', '标题', '类型', '发布对象', '编制人', '发布时间'],
    rows.value.map((r, i) => [i + 1, r.id, r.title, typeName(r.type), r.area, r.editor, r.time])
  )
}
</script>

<style scoped>
.sw-cond { flex-wrap: wrap; row-gap: 8px; }
.sw-cond input[type="date"] { width: 140px; }
.bul-tit { text-align: left; max-width: 360px; overflow: hidden; text-overflow: ellipsis; }
.lnk { color: var(--nav); cursor: pointer; }
.lnk:hover { text-decoration: underline; }

.bul-paper { padding: 6px 10px 2px; }
.bul-paper h3 { text-align: center; font-size: 20px; font-weight: 700; margin-bottom: 10px; color: #1f2d3d; }
.bul-meta { display: flex; justify-content: space-between; font-size: 13px; color: var(--txt3); padding-bottom: 8px; border-bottom: 1px solid #ebeef5; }
.bul-body { padding: 14px 4px; font-size: 14px; line-height: 2; color: var(--txt); text-indent: 2em; }
.bul-foot { margin-top: 12px; text-align: right; font-size: 14px; line-height: 1.9; color: var(--txt2); }
</style>
