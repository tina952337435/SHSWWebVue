<template>
  <div class="ewt">
    <div class="ewt-body">
      <!-- ============ 评价统计 ============ -->
      <div v-show="cur === 'stats'" class="wq-pane">
        <div class="io-cond">
          <div class="io-fld">
            <label>统计时段</label>
            <div class="sc-tabs">
              <span v-for="m in STAT_MODES" :key="m.k" class="sc-item" :class="{ on: statMode === m.k }" @click="statMode = m.k">{{ m.n }}</span>
            </div>
          </div>
          <div v-if="statMode !== 'custom'" class="io-fld">
            <label>年份</label>
            <select v-model.number="statYear" style="width: 96px">
              <option v-for="y in YEARS" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
          <div v-if="statMode === 'month'" class="io-fld">
            <label>月份</label>
            <select v-model.number="statMonth" style="width: 80px">
              <option v-for="m in 12" :key="m" :value="m">{{ m }}月</option>
            </select>
          </div>
          <div v-if="statMode === 'half'" class="io-fld">
            <label>半年</label>
            <select v-model="statHalf" style="width: 90px">
              <option value="H1">上半年</option>
              <option value="H2">下半年</option>
            </select>
          </div>
          <div v-if="statMode === 'custom'" class="io-fld">
            <input v-model="statStart" type="date" min="2024-01-01" max="2026-12-31" style="width: 140px" />
            <span class="q-sep">至</span>
            <input v-model="statEnd" type="date" min="2024-01-01" max="2026-12-31" style="width: 140px" />
          </div>
          <div class="io-fld" style="margin-left: 8px">
            <label>统计对象</label>
            <div class="sc-tabs">
              <span class="sc-item" :class="{ on: statTarget === 'all' }" @click="statTarget = 'all'">综合评价</span>
              <span
                v-for="p in WQ_PARAMS"
                :key="p.k"
                class="sc-item"
                :class="{ on: statTarget === p.k }"
                @click="statTarget = p.k"
              >{{ p.n }}</span>
            </div>
          </div>
        </div>

        <div class="wq-body">
          <!-- 水质类别统计（站数）：左饼图 右表格 -->
          <div class="card stat-blk">
            <div class="hd">水质类别统计（站数）</div>
            <div class="sb-grid">
              <div class="sb-chart"><BarChart :option="stationPieOption" :height="250" /></div>
              <div class="sb-table">
                <table class="dt stat-tbl">
                  <thead><tr><th>水质类别</th><th>站点数</th><th>占比</th></tr></thead>
                  <tbody>
                    <tr v-for="c in classStationCounts" :key="c.k">
                      <td>{{ c.n }}</td>
                      <td class="num">{{ c.count }}</td>
                      <td class="num">{{ c.pct }}%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- 主要污染指标：左柱状图 右表格 -->
          <div class="card stat-blk">
            <div class="hd">主要污染指标</div>
            <div class="sb-grid">
              <div class="sb-chart"><BarChart :option="factorOption" :height="250" /></div>
              <div class="sb-table">
                <table class="dt stat-tbl">
                  <thead>
                    <tr><th style="width:60px">序号</th><th>监测项目</th><th>超标站点数</th><th>占自动站比例</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="(f, i) in pollutantRows" :key="f.k">
                      <td>{{ i + 1 }}</td>
                      <td>{{ f.n }}</td>
                      <td class="num">{{ f.count }}</td>
                      <td class="num">{{ f.pct }}%</td>
                    </tr>
                    <tr v-if="!pollutantRows.length">
                      <td colspan="4" class="empty">时段内无超标站点</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- 分区水质状况：左饼图 右表格 -->
          <div class="card stat-blk">
            <div class="hd">分区水质状况</div>
            <div class="sb-grid">
              <div class="sb-chart"><BarChart :option="districtBarOption" :height="470" /></div>
              <div class="sb-table">
                <table class="dt stat-tbl">
                  <thead>
                    <tr><th style="width:56px">序号</th><th>行政区</th><th>站点数</th><th>优良站点</th><th>优良率</th><th>主要类别</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="(d, i) in districtStatusRows" :key="d.dist">
                      <td>{{ i + 1 }}</td>
                      <td>{{ d.dist }}</td>
                      <td class="num">{{ d.total }}</td>
                      <td class="num">{{ d.good }}</td>
                      <td class="num">{{ d.rate }}%</td>
                      <td>{{ d.mainCls }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- 水质类别天数统计表（与主要污染指标同卡片样式） -->
          <div class="card stat-blk" style="margin-bottom: 12px">
            <div class="hd">
              水质类别天数统计表
              <span class="tag"><ExportButton @export="exportStats" /></span>
            </div>
            <div class="bd">
              <table class="dt stat2">
                <thead>
                  <tr>
                    <th rowspan="2" style="width:56px">序号</th>
                    <th rowspan="2" style="width:180px">站名</th>
                    <th rowspan="2" style="width:64px">天数</th>
                    <th colspan="2">优Ⅲ类</th>
                    <th colspan="2">Ⅳ类</th>
                    <th colspan="2">Ⅴ类</th>
                    <th colspan="2">劣Ⅴ类</th>
                  </tr>
                  <tr>
                    <th>天数</th><th>比例</th>
                    <th>天数</th><th>比例</th>
                    <th>天数</th><th>比例</th>
                    <th>天数</th><th>比例</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in statRows" :key="r.st.code">
                    <td>{{ i + 1 }}</td>
                    <td class="nm"><b>{{ r.st.nm }}</b></td>
                    <td>{{ r.n }}</td>
                    <td>{{ r.g }}</td><td>{{ r.gp }}%</td>
                    <td>{{ r.c4 }}</td><td>{{ r.c4p }}%</td>
                    <td>{{ r.c5 }}</td><td>{{ r.c5p }}%</td>
                    <td>{{ r.c6 }}</td><td>{{ r.c6p }}%</td>
                  </tr>
                  <tr v-if="!statRows.length">
                    <td colspan="11" class="empty">无符合条件的站点</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- ============ 放江影响（放江日 / 降雨日 / 劣Ⅴ类日 日历表） ============ -->
      <div v-show="cur === 'pump'" class="wq-pane">
        <div class="io-cond">
          <div class="io-fld">
            <label>统计月份</label>
            <input v-model="pumpMonth" type="month" min="2024-01" max="2026-12" style="width: 150px" />
          </div>
          <div class="io-fld">
            <label>水体</label>
            <select v-model="pumpBody" style="width: 180px">
              <option value="">全部</option>
              <option v-for="b in PUMP_BODIES" :key="b.n" :value="b.n">{{ b.n }}</option>
            </select>
          </div>
          <div class="io-fld mf-ops">
            <ExportButton @export="exportPump" />
          </div>
        </div>

        <div class="wq-body">
          <div class="card">
            <div class="bd pump-bd">
              <table class="dt pump-tbl">
                <thead>
                  <tr>
                    <th rowspan="2" style="width:48px">序号</th>
                    <th rowspan="2" style="width:110px">水体名称</th>
                    <th rowspan="2" style="width:140px">内容</th>
                    <th :colspan="pumpDays.length">{{ pumpTitle }}</th>
                    <th rowspan="2" style="width:60px">合计</th>
                  </tr>
                  <tr>
                    <th v-for="d in pumpDays" :key="d" class="day">{{ d }}</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="(b, bi) in pumpRows" :key="b.n">
                    <tr v-for="(r, ri) in b.rows" :key="r.key" :class="{ 'row-first': ri === 0 }">
                      <td v-if="ri === 0" :rowspan="b.rows.length">{{ bi + 1 }}</td>
                      <td v-if="ri === 0" :rowspan="b.rows.length" class="nm"><b>{{ b.n }}</b></td>
                      <td class="content">{{ r.label }}</td>
                      <td v-for="d in pumpDays" :key="d" class="day" :class="{ mark: r.days.includes(d) }">
                        {{ r.days.includes(d) ? '√' : '' }}
                      </td>
                      <td class="sum">{{ r.days.length }}</td>
                    </tr>
                  </template>
                  <tr v-if="!pumpRows.length">
                    <td :colspan="4 + pumpDays.length" class="empty">无数据</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- ============ 人工评价（导入人工站数据） ============ -->
      <div v-show="cur === 'manual'" class="wq-pane">
        <div class="io-cond">
          <div class="io-fld">
            <label>年份</label>
            <select v-model.number="year" style="width: 96px">
              <option v-for="y in YEARS" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
          <div class="io-fld">
            <label>月份</label>
            <select v-model.number="month" style="width: 72px">
              <option v-for="m in 12" :key="m" :value="m">{{ m }}月</option>
            </select>
          </div>
          <div class="io-fld mf-ops">
            <button class="btn-line" type="button" @click="downloadTemplate">下载模板</button>
            <button class="btn-line" type="button" @click="fileRef.click()">导入数据</button>
            <input ref="fileRef" type="file" accept=".csv,.xlsx,.xls" style="display:none" @change="onImport" />
            <ExportButton @export="exportManual" />
          </div>
        </div>

        <div class="wq-body">
          <div class="card">
            <div class="bd manual-wrap">
              <table class="dt manual-tbl">
                <thead>
                  <tr>
                    <th v-for="(h, i) in TEMPLATE_HEAD" :key="h" :class="{ 'sticky-1': i === 0, 'sticky-2': i === 1 }">{{ h }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in manualRows" :key="r.st.code">
                    <td
                      v-for="(h, j) in TEMPLATE_HEAD"
                      :key="h"
                      :class="{ 'sticky-1': j === 0, 'sticky-2': j === 1, cls: h.endsWith('类别') || h === '综合评价' }"
                    >
                      <span v-if="h.endsWith('类别') || h === '综合评价'" class="wq-badge sm" :class="'c' + clsOfName(r[h])">{{ r[h] }}</span>
                      <template v-else>{{ r[h] }}</template>
                    </td>
                  </tr>
                  <tr v-if="!manualRows.length">
                    <td :colspan="TEMPLATE_HEAD.length" class="empty">暂无人工作业数据</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- ============ 评价标准查阅 ============ -->
      <div v-show="cur === 'std'" class="wq-pane std-pane">
        <aside class="std-side">
          <div class="std-hd">评价标准</div>
          <div
            v-for="s in allStandards"
            :key="s.k"
            class="std-item"
            :class="{ on: curStd === s.k }"
            @click="curStd = s.k"
          >
            <span class="si-n">{{ s.n }}</span>
            <span class="si-d">{{ s.desc }}</span>
          </div>
          <button class="btn-line std-add" type="button" @click="addStdOpen = true">+ 新增标准</button>
        </aside>

        <section class="std-main">
          <div class="pdf-tool">
            <span class="pt-item">▣ {{ curStdInfo.n }}.pdf</span>
            <span class="pt-group"><i>‹</i><span class="pg">1 / 1</span><i>›</i></span>
            <span class="pt-group"><i>−</i><span class="pg">100%</span><i>+</i></span>
          </div>
          <div class="pdf-scroll">
            <div class="paper std-paper">
              <div class="p-head"><h1>{{ curStdInfo.n }}</h1></div>
              <div class="p-issue">水质评价标准 · 指标限值</div>
              <h3>一、适用范围</h3>
              <p>{{ curStdInfo.scope }}</p>
              <h3>二、基本项目限值（mg/L，pH 无量纲）</h3>
              <table class="p-tbl">
                <thead>
                  <tr>
                    <th style="width:44px">序号</th>
                    <th style="width:140px">项目</th>
                    <th style="width:72px">单位</th>
                    <th style="width:70px">比对方式</th>
                    <th>Ⅰ类</th><th>Ⅱ类</th><th>Ⅲ类</th><th>Ⅳ类</th><th>Ⅴ类</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(row, i) in stdItems" :key="row.n">
                    <td>{{ i + 1 }}</td>
                    <td>{{ row.n }}</td>
                    <td>{{ row.unit }}</td>
                    <td>{{ row.op }}</td>
                    <td v-if="row.special" colspan="5" style="text-align:left">{{ row.special }}</td>
                    <template v-else>
                      <td v-for="(v, j) in row.limits" :key="j">{{ v }}</td>
                    </template>
                  </tr>
                </tbody>
              </table>
              <p class="p-note">注：{{ curStdInfo.note }}</p>
              <div class="p-foot"><div>上海市水文总站</div></div>
            </div>
          </div>
        </section>
      </div>

      <!-- ============ 自动评价配置：左选标准，右看该标准下的站点 ============ -->
      <div v-show="cur === 'auto'" class="wq-pane std-pane">
        <aside class="std-side">
          <div class="std-hd">评价标准</div>
          <div
            v-for="s in WQ_STANDARDS"
            :key="s.k"
            class="std-item"
            :class="{ on: cfgStd === s.k }"
            @click="cfgStd = s.k"
          >
            <span class="si-n">{{ s.n }}</span>
            <span class="si-d">{{ countOf(s.k) }} 个站点</span>
          </div>

        </aside>

        <section class="cfg-main">
          <div class="ew-toolbar">
            <span class="ew-tip">{{ stdName(cfgStd) }} · 共 {{ cfgRows.length }} 个站点</span>
            <span class="ew-ops">
              <button class="btn-line" type="button" @click="assignOpen = true">+ 添加站点</button>
              <ExportButton @export="exportAssign" />
            </span>
          </div>
          <div class="cfg-body">
            <table class="dt">
              <thead>
                <tr>
                  <th style="width:60px">序号</th>
                  <th>站点</th>
                  <th style="width:100px">行政区</th>
                  <th style="width:100px">水体属性</th>
                  <th style="width:110px">来源</th>
                  <th style="width:100px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(s, i) in cfgRows" :key="s.code">
                  <td>{{ i + 1 }}</td>
                  <td class="nm"><b>{{ s.nm }}</b></td>
                  <td>{{ s.dist }}</td>
                  <td>{{ s.body }}</td>
                  <td>
                    <span class="src" :class="assigns[s.code] ? 'manual' : 'auto'">
                      {{ assigns[s.code] ? '手动指定' : '默认规则' }}
                    </span>
                  </td>
                  <td>
                    <button
                      v-if="assigns[s.code]"
                      class="btn-line gray"
                      type="button"
                      @click="removeAssign(s.code)"
                    >移出</button>
                    <span v-else class="op-none">—</span>
                  </td>
                </tr>
                <tr v-if="!cfgRows.length">
                  <td colspan="6" class="empty">该标准下暂无站点</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>

    <!-- 新增标准 -->
    <el-dialog v-model="addStdOpen" title="新增评价标准" width="460px" append-to-body>
      <div class="dlg-f">
        <label>标准名称</label>
        <input v-model="newStd.n" type="text" placeholder="如：某某地方标准" />
      </div>
      <div class="dlg-f">
        <label>限值基准</label>
        <select v-model="newStd.base">
          <option value="river">按河道标准限值</option>
          <option value="lake">按湖泊标准限值</option>
        </select>
      </div>
      <template #footer>
        <button class="btn-line gray" type="button" @click="addStdOpen = false">取消</button>
        <button class="btn-line" type="button" @click="addStd">保存</button>
      </template>
    </el-dialog>

    <!-- 向当前标准添加站点 -->
    <el-dialog v-model="assignOpen" :title="'添加到：' + stdName(cfgStd)" width="480px" append-to-body>
      <div class="dlg-f">
        <label>站点</label>
        <select v-model="newAssign.code">
          <option value="">请选择站点</option>
          <option v-for="s in stationOptions" :key="s.code" :value="s.code">{{ s.nm }}（{{ s.dist }} · {{ s.body }}）</option>
        </select>
      </div>
      <div class="wq-note">添加后该站点按此标准评价，来源标记为「手动指定」，可随时移出。</div>
      <template #footer>
        <button class="btn-line gray" type="button" @click="assignOpen = false">取消</button>
        <button class="btn-line" type="button" @click="addAssign">保存</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import BarChart from '@/components/BarChart.vue'
import ExportButton from '@/components/ExportButton.vue'
import { downloadCsv } from '@/utils/csv'
import {
  WQ_STATIONS, WQ_PARAMS, WQ_CLASSES, WQ_CLASS_MAP, WQ_STANDARDS, GB3838_ITEMS, DISTRICTS,
  valueOf, classify, listDays, dailyValue
} from '@/data/waterQuality'

/** 左侧子菜单路由 → 内部视图（路由 meta.sub） */
const ROUTE_TAB = {
  pjstat: 'stats',
  pjfj: 'pump',
  pjrp: 'manual',
  pjstd: 'std',
  pjcfg: 'auto'
}
const route = useRoute()
const cur = computed(() => ROUTE_TAB[route.meta.sub] || 'stats')
const YEARS = [2024, 2025, 2026]

const year = ref(2026)
const month = ref(10)

/* ============ 评价统计（时段 / 单因子 / 综合评价 / 类别天数 / 主要影响项目） ============ */
const STAT_MODES = [
  { k: 'month', n: '月' },
  { k: 'half', n: '半年' },
  { k: 'year', n: '年' },
  { k: 'custom', n: '自定义' }
]
const statMode = ref('month')
const statYear = ref(2026)
const statMonth = ref(9)
const statHalf = ref('H1')
const statStart = ref('2026-01-01')
const statEnd = ref('2026-09-30')
const statTarget = ref('all')

const pad2 = (n) => String(n).padStart(2, '0')
const endOfMonth = (y, m) => `${y}-${pad2(m)}-${pad2(new Date(y, m, 0).getDate())}`

const statRange = computed(() => {
  const y = statYear.value
  if (statMode.value === 'month') {
    return { s: `${y}-${pad2(statMonth.value)}-01`, e: endOfMonth(y, statMonth.value) }
  }
  if (statMode.value === 'half') {
    return statHalf.value === 'H1'
      ? { s: `${y}-01-01`, e: `${y}-06-30` }
      : { s: `${y}-07-01`, e: `${y}-12-31` }
  }
  if (statMode.value === 'year') return { s: `${y}-01-01`, e: `${y}-12-31` }
  let s = statStart.value
  let e = statEnd.value
  if (s && e && s > e) [s, e] = [e, s]
  return { s, e }
})

const rangeLabel = computed(() => (statRange.value.s ? `${statRange.value.s} 至 ${statRange.value.e}` : '—'))
const targetLabel = computed(() => (statTarget.value === 'all'
  ? '综合评价'
  : (WQ_PARAMS.find((p) => p.k === statTarget.value) || {}).n || ''))
const totalMonitorItems = computed(() => WQ_STATIONS.length * WQ_PARAMS.length)

const pct1 = (v, n) => (n ? ((v / n) * 100).toFixed(1) : '0.0')

/** 核心统计：按类别天数、6 类测站数、分行政区、主要影响项目 */
const statsData = computed(() => {
  const { s, e } = statRange.value
  const days = s && e ? listDays(s, e) : []
  const target = statTarget.value
  const dayCounts = {}
  WQ_CLASSES.forEach((c) => { dayCounts[c.k] = 0 })
  const stationCls = {}
  WQ_CLASSES.forEach((c) => { stationCls[c.k] = 0 })
  const distMap = {}
  const factor = {}
  WQ_PARAMS.forEach((p) => { factor[p.k] = { k: p.k, n: p.n, count: 0 } })

  WQ_STATIONS.forEach((st) => {
    let worst = 1
    days.forEach((d) => {
      // 综合评价 + 主要影响项目
      let dayMax = 1
      let drivers = []
      const cls = {}
      WQ_PARAMS.forEach((p) => {
        const c = classify(p.k, dailyValue(st, p.k, d.y, d.m, d.d), st.body)
        cls[p.k] = c
        if (c > dayMax) { dayMax = c; drivers = [p.k] }
        else if (c === dayMax) drivers.push(p.k)
      })
      if (dayMax > 3) drivers.forEach((k) => { factor[k].count += 1 })
      const tCls = target === 'all' ? dayMax : cls[target]
      dayCounts[tCls] += 1
      if (tCls > worst) worst = tCls
    })
    stationCls[worst] += 1
    if (!distMap[st.dist]) distMap[st.dist] = { dist: st.dist, total: 0, counts: {} }
    distMap[st.dist].total += 1
    distMap[st.dist].counts[worst] = (distMap[st.dist].counts[worst] || 0) + 1
  })

  const totalDays = Object.values(dayCounts).reduce((a, b) => a + b, 0)
  const totalSt = WQ_STATIONS.length
  return {
    totalDays,
    classDayRows: WQ_CLASSES.map((c) => ({
      k: c.k, n: c.n, color: c.color, days: dayCounts[c.k], pct: pct1(dayCounts[c.k], totalDays)
    })),
    classStationCounts: WQ_CLASSES.map((c) => ({
      k: c.k, n: c.n, color: c.color, count: stationCls[c.k], pct: pct1(stationCls[c.k], totalSt)
    })),
    districtRows: DISTRICTS.map((d) => distMap[d] || { dist: d, total: 0, counts: {} }),
    factorRows: (() => {
      const list = Object.values(factor).filter((f) => f.count > 0).sort((a, b) => b.count - a.count)
      const sum = list.reduce((a, f) => a + f.count, 0)
      return list.map((f) => ({ ...f, pct: pct1(f.count, sum) }))
    })()
  }
})

const totalDays = computed(() => statsData.value.totalDays)
const classDayRows = computed(() => statsData.value.classDayRows)
const classStationCounts = computed(() => statsData.value.classStationCounts)
const districtRows = computed(() => statsData.value.districtRows)
const factorRows = computed(() => statsData.value.factorRows)

/** 分站类别天数表：每站一行（优Ⅲ类 / Ⅳ / Ⅴ / 劣Ⅴ 天数与比例） */
const statRows = computed(() => {
  const { s, e } = statRange.value
  const days = s && e ? listDays(s, e) : []
  const target = statTarget.value
  if (!days.length) return []
  return WQ_STATIONS.map((st) => {
    let g = 0, c4 = 0, c5 = 0, c6 = 0
    days.forEach((d) => {
      let cls
      if (target === 'all') {
        cls = 1
        WQ_PARAMS.forEach((p) => {
          const c = classify(p.k, dailyValue(st, p.k, d.y, d.m, d.d), st.body)
          if (c > cls) cls = c
        })
      } else {
        cls = classify(target, dailyValue(st, target, d.y, d.m, d.d), st.body)
      }
      if (cls <= 3) g += 1
      else if (cls === 4) c4 += 1
      else if (cls === 5) c5 += 1
      else c6 += 1
    })
    const n = days.length
    const pct = (v) => (n ? ((v / n) * 100).toFixed(1) : '0.0')
    return { st, n, g, c4, c5, c6, gp: pct(g), c4p: pct(c4), c5p: pct(c5), c6p: pct(c6) }
  })
})

function exportStats() {
  const head = ['序号', '站名', '时段', '天数',
    '优Ⅲ类天数', '优Ⅲ类比例', 'Ⅳ类天数', 'Ⅳ类比例', 'Ⅴ类天数', 'Ⅴ类比例', '劣Ⅴ类天数', '劣Ⅴ类比例']
  const label = rangeLabel.value
  const lines = statRows.value.map((r, i) => [
    i + 1, r.st.nm, label, r.n,
    r.g, r.gp + '%', r.c4, r.c4p + '%', r.c5, r.c5p + '%', r.c6, r.c6p + '%'
  ])
  downloadCsv(`水质评价统计_${statRange.value.s}_${statRange.value.e}.csv`, head, lines)
}

/* 图一：水质类别统计（站数）环图 */
const stationPieOption = computed(() => ({
  tooltip: { trigger: 'item', formatter: '{b}：{c} 站（{d}%）' },
  legend: { bottom: 0, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 11.5, color: '#606266' } },
  series: [{
    type: 'pie',
    radius: ['42%', '68%'],
    center: ['50%', '44%'],
    itemStyle: { borderColor: '#fff', borderWidth: 2 },
    label: { fontSize: 11, color: '#606266', formatter: '{b}\n{c} 站' },
    data: classStationCounts.value.filter((c) => c.count > 0).map((c) => ({
      name: c.n, value: c.count, itemStyle: { color: c.color }
    }))
  }]
}))

/* 主要污染指标：时段内 单项最差类别劣于Ⅲ类 的站点数 */
const pollutantRows = computed(() => {
  const { s, e } = statRange.value
  const days = s && e ? listDays(s, e) : []
  if (!days.length) return []
  const total = WQ_STATIONS.length
  const cnt = {}
  WQ_PARAMS.forEach((p) => { cnt[p.k] = 0 })
  WQ_STATIONS.forEach((st) => {
    WQ_PARAMS.forEach((p) => {
      let worst = 1
      for (const d of days) {
        const c = classify(p.k, dailyValue(st, p.k, d.y, d.m, d.d), st.body)
        if (c > worst) worst = c
        if (worst >= 4) break
      }
      if (worst > 3) cnt[p.k] += 1
    })
  })
  return WQ_PARAMS
    .map((p) => ({ k: p.k, n: p.n, count: cnt[p.k], pct: pct1(cnt[p.k], total) }))
    .filter((f) => f.count > 0)
    .sort((a, b) => b.count - a.count)
})

/* 主要污染指标横向条形图 */
const factorOption = computed(() => {
  const list = pollutantRows.value
  return {
    grid: { left: 96, right: 40, top: 10, bottom: 24 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (ps) => {
        const f = list[ps[0].dataIndex]
        return `${f.n}：${f.count} 站（${f.pct}%）`
      }
    },
    xAxis: { type: 'value', axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: '#f0f2f5' } }, axisLabel: { fontSize: 11, color: '#606266' } },
    yAxis: { type: 'category', data: list.map((f) => f.n).reverse(), axisLine: { lineStyle: { color: '#dcdfe6' } }, axisTick: { show: false }, axisLabel: { fontSize: 11, color: '#606266' } },
    series: [{
      type: 'bar',
      data: list.map((f) => f.count).reverse(),
      barMaxWidth: 16,
      itemStyle: { color: '#017de4', borderRadius: [0, 2, 2, 0] },
      label: { show: true, position: 'right', fontSize: 11, color: '#5b6b7b' }
    }]
  }
})

