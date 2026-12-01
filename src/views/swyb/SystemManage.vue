<template>
  <div class="sw-page">
    <div class="sw-cond">
      <label>系统管理</label>
      <span class="sm-tip">维护水情预警阈值与通知方式；修改后点击「保存设置」生效。</span>
      <span class="sw-cond-right">
        <button class="btn-plain" type="button" @click="reset">恢复默认</button>
        <button class="btn-dl" type="button" @click="save">保存设置</button>
      </span>
    </div>

    <div class="sw-cards">
      <div v-for="c in cards" :key="c.l" class="io-stat">
        <div class="st-l">{{ c.l }}</div>
        <div class="st-v">{{ c.v }}<span class="st-u">{{ c.u }}</span></div>
        <div class="st-d">{{ c.d }}</div>
      </div>
    </div>

    <div class="card">
      <div class="hd">预警阈值配置<span class="tag">共 {{ rows.length }} 条规则</span></div>
      <div class="sw-toolbar">
        <div class="ops"><ExportButton @export="exportCsv" /></div>
      </div>
      <div class="bd">
        <table class="dt">
          <thead>
            <tr>
              <th>序号</th><th>规则名称</th><th>监测指标</th><th>阈值</th>
              <th>单位</th><th>启用</th><th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" :key="r.k">
              <td>{{ i + 1 }}</td>
              <td>{{ r.n }}</td>
              <td>{{ r.metric }}</td>
              <td>
                <input v-model.number="r.v" class="sm-num" type="number" step="0.01" />
              </td>
              <td>{{ r.u }}</td>
              <td><el-switch v-model="r.on" /></td>
              <td class="sm-note">{{ r.note }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="hd">通知方式</div>
      <div class="bd sm-notice">
        <label v-for="n in NOTICES" :key="n" class="sm-ck">
          <input v-model="notices" type="checkbox" :value="n" /> {{ n }}
        </label>
        <span class="sm-note">预警发布后按勾选方式通知值班人员与相关单位。</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import { SYSTEM_THRESHOLDS } from '@/data/swyb'

const NOTICES = ['政务群', '短信', '电话']

const clone = () => SYSTEM_THRESHOLDS.map((x) => ({ ...x }))
const rows = ref(clone())
const notices = ref(['政务群', '短信'])
const lastSaved = ref('2026-11-23')

const cards = computed(() => [
  { l: '预警规则数', v: rows.value.length, u: '条', d: '水位 / 潮位 / 降雨 / 台风' },
  { l: '启用中', v: rows.value.filter((r) => r.on).length, u: '条', d: '当前生效规则' },
  { l: '通知方式', v: notices.value.length, u: '种', d: NOTICES.join(' / ') },
  { l: '最近保存', v: lastSaved.value, u: '', d: '配置生效时间' }
])

function save() {
  lastSaved.value = '2026-11-23'
  ElMessage.success('设置已保存')
}

function reset() {
  rows.value = clone()
  notices.value = ['政务群', '短信']
  ElMessage.info('已恢复默认配置')
}

function exportCsv() {
  downloadCsv(
    '系统管理-预警阈值.csv',
    ['序号', '规则名称', '监测指标', '阈值', '单位', '启用', '说明'],
    rows.value.map((r, i) => [i + 1, r.n, r.metric, r.v, r.u, r.on ? '启用' : '停用', r.note])
  )
}
</script>

<style scoped>
.sm-tip { font-size: 14px; color: var(--txt3); }
.sw-cond-right { display: flex; align-items: center; gap: 10px; }
.sm-num {
  width: 90px; height: 30px; border: 1px solid #dcdfe6; border-radius: 4px;
  padding: 0 8px; font-size: 14px; font-family: inherit; color: var(--txt);
  text-align: center; outline: none;
}
.sm-num:focus { border-color: var(--nav); }
.sm-note { color: var(--txt3); text-align: left; }
.sm-ck { display: inline-flex; align-items: center; gap: 5px; font-size: 14px; color: var(--txt2); cursor: pointer; }
.sm-ck input { margin: 0; }
.sm-notice { display: flex; align-items: center; gap: 22px; }
</style>