/* 分区水质状况：按行政区统计站点数、优良站点、优良率、主要类别 */
const districtStatusRows = computed(() => {
  return districtRows.value
    .filter((d) => d.total > 0)
    .map((d) => {
      const good = (d.counts[1] || 0) + (d.counts[2] || 0) + (d.counts[3] || 0)
      let mainK = 1
      let mainN = -1
      for (let k = 1; k <= 6; k++) {
        const n = d.counts[k] || 0
        if (n > mainN) { mainN = n; mainK = k }
      }
      return { dist: d.dist, total: d.total, good, rate: pct1(good, d.total), mainCls: WQ_CLASS_MAP[mainK].n }
    })
    .sort((a, b) => parseFloat(b.rate) - parseFloat(a.rate))
})

/* 分区水质状况：各行政区优良率柱状图 */
const districtBarOption = computed(() => {
  const list = districtStatusRows.value
  return {
    grid: { left: 40, right: 10, top: 26, bottom: 58 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (ps) => {
        const d = list[ps[0].dataIndex]
        return `${d.dist}<br/>站点数：${d.total}　优良站点：${d.good}<br/>优良率：${d.rate}%　主要类别：${d.mainCls}`
      }
    },
    xAxis: {
      type: 'category',
      data: list.map((d) => d.dist),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { fontSize: 11, color: '#606266', interval: 0, rotate: list.length > 8 ? 30 : 0 }
    },
    yAxis: {
      type: 'value',
      max: 100,
      name: '%',
      nameTextStyle: { fontSize: 10, color: '#8a9aab' },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#f0f2f5' } },
      axisLabel: { fontSize: 11, color: '#606266' }
    },
    series: [{
      name: '优良率',
      type: 'bar',
      data: list.map((d) => Number(d.rate)),
      barWidth: '62%',
      itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] },
      label: { show: true, position: 'top', fontSize: 10.5, color: '#5b6b7b', formatter: '{c}%' }
    }]
  }
})

/* ============ 放江影响（日历表） ============ */
const PUMP_BODIES = [
  { n: '苏州河', points: ['北新泾', '梦清园', '温洲路'] },
  { n: '新泾港', points: ['延安西路南'] },
  { n: '桃浦河-木渎港', points: ['连亮路桥'] },
  { n: '漕河泾港-龙华港', points: ['三江路'] },
  { n: '虬江', points: ['黑山绿地公园'] },
  { n: '东茭泾-彭越浦', points: ['共康三村'] },
  { n: '杨树浦港', points: ['河间路桥'] },
  { n: '中槎浦', points: ['绿杨路'] }
]

const pumpMonth = ref('2026-09')
const pumpBody = ref('')

function hsh(a, b, c) {
  const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453
  return x - Math.floor(x)
}

const pumpTitle = computed(() => {
  const m = /^(\d{4})-(\d{2})$/.exec(pumpMonth.value || '')
  return m ? `${+m[2]}月` : '当月'
})

const pumpDays = computed(() => {
  const m = /^(\d{4})-(\d{2})$/.exec(pumpMonth.value || '')
  if (!m) return []
  const last = new Date(+m[1], +m[2], 0).getDate()
  return Array.from({ length: last }, (_, i) => i + 1)
})

/** 生成某个序列（放江 / 降雨 / 劣Ⅴ）在该月的打勾日 */
function markDays(seedA, seedB, ratio) {
  return pumpDays.value.filter((d) => hsh(seedA, d, seedB) < ratio)
}

const pumpRows = computed(() => {
  if (!pumpDays.value.length) return []
  return PUMP_BODIES
    .filter((b) => !pumpBody.value || b.n === pumpBody.value)
    .map((b, bi) => {
      const rows = [
        { key: 'pump', label: '放江日', days: markDays(bi + 1, 11, 0.42) },
        { key: 'rain', label: '降雨日', days: markDays(bi + 1, 23, 0.42) }
      ]
      b.points.forEach((pt, pi) => {
        rows.push({ key: 'bad-' + pi, label: `${pt}劣Ⅴ类`, days: markDays(bi * 10 + pi + 3, 37, 0.2) })
      })
      return { n: b.n, rows }
    })
})

function exportPump() {
  const head = ['序号', '水体名称', '内容', ...pumpDays.value.map(String), '合计']
  const lines = []
  pumpRows.value.forEach((b, bi) => {
    b.rows.forEach((r) => {
      lines.push([bi + 1, b.n, r.label, ...pumpDays.value.map((d) => (r.days.includes(d) ? '√' : '')),
        r.days.length])
    })
  })
  downloadCsv(`放江影响统计_${pumpMonth.value}.csv`, head, lines)
}

/* ============ 人工评价（导入人工站数据，按客户模板 70 列） ============ */
const TEMPLATE_HEAD = [
  '序号', '现状河湖名称', '监测断面', '断面地址', '所属行政区', '经度', '纬度', '十四五测站编码',
  '反馈给区上报河长制平台', '采样日期', '垂线编号', '层面编号', '水色', '臭和味', '流向', '水位',
  '流速', '流量', '气温', '水温', 'pH值', '溶解氧', '高锰酸盐指数', '化学需氧量', '五日生化需氧量',
  '氨氮', '总磷', '总氮', '铜', '锌', '氟化物', '硒', '砷', '汞', '镉', '铬（六价）', '铅', '氰化物',
  '挥发酚', '石油类', '阴离子表面活性剂', '硫化物', '粪大肠菌群', '矿化度', '电导率', '碳酸盐',
  '重碳酸盐', '总有机碳', '钾', '钠', '钙', '镁', '铁', '锰', '镍', '总硬度', '悬浮物', '硝酸盐',
  '硫酸盐', '氯化物', '叶绿素', '透明度',
  '溶解氧类别', '高锰酸盐指数类别', '化学需氧量类别', '五日生化需氧量类别', '氨氮类别', '总磷类别',
  '综合评价', '备注'
]

const fileRef = ref(null)
const imported = ref('')

/** 稳定的伪随机（同站同列结果固定） */
function rnd(seed, salt) {
  const str = `${seed}|${salt}`
  let h = 2166136261
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (Math.abs(h) % 10000) / 10000
}
const num = (seed, salt, lo, hi, dec = 2) => Number((lo + rnd(seed, salt) * (hi - lo)).toFixed(dec))

/** 依据 GB3838 基本项目限值给某个指标定类别 */
function classByItem(name, value) {
  const it = GB3838_ITEMS.find((x) => x.n === name)
  if (!it || !it.limits) return 1
  const lim = it.limits
  if (it.op === '≥') {
    for (let i = 0; i < 5; i++) if (value >= lim[i]) return i + 1
    return 6
  }
  for (let i = 0; i < 5; i++) if (value <= lim[i]) return i + 1
  return 6
}

/** 人工站评价数据：按模板 70 列生成 */
const manualRows = computed(() => {
  const y = year.value
  const m = month.value
  const dateStr = `${y}-${String(m).padStart(2, '0')}-15`
  return WQ_STATIONS
    .filter((s) => s.type !== '在线监测站')
    .map((st, i) => {
      const seed = st.code
      const ph = valueOf(st, 'ph', y, m)
      const doV = valueOf(st, 'do', y, m)
      const codmn = valueOf(st, 'codmn', y, m)
      const nh3 = valueOf(st, 'nh3', y, m)
      const tp = valueOf(st, 'tp', y, m)
      const tn = valueOf(st, 'tn', y, m)
      const cod = Number((codmn * 2.6 + num(seed, 'cod', 0, 2)).toFixed(2))
      const bod = Number((codmn * 1.15 + num(seed, 'bod', 0, 1.2)).toFixed(2))

      const cDo = classify('do', doV, st.body)
      const cCodmn = classify('codmn', codmn, st.body)
      const cCod = classByItem('化学需氧量', cod)
      const cBod = classByItem('五日生化需氧量', bod)
      const cNh3 = classify('nh3', nh3, st.body)
      const cTp = classify('tp', tp, st.body)
      const overall = Math.max(cDo, cCodmn, cCod, cBod, cNh3, cTp)

      return {
        st,
        '序号': i + 1,
        '现状河湖名称': st.riv,
        '监测断面': st.nm,
        '断面地址': `${st.dist}${st.riv}沿岸`,
        '所属行政区': st.dist,
        '经度': st.lon.toFixed(4),
        '纬度': st.lat.toFixed(4),
        '十四五测站编码': st.code,
        '反馈给区上报河长制平台': '是',
        '采样日期': dateStr,
        '垂线编号': 1,
        '层面编号': 1,
        '水色': ['无异常', '微黄', '淡绿', '灰褐'][Math.floor(rnd(seed, 'sc') * 4)],
        '臭和味': ['无', '微弱', '明显'][Math.floor(rnd(seed, 'cw') * 3)],
        '流向': st.body === '湖泊' ? '—' : '顺流',
        '水位': num(seed, 'wl', 2.2, 3.6),
        '流速': num(seed, 'vs', 0.05, 0.6),
        '流量': num(seed, 'fl', 1, 40, 1),
        '气温': num(seed, 'at', 12, 32, 1),
        '水温': num(seed, 'wt', 14, 30, 1),
        'pH值': ph,
        '溶解氧': doV,
        '高锰酸盐指数': codmn,
        '化学需氧量': cod,
        '五日生化需氧量': bod,
        '氨氮': nh3,
        '总磷': tp,
        '总氮': tn,
        '铜': num(seed, 'cu', 0.001, 0.05, 4),
        '锌': num(seed, 'zn', 0.01, 0.6, 3),
        '氟化物': num(seed, 'f', 0.2, 1.2, 2),
        '硒': num(seed, 'se', 0.001, 0.01, 4),
        '砷': num(seed, 'as', 0.001, 0.04, 4),
        '汞': num(seed, 'hg', 0.00001, 0.0002, 5),
        '镉': num(seed, 'cd', 0.0001, 0.004, 4),
        '铬（六价）': num(seed, 'cr', 0.002, 0.04, 4),
        '铅': num(seed, 'pb', 0.002, 0.04, 4),
        '氰化物': num(seed, 'cn', 0.001, 0.1, 4),
        '挥发酚': num(seed, 'phn', 0.0005, 0.008, 4),
        '石油类': num(seed, 'oil', 0.01, 0.3, 3),
        '阴离子表面活性剂': num(seed, 'las', 0.05, 0.25, 3),
        '硫化物': num(seed, 's', 0.005, 0.15, 4),
        '粪大肠菌群': Math.round(num(seed, 'coli', 200, 12000, 0)),
        '矿化度': num(seed, 'min', 120, 420, 1),
        '电导率': Math.round(num(seed, 'cond', 350, 900, 0)),
        '碳酸盐': Math.round(num(seed, 'co3', 0, 30, 0)),
        '重碳酸盐': Math.round(num(seed, 'hco3', 80, 220, 0)),
        '总有机碳': num(seed, 'toc', 2, 12, 2),
        '钾': num(seed, 'k', 2, 12, 2),
        '钠': num(seed, 'na', 8, 40, 2),
        '钙': num(seed, 'ca', 20, 60, 2),
        '镁': num(seed, 'mg', 5, 20, 2),
        '铁': num(seed, 'fe', 0.05, 0.8, 3),
        '锰': num(seed, 'mn', 0.01, 0.2, 3),
        '镍': num(seed, 'ni', 0.002, 0.02, 4),
        '总硬度': Math.round(num(seed, 'hard', 80, 220, 0)),
        '悬浮物': Math.round(num(seed, 'ss', 8, 60, 0)),
        '硝酸盐': num(seed, 'no3', 0.5, 5, 2),
        '硫酸盐': num(seed, 'so4', 20, 90, 1),
        '氯化物': num(seed, 'cl', 15, 80, 1),
        '叶绿素': num(seed, 'chl', 1, 20, 2),
        '透明度': num(seed, 'sd', 0.3, 1.6, 2),
        '溶解氧类别': WQ_CLASS_MAP[cDo].n,
        '高锰酸盐指数类别': WQ_CLASS_MAP[cCodmn].n,
        '化学需氧量类别': WQ_CLASS_MAP[cCod].n,
        '五日生化需氧量类别': WQ_CLASS_MAP[cBod].n,
        '氨氮类别': WQ_CLASS_MAP[cNh3].n,
        '总磷类别': WQ_CLASS_MAP[cTp].n,
        '综合评价': WQ_CLASS_MAP[overall].n,
        '备注': ''
      }
    })
})

/** 表头名 → 类别序号（用于徽标配色） */
function clsOfName(n) {
  const idx = ['Ⅰ类', 'Ⅱ类', 'Ⅲ类', 'Ⅳ类', 'Ⅴ类', '劣Ⅴ类'].indexOf(n)
  return idx >= 0 ? idx + 1 : 1
}

function downloadTemplate() {
  downloadCsv('人工评价列表模板.csv', TEMPLATE_HEAD, manualRows.value.map((r) => TEMPLATE_HEAD.map((h) => r[h])))
}

function onImport(e) {
  const f = e.target.files && e.target.files[0]
  if (!f) return
  imported.value = f.name
  ElMessage.success(`已导入 ${f.name}，${manualRows.value.length} 个断面完成评价`)
  e.target.value = ''
}

function exportManual() {
  downloadCsv(`水质人工评价_${year.value}年${month.value}月.csv`,
    TEMPLATE_HEAD, manualRows.value.map((r) => TEMPLATE_HEAD.map((h) => r[h])))
}

/* ============ 评价标准查阅 ============ */
const CUSTOM_STD_KEY = 'shsw-water-custom-std-v1'

const customStds = ref((() => {
  try {
    const raw = localStorage.getItem(CUSTOM_STD_KEY)
    if (raw) return JSON.parse(raw) || []
  } catch (err) { /* 忽略 */ }
  return []
})())

const allStandards = computed(() => [
  ...WQ_STANDARDS.map((s) => ({
    k: s.k,
    n: s.n,
    desc: s.k === 'gb3838' ? '通用（按水体属性匹配）' : s.k === 'lake' ? '湖泊 / 水库' : '河道',
    base: s.k === 'lake' ? 'lake' : 'river',
    scope: s.k === 'lake'
      ? '适用于湖泊、水库水体，总磷、总氮指标限值较河道更严。'
      : s.k === 'river'
        ? '适用于河流水体，总磷、总氮按河道限值评价。'
        : '通用标准，评价时按站点水体属性自动匹配河道或湖泊限值。',
    note: s.k === 'lake' ? '湖泊标准中Ⅲ类总磷限值为 0.05 mg/L。' : '河流标准中Ⅲ类总磷限值为 0.2 mg/L。'
  })),
  ...customStds.value.map((c) => ({
    k: c.k, n: c.n, desc: '自定义标准', base: c.base, scope: c.scope || '自定义标准，按所选基准评价。', note: c.note || '自定义标准，限值沿用所选基准。'
  }))
])

const curStd = ref('gb3838')
const curStdInfo = computed(() => allStandards.value.find((s) => s.k === curStd.value) || allStandards.value[0])

/** 当前标准的基本项目限值表（湖泊标准替换总磷限值） */
const stdItems = computed(() => {
  const lake = curStdInfo.value.base === 'lake'
  return GB3838_ITEMS.map((it) => ({
    ...it,
    limits: lake && it.lakeLimits ? it.lakeLimits : it.limits
  }))
})

const addStdOpen = ref(false)
const newStd = reactive({ n: '', base: 'river' })
function addStd() {
  const n = newStd.n.trim()
  if (!n) { ElMessage.warning('请填写标准名称'); return }
  const item = { k: 'custom-' + Date.now(), n, base: newStd.base, scope: '自定义标准，按所选基准评价。', note: '自定义标准，限值沿用所选基准。' }
  customStds.value = [...customStds.value, item]
  localStorage.setItem(CUSTOM_STD_KEY, JSON.stringify(customStds.value))
  curStd.value = item.k
  addStdOpen.value = false
  newStd.n = ''
  ElMessage.success('标准已新增')
}

/* ============ 自动评价配置 ============ */
const ASSIGN_KEY = 'shsw-water-eval-assign-v1'
const AUTO_KEY = 'shsw-water-eval-auto-v1'

const autoByBody = ref((() => {
  try {
    const raw = localStorage.getItem(AUTO_KEY)
    if (raw != null) return raw === '1'
  } catch (err) { /* 忽略 */ }
  return true
})())

/** 站点 → 评价标准（手动指定） */
const assigns = ref((() => {
  try {
    const raw = localStorage.getItem(ASSIGN_KEY)
    if (raw) return JSON.parse(raw) || {}
  } catch (err) { /* 忽略 */ }
  return {}
})())

function persistAssign() {
  localStorage.setItem(ASSIGN_KEY, JSON.stringify(assigns.value))
  localStorage.setItem(AUTO_KEY, autoByBody.value ? '1' : '0')
}

/** 站点实际生效的标准：手动指定优先，否则按默认规则 */
function stdOf(st) {
  if (assigns.value[st.code]) return assigns.value[st.code]
  if (!autoByBody.value) return 'gb3838'
  return (st.body === '湖泊' || st.body === '水库') ? 'lake' : 'river'
}

const cfgStd = ref('lake')

const countOf = (k) => WQ_STATIONS.filter((s) => stdOf(s) === k).length
const cfgRows = computed(() => WQ_STATIONS.filter((s) => stdOf(s) === cfgStd.value))
const stdName = (k) => (WQ_STANDARDS.find((s) => s.k === k) || {}).n || ''

const assignOpen = ref(false)
const newAssign = reactive({ code: '' })

/** 可加入当前标准的站点（不在此标准下的） */
const stationOptions = computed(() => WQ_STATIONS.filter((s) => stdOf(s) !== cfgStd.value))

function addAssign() {
  const st = WQ_STATIONS.find((s) => s.code === newAssign.code)
  if (!st) { ElMessage.warning('请选择站点'); return }
  assigns.value = { ...assigns.value, [st.code]: cfgStd.value }
  persistAssign()
  assignOpen.value = false
  newAssign.code = ''
  ElMessage.success(`已将「${st.nm}」归入该标准`)
}

function removeAssign(code) {
  const next = { ...assigns.value }
  delete next[code]
  assigns.value = next
  persistAssign()
}

function exportAssign() {
  const head = ['序号', '站点', '行政区', '水体属性', '评价标准', '来源']
  const lines = cfgRows.value.map((s, i) => [
    i + 1, s.nm, s.dist, s.body, stdName(stdOf(s)), assigns.value[s.code] ? '手动指定' : '默认规则'
  ])
  downloadCsv(`自动评价配置_${stdName(cfgStd.value)}.csv`, head, lines)
}
</script>

<style scoped>
.wq-pane { height: 100%; overflow: auto; padding: 12px 0; }
.wq-body { padding: 0 12px; }
.wq-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.wq-note { margin-top: 10px; font-size: 12px; color: #93a4b5; line-height: 1.7; }
.stat-tbl { width: auto; margin: 0 auto; }
.stat-tbl.wide { width: 100%; }
.stat-tbl tr.tot td { background: #f7f9fc; border-top: 2px solid #e4e9f0; }
.q-sep { color: #93a4b5; font-size: 12px; }

/* 评价统计：左图右表 块 */
.stat-blk { margin-top: 12px; }
.sb-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0; align-items: stretch; }
.sb-chart { padding: 8px 12px; border-right: 1px solid #eef2f6; min-width: 0; }
.sb-table { padding: 8px 12px; overflow: auto; display: flex; align-items: center; justify-content: center; }
.sb-table .stat-tbl { width: 100%; }

/* 评价统计：测站数量卡片 */
.stc-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 10px; }
.stc { background: #fff; border: 1px solid var(--bnd); border-radius: 4px; padding: 10px 12px; }
.stc .k { font-size: 12px; color: #7f8a99; display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.stc .v { font-size: 22px; font-weight: 700; color: #17324a; line-height: 1.5; }
.stc .v small { font-size: 12px; font-weight: 400; color: #93a4b5; margin-left: 3px; }
.stc .d { font-size: 11.5px; color: #93a4b5; }
.dotb { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex: none; }
/* 时段统计表 */
.stat2 { table-layout: fixed; }

/* 人工评价（70 列模板）：横向滚动 + 前两列冻结
   ⚠️ 冻结列的 left 偏移必须等于前面列的「实际宽度」，否则会出现白缝 → 这里把两列宽度钉死 */
.mf-ops { margin-left: auto; gap: 4px; }
.manual-wrap { padding: 0; overflow: auto; }
.manual-tbl { font-size: 12px; width: auto; min-width: 100%; }
.manual-tbl th, .manual-tbl td { padding: 5px 8px; white-space: nowrap; }
.manual-tbl th { top: 0; }
.manual-tbl th:nth-child(1), .manual-tbl td:nth-child(1) { width: 56px; min-width: 56px; max-width: 56px; }
.manual-tbl th:nth-child(2), .manual-tbl td:nth-child(2) { width: 128px; min-width: 128px; max-width: 128px; }
.manual-tbl .sticky-1 { position: sticky; left: 0; z-index: 2; background: #fff; }
.manual-tbl .sticky-2 { position: sticky; left: 56px; z-index: 2; background: #fff; box-shadow: 2px 0 4px rgba(20, 45, 70, .06); }
.manual-tbl thead .sticky-1, .manual-tbl thead .sticky-2 { background: #f5f7fa; z-index: 3; }
.manual-tbl td.cls { text-align: center; }

/* 放江影响日历表 */
.pump-bd { padding: 0; overflow: auto; }
.pump-tbl { font-size: 12.5px; }
.pump-tbl th, .pump-tbl td { padding: 4px 2px; }
/* 两级表头：两行都钉死 26px 高，第二行的 sticky 偏移与之相等，才不会露白缝
   （全局 table.dt 默认第二行 top: 36.4px，本表字号更小、行高不同，必须覆盖） */
.pump-tbl thead th {
  height: 26px;
  line-height: 18px;
  padding: 4px 2px;
  box-sizing: border-box;
  vertical-align: middle;
}
.pump-tbl thead tr + tr th { top: 26px; }
.pump-tbl th.day, .pump-tbl td.day { width: 26px; min-width: 26px; text-align: center; padding: 4px 0; }
.pump-tbl td.day.mark { color: #017de4; font-weight: 700; }
.pump-tbl td.content { text-align: left; padding-left: 10px; white-space: nowrap; }
.pump-tbl td.sum { font-weight: 700; color: #35506a; }
.pump-tbl tbody tr.row-first td { border-top: 2px solid #e4e9f0; }
table.dt .nm b { font-weight: 700; }

.btn-line {
  height: 26px;
  padding: 0 10px;
  border: 1px solid #017de4;
  border-radius: 3px;
  background: #fff;
  color: #017de4;
  font-size: 12px;
  cursor: pointer;
  margin-left: 8px;
}
.btn-line:hover { background: #f2f8ff; }
.btn-line.gray { border-color: #d6dfe9; color: #5b6b7b; }
.btn-line.gray:hover { background: #f7f9fb; }

/* 评价标准查阅：左列表 + 右仿 PDF */
.std-pane { display: flex; gap: 0; padding: 0; overflow: hidden; }
.std-side { width: 280px; flex: none; background: #fff; border-right: 1px solid var(--bnd); display: flex; flex-direction: column; padding: 12px; overflow: auto; }
.std-hd { font-size: 13px; font-weight: 700; color: #303133; margin-bottom: 10px; }
.std-item { padding: 9px 10px; border: 1px solid #e8eef5; border-radius: 4px; margin-bottom: 8px; cursor: pointer; background: #fff; }
.std-item:hover { border-color: #017de4; }
.std-item.on { border-color: #017de4; background: #f2f8ff; }
.si-n { display: block; font-size: 12.5px; font-weight: 700; color: #17324a; line-height: 1.5; }
.si-d { display: block; font-size: 11.5px; color: #93a4b5; margin-top: 2px; }
.std-add { margin-top: auto; }
.std-main { flex: 1; min-width: 0; display: flex; flex-direction: column; background: #eef1f5; }
.std-paper { max-width: 720px; margin: 0 auto; }

/* 自动评价配置 */
.auto-rule { display: flex; align-items: center; gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px dashed #e8eef5; }
.auto-rule .ar-t { font-size: 12.5px; color: #35506a; }
.std-note { margin-top: 6px; font-size: 11.5px; color: #93a4b5; line-height: 1.6; }

.cfg-main { flex: 1; min-width: 0; display: flex; flex-direction: column; background: #fff; }
.cfg-body { flex: 1; min-height: 0; overflow: auto; }
.cfg-body table.dt { font-size: 13.5px; }
.src { font-size: 11.5px; padding: 1px 8px; border-radius: 9px; }
.src.auto { background: #f2f4f7; color: #8a94a3; }
.src.manual { background: #eef6fe; color: #017de4; }
.op-none { color: #c0c4cc; }

.dlg-f { display: flex; flex-direction: column; gap: 5px; margin-bottom: 14px; font-size: 12.5px; color: #5b6b7b; }
.dlg-f input, .dlg-f select {
  height: 32px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 13px;
  outline: none;
  width: 100%;
  box-sizing: border-box;
  background: #fff;
}
.dlg-f input:focus, .dlg-f select:focus { border-color: #017de4; }

.wq-badge {
  display: inline-block;
  min-width: 40px;
  text-align: center;
  font-size: 12px;
  line-height: 20px;
  padding: 0 8px;
  border-radius: 10px;
  color: #fff;
}
.wq-badge.sm { min-width: 32px; font-size: 11px; line-height: 18px; padding: 0 6px; }
.wq-badge.c1 { background: #8AE6D2; color: #0F6E5C; }
.wq-badge.c2 { background: #3ED06B; }
.wq-badge.c3 { background: #2E9BE8; }
.wq-badge.c4 { background: #F4D03F; color: #6B5200; }
.wq-badge.c5 { background: #FB7D45; }
.wq-badge.c6 { background: #E8402F; }
</style>
