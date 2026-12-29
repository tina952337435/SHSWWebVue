<template>
  <div class="wcs">
    <!-- ============ 数据审核（日历：每天审核进度） ============ -->
    <div v-show="cur === 'audit'" class="wc-pane audit-pane">
      <div class="cal-bar">
        <div class="io-fld">
          <label>月份</label>
          <input v-model="auditMonth" type="month" class="month-in" />
        </div>
        <div class="cal-sum">
          <span class="cs"><i class="dot full"></i>已完成 <b>{{ monthDoneDays }}</b> 天</span>
          <span class="cs"><i class="dot part"></i>进行中 <b>{{ monthPartDays }}</b> 天</span>
          <span class="cs"><i class="dot none"></i>未开始 <b>{{ monthNoneDays }}</b> 天</span>
        </div>
        <span class="cal-sp"></span>
        <span v-if="monthChecked" class="mc-tag">✓ {{ monthLabelText(auditMonth) }}已校核 <em>{{ monthChecked.at }}</em></span>
        <button class="btn-line" :class="{ gray: monthChecked }" type="button" @click="doMonthCheck">{{ monthChecked ? '撤回校核' : '月校核' }}</button>
      </div>

      <div class="cal-hd">
        <span v-for="w in WEEK" :key="w">{{ w }}</span>
      </div>

      <div class="cal-grid">
        <div
          v-for="(c, i) in auditCells"
          :key="i"
          class="day-card"
          :class="{
            empty: c.blank,
            today: c.today,
            future: c.future,
            done: !c.blank && !c.future && c.pct >= 100,
            part: !c.blank && !c.future && c.pct > 0 && c.pct < 100,
            none: !c.blank && !c.future && c.pct === 0
          }"
          @click="openDay(c)"
        >
          <template v-if="!c.blank">
            <template v-if="c.future">
              <div class="dc-top">
                <span class="day-num plain">{{ c.day }}</span>
                <span class="dc-lb">未到时</span>
              </div>
            </template>
            <template v-else>
              <div class="dc-top">
                <span class="day-num">{{ c.day }}</span>
                <span v-if="c.pct >= 100" class="done-ic" title="已全部审核">✓</span>
              </div>
              <div class="dc-foot">
                <span class="dc-txt">已审 <b>{{ c.audited }}/{{ c.total }}</b></span>
                <span class="pg-mini">
                  <i
                    :style="{ width: c.pct + '%' }"
                    :class="{ full: c.pct >= 100, part: c.pct > 0 && c.pct < 100 }"
                  ></i>
                </span>
              </div>
              <span v-if="c.today" class="today-tag">今天</span>
            </template>
          </template>
        </div>
      </div>
    </div>

    <!-- ============ 数据管理 ============ -->
    <div v-show="cur === 'manage'" class="wc-pane manage-pane">
      <div class="io-cond">
        <div class="io-fld">
          <label>时段</label>
          <input v-model="mStart" type="date" class="dt-in" />
          <span class="dt-sep">至</span>
          <input v-model="mEnd" type="date" class="dt-in" />
        </div>
        <div class="io-fld">
          <label>管理单位</label>
          <select v-model="mUnit" style="width:150px">
            <option value="">全部</option>
            <option v-for="u in UNITS" :key="u" :value="u">{{ u }}</option>
          </select>
        </div>
        <div class="io-fld">
          <label>站点</label>
          <select v-model="mCode" style="width:160px">
            <option value="">全部</option>
            <option v-for="s in WC_STATIONS" :key="s.code" :value="s.code">{{ s.nm }}</option>
          </select>
        </div>
        <div class="io-fld" style="margin-left:auto">
          <button class="btn-line" type="button" @click="importData">导入数据</button>
        </div>
      </div>

      <div class="card">
        <div class="bd">
          <div class="tbl-scroll">
          <table class="dt">
            <thead>
              <tr>
                <th style="width:56px">序号</th>
                <th style="width:104px">日期</th>
                <th>站名</th>
                <th style="width:90px">行政区</th>
                <th style="width:140px">管理单位</th>
                <th style="width:84px">监测类型</th>
                <th style="width:86px">水位(m)</th>
                <th style="width:92px">流量(m³/s)</th>
                <th style="width:86px">雨量(mm)</th>
                <th style="width:96px">泥沙(mg/L)</th>
                <th style="width:92px">土壤湿度(%)</th>
                <th style="width:108px">污染物通量(t)</th>
                <th style="width:84px">状态</th>
                <th style="width:130px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in pagedRows" :key="r.code">
                <td>{{ (managePage - 1) * PAGE + i + 1 }}</td>
                <td>{{ r.dt }}</td>
                <td class="nm"><b>{{ r.nm }}</b><span class="sub">{{ r.code }}</span></td>
                <td>{{ r.dist }}</td>
                <td>{{ r.unit }}</td>
                <td>{{ r.type }}</td>
                <td class="num">{{ r.level }}</td>
                <td class="num">{{ r.flow }}</td>
                <td class="num">{{ r.rain }}</td>
                <td class="num">{{ r.ss }}</td>
                <td class="num">{{ r.soil }}</td>
                <td class="num">{{ r.flux }}</td>
                <td><span class="st-badge" :class="r.status === '校核' ? 'green' : r.status === '审核' ? 'blue' : 'gray'">{{ r.status }}</span></td>
                <td>
                  <button class="btn-line" type="button" @click="editStation(r)">编辑</button>
                  <button class="btn-line gray" type="button" @click="removeStation(r)">删除</button>
                </td>
              </tr>
              <tr v-if="!pagedRows.length">
                <td colspan="14" class="empty">暂无符合条件的站点</td>
              </tr>
            </tbody>
          </table>
          </div>
          <div class="mg-page">
            <span>共 {{ manageRows.length }} 条</span>
            <button class="pg" type="button" :disabled="managePage === 1" @click="managePage--">上一页</button>
            <span>第 {{ managePage }} / {{ managePages }} 页</span>
            <button class="pg" type="button" :disabled="managePage === managePages" @click="managePage++">下一页</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ============ 统计分析：总览对比 → 单站下钻 ============ -->
    <div v-show="cur === 'stats'" class="wc-pane stats-pane">
      <div class="io-cond stats-cond">
        <div class="io-fld">
          <label>统计年份</label>
          <select v-model.number="year" style="width:86px">
            <option v-for="y in YEARS" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>
        <div class="io-fld">
          <label>起始月</label>
          <select v-model.number="startMonth" style="width:76px">
            <option v-for="m in 12" :key="m" :value="m">{{ m }}月</option>
          </select>
        </div>
        <div class="io-fld">
          <label>结束月</label>
          <select v-model.number="endMonth" style="width:76px">
            <option v-for="m in 12" :key="m" :value="m">{{ m }}月</option>
          </select>
        </div>
        <div class="io-fld">
          <label>水质指标</label>
          <select v-model="indicator" style="width:166px">
            <option v-for="ind in WC_INDICATORS" :key="ind.key" :value="ind.key">{{ ind.name }}</option>
          </select>
        </div>
        <div class="io-fld">
          <label>汇总视角</label>
          <select v-model="view" style="width:110px">
            <option value="station">按水保站</option>
            <option value="district">按行政区</option>
          </select>
        </div>
        <span class="cond-tip">红色柱为该时段通量最高{{ view === 'station' ? '站' : '区' }}，点击柱图可下钻单站</span>
      </div>

      <div class="io-stats">
        <div class="io-stat"><div class="st-l">{{ curIndicator.name }}通量合计</div><div class="st-v">{{ ovKpi.totalFlux }}<span class="st-u">t</span></div></div>
        <div class="io-stat"><div class="st-l">{{ view === 'station' ? '站均' : '区均' }}雨量</div><div class="st-v">{{ ovKpi.avgRain }}<span class="st-u">mm</span></div></div>
        <div class="io-stat"><div class="st-l">泵站放江量合计</div><div class="st-v">{{ ovKpi.totalPump }}<span class="st-u">万m³</span></div></div>
        <div class="io-stat"><div class="st-l">通量最高{{ view === 'station' ? '站' : '区' }}</div><div class="st-v st-name">{{ ovKpi.topNm }}</div><div class="st-d">{{ ovKpi.topFlux }} t · {{ ovKpi.topDist }}</div></div>
        <div class="io-stat"><div class="st-l">通量~雨量相关 r</div><div class="st-v">{{ ovKpi.corrRain }}</div></div>
        <div class="io-stat"><div class="st-l">通量~放江相关 r</div><div class="st-v">{{ ovKpi.corrPump }}</div></div>
      </div>

      <div class="card ov-card">
        <div class="hd">总览：各{{ view === 'station' ? '水保站' : '行政区' }}雨量 · {{ curIndicator.name }}通量 · 泵站放江量（{{ year }}年 {{ startMonth }}–{{ endMonth }}月）<span class="tag">通量(t) · 雨量(mm) · 放江量(万m³)</span></div>
        <div class="bd"><BarChart :option="overviewOption" :height="300" @pick="pickOverview" /></div>
      </div>

      <div class="sec-hd">单站关联分析 <span>当前：{{ curSt.nm }}（{{ curSt.dist }}） · 关联{{ rainSt.nm }} / {{ pumpSt.nm }}</span></div>
      <div class="io-cond stats-cond">
        <div class="io-fld">
          <label>水保站</label>
          <select v-model="code" style="width:150px">
            <option v-for="s in WC_STATIONS" :key="s.code" :value="s.code">{{ s.nm }}</option>
          </select>
        </div>
        <div class="io-fld">
          <label>关联月份</label>
          <select v-model.number="month" style="width:76px">
            <option v-for="m in 12" :key="m" :value="m">{{ m }}月</option>
          </select>
        </div>
        <div class="io-fld">
          <label>统计粒度</label>
          <select v-model="gran" style="width:80px">
            <option value="month">逐月</option>
            <option value="quarter">逐季</option>
          </select>
        </div>
        <div class="io-fld">
          <label>关联雨量站</label>
          <select v-model="rainCode" style="width:186px">
            <option value="AUTO">自动关联最近（{{ nearRain[0].nm }}）</option>
            <option v-for="r in nearRain" :key="r.code" :value="r.code">{{ r.nm }} · {{ r.distance }}km</option>
          </select>
        </div>
        <div class="io-fld">
          <label>关联泵站</label>
          <select v-model="pumpCode" style="width:186px">
            <option value="AUTO">自动关联（{{ defaultPump.nm }}）</option>
            <option v-for="p in pumpOpts" :key="p.code" :value="p.code">{{ p.nm }} · {{ p.river }}</option>
          </select>
        </div>
        <div class="io-fld">
          <label>监测项目</label>
          <select v-model="metric" style="width:146px">
            <option v-for="m in METRICS" :key="m.key" :value="m.key">{{ m.name }}</option>
          </select>
        </div>
      </div>

      <div class="wc-grid">
        <div class="card">
          <div class="hd">{{ curIndicator.name }}通量统计与关联雨量（{{ gran === 'month' ? '逐月' : '逐季' }}）<span class="tag">{{ curIndicator.name }} · 雨量</span></div>
          <div class="bd"><BarChart :option="fluxOption" :height="260" /></div>
        </div>
        <div class="card">
          <div class="hd">监测项目与降雨关联曲线（暴雨过程 · 24h）<span class="tag">滞后1~2h · r={{ kpi.corrEvent }}</span></div>
          <div class="bd"><BarChart :option="rainOption" :height="260" /></div>
        </div>
        <div class="card">
          <div class="hd">日放江量 × {{ curIndicator.name }}通量关联分析（{{ year }}-{{ pad(month) }}逐日）<span class="tag">{{ pumpSt.nm }} · r={{ kpi.corrDailyPump }}</span></div>
          <div class="bd"><BarChart :option="dailyOption" :height="270" /></div>
        </div>
        <div class="card">
          <div class="hd">放江量—{{ curIndicator.name }}通量关联散点（气泡 = 日雨量）<span class="tag">放江日 {{ kpi.pumpDays }} 天</span></div>
          <div class="bd"><BarChart :option="scatterOption" :height="270" /></div>
        </div>
      </div>
      <div class="wc-note">
        <b>统计口径与关联说明：</b>分指标污染物通量（t）= 流量(m³/s) × 该指标浓度(mg/L) × 时段秒数 × 10⁻⁶；总览按各站自动关联的最近雨量站与片区排涝泵站汇总，单站下钻可调整关联雨量站和泵站。
        当前为演示数据，关联站点映射、放江量接口与通量计算口径待水保专题库调研后按实测数据替换。
      </div>
    </div>

    <!-- 月校核报表弹窗 -->
    <div v-if="mcDlg.open" class="pop-mask" @click.self="mcDlg.open = false">
      <div class="pop pop-wide">
        <div class="pop-hd">
          <div class="pop-title"><b>月校核报表</b><span>{{ monthLabelText(auditMonth) }}</span></div>
          <button class="pop-x" type="button" title="关闭" @click="mcDlg.open = false">×</button>
        </div>
        <div class="pop-body">
          <div class="mc-stats">
            <div class="mc-stat"><span>水保站数</span><b>{{ reportRows.length }}</b></div>
            <div class="mc-stat"><span>应审天数</span><b>{{ reportDays }}</b></div>
            <div class="mc-stat"><span>应审记录</span><b>{{ reportTotal }}</b></div>
            <div class="mc-stat"><span>已审核</span><b class="blue">{{ reportAudited }}</b></div>
            <div class="mc-stat"><span>完成率</span><b class="blue">{{ reportRate }}%</b></div>
          </div>
          <div class="tbl-scroll">
          <table class="dt">
            <thead>
              <tr>
                <th style="width:56px">序号</th>
                <th>站名</th>
                <th style="width:96px">行政区</th>
                <th style="width:150px">管理单位</th>
                <th style="width:100px">已审天数</th>
                <th style="width:90px">完成率</th>
                <th style="width:88px">审核状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in reportRows" :key="r.code">
                <td>{{ i + 1 }}</td>
                <td class="nm"><b>{{ r.nm }}</b><span class="sub">{{ r.code }}</span></td>
                <td>{{ r.dist }}</td>
                <td>{{ r.unit }}</td>
                <td class="num">{{ r.audited }} / {{ r.total }}</td>
                <td class="num">{{ r.pct }}%</td>
                <td><span class="st-badge" :class="r.status === '校核' ? 'green' : r.status === '审核' ? 'blue' : 'gray'">{{ r.status }}</span></td>
              </tr>
            </tbody>
          </table>
          </div>
        </div>
        <div class="pop-foot">
          <button class="pop-btn gray" type="button" @click="mcDlg.open = false">取消</button>
          <button v-if="monthChecked" class="pop-btn gray" type="button" @click="revokeMonthCheck">撤回校核</button>
          <button v-if="!monthChecked" class="pop-btn primary" type="button" @click="confirmMonthCheck">确认校核</button>
        </div>
      </div>
    </div>

    <!-- 某日审核详情弹窗：选站点 → 看该站当月每日数据 -->
    <div v-if="dayDlg.open" class="pop-mask" @click.self="dayDlg.open = false">
      <div class="pop pop-wide">
        <div class="pop-hd">
          <div class="pop-title"><b>数据审核</b><span>{{ dayDlg.date }} · 已审 {{ dayAudited }}/{{ dayTotalDays }} 天</span></div>
          <button class="pop-x" type="button" title="关闭" @click="dayDlg.open = false">×</button>
        </div>
        <div class="pop-body">
          <div class="day-bar">
            <label>站点</label>
            <select v-model="dayDlg.code" class="day-sel">
              <option v-for="s in WC_STATIONS" :key="s.code" :value="s.code">{{ s.nm }}（{{ s.code }}）</option>
            </select>
            <span class="day-month">{{ monthLabel }}</span>
            <span class="cal-sp"></span>
            <button class="btn-line" type="button" @click="batchDay('已审核')">批量通过</button>
            <button class="btn-line gray" type="button" @click="batchDay('已退回')">批量退回</button>
          </div>
          <div class="tbl-scroll">
          <table class="dt">
            <thead>
              <tr>
                <th style="width:110px">日期</th>
                <th style="width:78px">水位(m)</th>
                <th style="width:84px">流量(m³/s)</th>
                <th style="width:78px">雨量(mm)</th>
                <th style="width:84px">泥沙(mg/L)</th>
                <th style="width:86px">土壤湿度(%)</th>
                <th style="width:92px">污染物通量(t)</th>
                <th style="width:76px">审核状态</th>
                <th style="width:140px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in dayRows" :key="row.ds" :class="{ 'day-hl': row.ds === dayDlg.date, 'day-fut': row.future }">
                <td class="day-ds">{{ row.ds }}</td>
                <template v-if="row.future">
                  <td class="day-fut-txt" colspan="8">未到时</td>
                </template>
                <template v-else>
                  <td><input v-model.number="row.rec.level" type="number" step="any" class="cell-in" @change="markModified(row.rec, '水位', row.ds)" /></td>
                  <td><input v-model.number="row.rec.flow" type="number" step="any" class="cell-in" @change="markModified(row.rec, '流量', row.ds)" /></td>
                  <td><input v-model.number="row.rec.rain" type="number" step="any" class="cell-in" @change="markModified(row.rec, '雨量', row.ds)" /></td>
                  <td><input v-model.number="row.rec.ss" type="number" step="any" class="cell-in" @change="markModified(row.rec, '泥沙', row.ds)" /></td>
                  <td><input v-model.number="row.rec.soil" type="number" step="any" class="cell-in" @change="markModified(row.rec, '土壤湿度', row.ds)" /></td>
                  <td><input v-model.number="row.rec.flux" type="number" step="any" class="cell-in" @change="markModified(row.rec, '污染物通量', row.ds)" /></td>
                  <td><span class="st-badge" :class="stKey(row.rec.status)">{{ row.rec.status }}</span></td>
                  <td>
                    <button class="btn-line" type="button" @click="setStatus(row.rec, '已审核')">通过</button>
                    <button class="btn-line gray" type="button" @click="reject(row.rec)">退回</button>
                    <button class="btn-line gray" type="button" @click="openLog(row.rec, row.ds)">日志</button>
                  </td>
                </template>
              </tr>
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </div>

    <!-- 审核日志弹窗（统一弹窗样式） -->
    <div v-if="logDlg.open" class="pop-mask" @click.self="logDlg.open = false">
      <div class="pop">
        <div class="pop-hd">
          <div class="pop-title"><b>审核日志</b><span>{{ logDlg.title }}</span></div>
          <button class="pop-x" type="button" title="关闭" @click="logDlg.open = false">×</button>
        </div>
        <div class="pop-body">
          <div v-if="!logDlg.rows.length" class="log-empty">暂无操作记录</div>
          <div v-for="(l, i) in logDlg.rows" :key="i" class="log-item">
            <span class="log-dot"></span>
            <span class="log-t">{{ l.t }}</span>
            <span class="log-a">{{ l.a }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editDlg.open" class="pop-mask" @click.self="editDlg.open = false">
      <div class="pop">
        <div class="pop-hd">
          <div class="pop-title"><b>{{ editDlg.isNew ? '新增站点' : '编辑站点' }}</b></div>
          <button class="pop-x" type="button" title="关闭" @click="editDlg.open = false">×</button>
        </div>
        <div class="pop-body">
          <div class="cfg-row"><label>站名</label><input v-model="editDlg.form.nm" type="text" /></div>
          <div class="cfg-row"><label>行政区</label><input v-model="editDlg.form.dist" type="text" /></div>
          <div class="cfg-row"><label>管理单位</label>
            <select v-model="editDlg.form.unit">
              <option v-for="u in UNITS" :key="u" :value="u">{{ u }}</option>
            </select>
          </div>
          <div class="cfg-row"><label>监测类型</label>
            <select v-model="editDlg.form.type">
              <option value="自动监测">自动监测</option>
              <option value="人工调查">人工调查</option>
            </select>
          </div>
          <div class="cfg-row"><label>水位</label><input v-model.number="editDlg.form.level" type="number" step="any" /></div>
          <div class="cfg-row"><label>流量</label><input v-model.number="editDlg.form.flow" type="number" step="any" /></div>
          <div class="cfg-row"><label>雨量</label><input v-model.number="editDlg.form.rain" type="number" step="any" /></div>
          <div class="cfg-row"><label>泥沙</label><input v-model.number="editDlg.form.ss" type="number" step="any" /></div>
          <div class="cfg-row"><label>土壤湿度</label><input v-model.number="editDlg.form.soil" type="number" step="any" /></div>
          <div class="cfg-row"><label>污染物通量</label><input v-model.number="editDlg.form.flux" type="number" step="any" /></div>
        </div>
        <div class="pop-foot">
          <button class="pop-btn gray" type="button" @click="editDlg.open = false">取消</button>
          <button class="pop-btn primary" type="button" @click="saveStation">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import BarChart from '@/components/BarChart.vue'
import {
  WC_STATIONS, WC_PUMP_STATIONS, WC_INDICATORS, wcNearRainStations, wcPumpOf,
  wcDailySeries, wcMonthlyCorr, wcStationSummary, wcRainEvent, wcCorr
} from '@/data/waterConservation'

const route = useRoute()
const ROUTE_TAB = { cszbsh: 'audit', cszbgl: 'manage', cszbtj: 'stats' }
const cur = computed(() => ROUTE_TAB[route.meta.sub] || 'audit')

const YEARS = [2024, 2025, 2026]
const WEEK = ['一', '二', '三', '四', '五', '六', '日']

function pad(n) { return String(n).padStart(2, '0') }
function now() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
function curMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/* ============ 基础记录（数据管理 / 统计分析用） ============ */
function hstr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return Math.abs(h)
}
const r1 = (v) => Math.round(v * 10) / 10
const r2 = (v) => Math.round(v * 100) / 100
const r3 = (v) => Math.round(v * 1000) / 1000

/** 水保站六项监测指标：水位、流量、雨量、泥沙、土壤湿度、污染物通量（确定性生成） */
function genMetrics(h, i = 0) {
  return {
    level: r2(2.2 + ((h % 100) + i) * 0.012),
    flow: r2(0.8 + ((h % 100) + i * 3) * 0.03),
    rain: r2(((h >> 3) % 100) * 0.6),
    ss: r2(25 + (h % 80)),
    soil: r2(12 + (h % 30)),
    flux: r2(0.6 + ((h >> 5) % 100) * 0.06)
  }
}

const PERIODS = ['2026-10', '2026-11', '2026-12']
const UNITS = [...new Set(WC_STATIONS.map((s) => s.unit))]
const PAGE = 10

function initRecords() {
  return WC_STATIONS.map((s, i) => {
    const h = hstr(s.code)
    const st = ['未审核', '审核', '校核'][i % 3]
    const ym = PERIODS[i % PERIODS.length]
    return {
      code: s.code, nm: s.nm, dist: s.dist, unit: s.unit, type: s.type, online: s.status === '在线',
      dt: `${ym}-${pad(3 + ((h >> 4) % 25))}`,
      ...genMetrics(h, 0),
      status: st,
      log: []
    }
  })
}

const records = ref(initRecords())

/* ============ 数据管理：筛选 + 分页 ============ */
const mStart = ref('')
const mEnd = ref('')
const mUnit = ref('')
const mCode = ref('')
const managePage = ref(1)
const manageRows = computed(() => records.value.filter((r) =>
  (!mStart.value || r.dt >= mStart.value) &&
  (!mEnd.value || r.dt <= mEnd.value) &&
  (!mUnit.value || r.unit === mUnit.value) &&
  (!mCode.value || r.code === mCode.value)
))
const managePages = computed(() => Math.max(1, Math.ceil(manageRows.value.length / PAGE)))
const pagedRows = computed(() => manageRows.value.slice((managePage.value - 1) * PAGE, managePage.value * PAGE))
watch([mStart, mEnd, mUnit, mCode], () => { managePage.value = 1 })
watch(manageRows, () => {
  if (managePage.value > managePages.value) managePage.value = managePages.value
})

/* ============ 数据审核（日历） ============ */
const auditMonth = ref(curMonth())
/** 月校核记录：month -> { at } */
const monthCheck = reactive({})
const monthChecked = computed(() => monthCheck[auditMonth.value] || null)
function monthLabelText(m) {
  const mm = /^(\d{4})-(\d{2})$/.exec(m || '')
  return mm ? `${mm[1]}年${Number(mm[2])}月` : ''
}
/* 月校核：先弹报表，确认后记录已校核 */
const mcDlg = reactive({ open: false })
function doMonthCheck() { mcDlg.open = true }

/** 月校核报表：各站当月已审天数 / 完成率 / 状态 */
const reportRows = computed(() => {
  const m = /^(\d{4})-(\d{2})$/.exec(auditMonth.value || '')
  if (!m) return []
  const y = Number(m[1])
  const mo = Number(m[2])
  const dim = new Date(y, mo, 0).getDate()
  const today = todayStr()
  const days = []
  for (let d = 1; d <= dim; d++) {
    const ds = `${y}-${pad(mo)}-${pad(d)}`
    if (ds <= today) days.push(ds)
  }
  return WC_STATIONS.map((s) => {
    let audited = 0
    days.forEach((ds) => {
      const rec = ensureDay(ds).records.find((r) => r.code === s.code)
      if (rec && rec.status === '已审核') audited += 1
    })
    const total = days.length
    const pct = total ? Math.round((audited / total) * 100) : 0
    return {
      code: s.code, nm: s.nm, dist: s.dist, unit: s.unit,
      audited, total, pct,
      status: pct >= 100 ? '校核' : pct > 0 ? '审核' : '未审核'
    }
  })
})
const reportDays = computed(() => (reportRows.value[0] ? reportRows.value[0].total : 0))
const reportTotal = computed(() => reportRows.value.reduce((a, r) => a + r.total, 0))
const reportAudited = computed(() => reportRows.value.reduce((a, r) => a + r.audited, 0))
const reportRate = computed(() => (reportTotal.value ? Math.round((reportAudited.value / reportTotal.value) * 1000) / 10 : 0))

function confirmMonthCheck() {
  const m = auditMonth.value
  monthCheck[m] = { at: now() }
  mcDlg.open = false
  ElMessage.success(`${monthLabelText(m)} 月校核完成`)
}
function revokeMonthCheck() {
  const m = auditMonth.value
  ElMessageBox.confirm(`确定撤回 ${monthLabelText(m)} 的月校核吗？`, '撤回校核', { confirmButtonText: '撤回', cancelButtonText: '取消' })
    .then(() => {
      delete monthCheck[m]
      mcDlg.open = false
      ElMessage.success('已撤回月校核')
    }).catch(() => {})
}

/** 每日的站点审核记录：date -> records[]（按日期确定性生成，会话内可修改） */
const dayStore = reactive({})

function ensureDay(ds) {
  if (dayStore[ds]) return dayStore[ds]
  const h0 = hstr(ds)
  const n = WC_STATIONS.length
  const isFuture = ds > todayStr()
  const isToday = ds === todayStr()
  // 当天：已审 40%~84%；过去：已审 45%~100%
  const ratio = isToday ? 40 + (h0 % 45) : 45 + (h0 % 56)
  const audCount = isFuture ? 0 : Math.round((n * ratio) / 100)
  // 当天哪些站已审（确定性排序取前 audCount 个）
  const order = WC_STATIONS
    .map((_, i) => ({ i, k: (i * 37 + h0) % 97 }))
    .sort((a, b) => a.k - b.k)
    .slice(0, audCount)
    .map((o) => o.i)
  const auditedSet = new Set(order)

  const list = WC_STATIONS.map((s, i) => {
    const h = hstr(ds + s.code)
    return {
      code: s.code, nm: s.nm, dist: s.dist, type: s.type,
      ...genMetrics(h, i),
      status: isFuture ? '未到时' : (auditedSet.has(i) ? '已审核' : '待审核'),
      log: []
    }
  })
  dayStore[ds] = { records: list }
  return dayStore[ds]
}

/** 日历格子：周一为首列 */
const auditCells = computed(() => {
  const m = /^(\d{4})-(\d{2})$/.exec(auditMonth.value || '')
  const out = []
  if (!m) return out
  const y = Number(m[1])
  const mo = Number(m[2])
  const dim = new Date(y, mo, 0).getDate()
  const lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7
  const today = todayStr()

  for (let i = 0; i < lead; i++) out.push({ blank: true })

  for (let d = 1; d <= dim; d++) {
    const ds = `${y}-${pad(mo)}-${pad(d)}`
    const isFuture = ds > today
    const day = ensureDay(ds)
    const total = day.records.length
    const audited = day.records.filter((r) => r.status === '已审核').length
    const pct = total ? Math.round((audited / total) * 100) : 0
    out.push({
      blank: false,
      day: d,
      date: ds,
      today: ds === today,
      future: isFuture,
      total,
      audited,
      pct
    })
  }

  const rest = out.length % 7 === 0 ? 0 : 7 - (out.length % 7)
  for (let i = 0; i < rest; i++) out.push({ blank: true })
  return out
})

const monthDays = computed(() => auditCells.value.filter((c) => !c.blank && !c.future))
const monthDoneDays = computed(() => monthDays.value.filter((c) => c.pct >= 100).length)
const monthPartDays = computed(() => monthDays.value.filter((c) => c.pct > 0 && c.pct < 100).length)
const monthNoneDays = computed(() => monthDays.value.filter((c) => c.pct === 0).length)

/* 点某天 → 打开审核详情弹窗：选站点，看该站当月每日数据 */
const dayDlg = reactive({ open: false, date: '', code: '' })
function openDay(c) {
  if (c.blank || c.future) return
  dayDlg.open = true
  dayDlg.date = c.date
  dayDlg.code = WC_STATIONS[0] ? WC_STATIONS[0].code : ''
}

/** 当月逐日数据（当前选中站点） */
const dayRows = computed(() => {
  const m = /^(\d{4})-(\d{2})/.exec(dayDlg.date || '')
  if (!m) return []
  const y = Number(m[1])
  const mo = Number(m[2])
  const dim = new Date(y, mo, 0).getDate()
  const today = todayStr()
  const out = []
  for (let d = 1; d <= dim; d++) {
    const ds = `${y}-${pad(mo)}-${pad(d)}`
    const future = ds > today
    const rec = ensureDay(ds).records.find((r) => r.code === dayDlg.code)
    out.push({ ds, day: d, future, rec })
  }
  return out
})

const monthLabel = computed(() => {
  const m = /^(\d{4})-(\d{2})/.exec(dayDlg.date || '')
  return m ? `${m[1]}年${Number(m[2])}月` : ''
})
const dayTotalDays = computed(() => dayRows.value.filter((r) => !r.future).length)
const dayAudited = computed(() => dayRows.value.filter((r) => !r.future && r.rec && r.rec.status === '已审核').length)

function stKey(s) { return { 待审核: 'blue', 已审核: 'green', 已退回: 'purple' }[s] || 'gray' }

function markModified(r, field, ds) {
  r.log.push({ t: now(), d: ds, a: `修改${field}` })
}
function setStatus(r, status) {
  r.status = status
  r.log.push({ t: now(), a: status === '已审核' ? '审核通过' : '审核退回' })
  ElMessage.success(`已${status === '已审核' ? '通过' : '退回'}`)
}
function reject(r) {
  ElMessageBox.prompt('请填写退回原因', '退回数据', { confirmButtonText: '确定', cancelButtonText: '取消' })
    .then(({ value }) => {
      r.status = '已退回'
      r.log.push({ t: now(), a: `退回：${value || '未填写原因'}` })
    }).catch(() => {})
}
function batchDay(status) {
  const list = dayRows.value.filter((r) => !r.future && r.rec && r.rec.status !== status)
  if (!list.length) { ElMessage.info('没有需要处理的日期'); return }
  list.forEach(({ rec }) => { rec.status = status; rec.log.push({ t: now(), a: status === '已审核' ? '批量通过' : '批量退回' }) })
  ElMessage.success(`已批量${status === '已审核' ? '通过' : '退回'} ${list.length} 天`)
}

/* ============ 数据管理 ============ */
function importData() { ElMessage.success('已导入水保监测数据（自动监测 + 人工调查）') }

const editDlg = reactive({ open: false, isNew: false, form: {} })
function addStation() {
  editDlg.open = true
  editDlg.isNew = true
  editDlg.form = { nm: '', dist: '', unit: '市水文总站', type: '自动监测', level: 3.2, flow: 1.2, rain: 10, ss: 40, soil: 18, flux: 2.4, online: true }
}
function editStation(r) {
  editDlg.open = true
  editDlg.isNew = false
  editDlg.form = { code: r.code, nm: r.nm, dist: r.dist, unit: r.unit, type: r.type, level: r.level, flow: r.flow, rain: r.rain, ss: r.ss, soil: r.soil, flux: r.flux }
}
function saveStation() {
  const f = editDlg.form
  if (!f.nm) { ElMessage.warning('请填写站名'); return }
  if (editDlg.isNew) {
    records.value.push({
      code: 'SB' + String(records.value.length + 1).padStart(4, '0'),
      nm: f.nm, dist: f.dist, unit: f.unit || '市水文总站', type: f.type, online: true,
      dt: todayStr(),
      level: f.level, flow: f.flow, rain: f.rain, ss: f.ss, soil: f.soil, flux: f.flux,
      status: '未审核', log: [{ t: now(), a: '新增站点' }]
    })
  } else {
    const r = records.value.find((x) => x.code === f.code)
    if (r) Object.assign(r, f)
  }
  editDlg.open = false
  ElMessage.success('已保存')
}
function removeStation(r) {
  ElMessageBox.confirm(`确定删除「${r.nm}」吗？`, '删除确认', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    .then(() => {
      records.value = records.value.filter((x) => x.code !== r.code)
      ElMessage.success('已删除')
    }).catch(() => {})
}

/* ============ 审核日志 ============ */
const logDlg = reactive({ open: false, title: '', rows: [] })
function openLog(r, ds) {
  logDlg.open = true
  logDlg.title = `${ds || dayDlg.date} · ${r.nm} · ${r.code}`
  logDlg.rows = r.log || []
}

/* ============ 统计分析（总览对比 → 单站下钻） ============ */
const METRICS = [
  ...WC_INDICATORS.map((ind) => ({ key: `conc_${ind.key}`, name: `${ind.name}浓度`, unit: ind.unit, color: '#7b8cff' })),
  { key: 'flow', name: '流量', unit: 'm³/s', color: '#7b8cff' },
  { key: 'soil', name: '土壤湿度', unit: '%', color: '#7b8cff' },
  { key: 'level', name: '水位', unit: 'm', color: '#7b8cff' },
  { key: 'flux', name: '小时通量', unit: 't/h', color: '#7b8cff' }
]
const code = ref(WC_STATIONS[0] ? WC_STATIONS[0].code : '')
const year = ref(2026)
const startMonth = ref(1)
const endMonth = ref(12)
const indicator = ref('ss')
const view = ref('station')
const month = ref(12)
const gran = ref('month')
const rainCode = ref('AUTO')
const pumpCode = ref('AUTO')
const metric = ref('conc_ss')

watch(startMonth, (v) => { if (v > endMonth.value) endMonth.value = v })
watch(endMonth, (v) => { if (v < startMonth.value) startMonth.value = v })
watch(indicator, (v) => { metric.value = `conc_${v}` })

const curIndicator = computed(() => WC_INDICATORS.find((i) => i.key === indicator.value) || WC_INDICATORS[0])
const fluxKey = computed(() => `flux_${curIndicator.value.key}`)
const concKey = computed(() => `conc_${curIndicator.value.key}`)
const curSt = computed(() => WC_STATIONS.find((s) => s.code === code.value) || WC_STATIONS[0])
const nearRain = computed(() => wcNearRainStations(curSt.value, 3))
const defaultPump = computed(() => wcPumpOf(curSt.value))
const pumpOpts = computed(() => WC_PUMP_STATIONS.filter((p) => p.dist === curSt.value.dist))
const rainSt = computed(() => nearRain.value.find((r) => r.code === rainCode.value) || nearRain.value[0])
const pumpSt = computed(() => WC_PUMP_STATIONS.find((p) => p.code === pumpCode.value) || defaultPump.value)
const curMetric = computed(() => METRICS.find((m) => m.key === metric.value) || METRICS[0])

/** 总览行：按站 12 行 / 按行政区 6 行 */
const ovRows = computed(() => {
  const rows = wcStationSummary(year.value, startMonth.value, endMonth.value, indicator.value)
  if (view.value === 'station') return rows
  const map = new Map()
  rows.forEach((r) => {
    if (!map.has(r.dist)) {
      map.set(r.dist, { dist: r.dist, nm: r.dist, flux: 0, rain: 0, pump: 0, count: 0, topNm: '', topFlux: -1, topCode: '' })
    }
    const d = map.get(r.dist)
    d.flux += r.flux; d.rain += r.rain; d.pump += r.pump; d.count++
    if (r.flux > d.topFlux) { d.topFlux = r.flux; d.topNm = r.nm; d.topCode = r.code }
  })
  return [...map.values()].map((d) => ({ ...d, flux: r2(d.flux), rain: r1(d.rain), pump: r1(d.pump) }))
})
const ovKpi = computed(() => {
  const rows = ovRows.value
  const max = rows.slice().sort((a, b) => b.flux - a.flux)[0] || { nm: '—', dist: '', flux: 0 }
  return {
    totalFlux: r2(rows.reduce((a, r) => a + r.flux, 0)),
    avgRain: rows.length ? r1(rows.reduce((a, r) => a + r.rain, 0) / rows.length) : 0,
    totalPump: r1(rows.reduce((a, r) => a + r.pump, 0)),
    topNm: max.nm,
    topDist: view.value === 'station' ? max.dist : `主要贡献站：${max.topNm || '—'}`,
    topFlux: max.flux,
    corrRain: wcCorr(rows, 'flux', 'rain'),
    corrPump: wcCorr(rows, 'flux', 'pump')
  }
})

function pickOverview(p) {
  if (!p || p.componentType !== 'series') return
  const r = ovRows.value[p.dataIndex]
  if (!r) return
  if (view.value === 'district') { view.value = 'station'; if (r.topCode) code.value = r.topCode }
  else if (r.code) code.value = r.code
}

const axisCommon = { axisLine: { show: false }, axisTick: { show: false }, axisLabel: { fontSize: 10, color: '#606266' } }
const titleStyle = { fontSize: 10, color: '#8a9aab' }
const legendStyle = { top: 0, right: 6, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { fontSize: 11, color: '#606266' } }

/** 总览图：全站雨量 · 分指标通量 · 泵站放江量对比 */
const overviewOption = computed(() => {
  const rows = ovRows.value
  const maxFlux = Math.max(...rows.map((r) => r.flux), 0)
  const isStation = view.value === 'station'
  const ind = curIndicator.value
  return {
    grid: { left: 58, right: 78, top: 36, bottom: isStation ? 52 : 36 },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const r = rows[ps[0].dataIndex]
        const head = isStation ? `${r.nm}（${r.dist}）` : `${r.dist}（${r.count} 站）`
        const detail = isStation
          ? `关联雨量站：${r.rainSt}<br/>关联泵站：${r.pumpSt}（${r.river}）<br/>${ind.name}浓度均值：${r.conc} ${ind.unit}<br/>降雨日 ${r.rainDays} 天 · 放江日 ${r.pumpDays} 天`
          : `主要贡献站：${r.topNm}（${r.topFlux} t）`
        return `${head}<br/>${ind.name}通量：<b>${r.flux}</b> t<br/>雨量合计：<b>${r.rain}</b> mm<br/>泵站放江量合计：<b>${r.pump}</b> 万m³<br/>${detail}`
      }
    },
    legend: legendStyle,
    xAxis: {
      type: 'category',
      data: rows.map((r) => (isStation ? `${r.nm}\n${r.dist}` : r.dist)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { fontSize: 10, color: '#606266', interval: 0, lineHeight: 14 }
    },
    yAxis: [
      { type: 'value', name: '通量（t）', nameTextStyle: titleStyle, ...axisCommon, splitLine: { lineStyle: { color: '#f0f2f5' } } },
      { type: 'value', name: '雨量（mm）', nameTextStyle: titleStyle, ...axisCommon, splitLine: { show: false } },
      { type: 'value', name: '放江(万m³)', offset: 42, nameTextStyle: titleStyle, ...axisCommon, splitLine: { show: false } }
    ],
    series: [
      {
        name: `${ind.name}通量`, type: 'bar', barMaxWidth: 30, data: rows.map((r) => r.flux),
        itemStyle: { borderRadius: [2, 2, 0, 0], color: (p) => (p.value > 0 && p.value === maxFlux ? '#e34d59' : '#017de4') },
        markPoint: rows.length ? { symbol: 'pin', symbolSize: 34, label: { fontSize: 10, formatter: '最高' }, data: [{ type: 'max', name: '最高' }], itemStyle: { color: '#e34d59' } } : undefined
      },
      { name: '关联雨量', type: 'line', yAxisIndex: 1, smooth: true, symbol: 'circle', symbolSize: 6, data: rows.map((r) => r.rain), lineStyle: { color: '#16b8b0', width: 2 }, itemStyle: { color: '#16b8b0' } },
      { name: '泵站放江量合计', type: 'line', yAxisIndex: 2, smooth: true, symbol: 'circle', symbolSize: 6, data: rows.map((r) => r.pump), lineStyle: { color: '#f59e0b', width: 2 }, itemStyle: { color: '#f59e0b' } }
    ]
  }
})

const monthly = computed(() => wcMonthlyCorr(curSt.value, year.value, rainSt.value, pumpSt.value))
const statRows = computed(() => {
  const fk = fluxKey.value
  const ck = concKey.value
  if (gran.value === 'month') return monthly.value
  return [0, 1, 2, 3].map((q) => {
    const ms = monthly.value.slice(q * 3, q * 3 + 3)
    const sum = (k) => r1(ms.reduce((a, r) => a + r[k], 0))
    return {
      label: `第${q + 1}季度`, [fk]: sum(fk), rain: sum('rain'), pump: sum('pump'),
      [ck]: r3(ms.reduce((a, r) => a + r[ck], 0) / 3),
      rainDays: sum('rainDays'), pumpDays: sum('pumpDays')
    }
  })
})
const daily = computed(() => wcDailySeries(curSt.value, year.value, month.value, rainSt.value, pumpSt.value))
const event = computed(() => wcRainEvent(curSt.value, rainSt.value))
const kpi = computed(() => ({
  corrEvent: wcCorr(event.value, 'rain', curMetric.value.key),
  corrDailyPump: wcCorr(daily.value, fluxKey.value, 'pump'),
  pumpDays: daily.value.filter((d) => d.isPump).length
}))

/** 单站图1：选定指标通量统计（月/季）叠加关联雨量站雨量 */
const fluxOption = computed(() => {
  const list = statRows.value
  const fk = fluxKey.value
  const ck = concKey.value
  const ind = curIndicator.value
  return {
    grid: { left: 54, right: 52, top: 32, bottom: 30 },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const r = list[ps[0].dataIndex]
        return `${r.label}<br/>${ind.name}通量：<b>${r[fk]}</b> t<br/>关联雨量：${r.rain} mm（${r.rainDays} 个降雨日）<br/>泵站放江量合计：${r.pump} 万m³（${r.pumpDays} 个放江日）<br/>${ind.name}浓度均值：${r[ck]} ${ind.unit}`
      }
    },
    legend: legendStyle,
    xAxis: { type: 'category', data: list.map((r) => r.label), axisTick: { show: false }, axisLine: { lineStyle: { color: '#dcdfe6' } }, axisLabel: { fontSize: 11, color: '#606266' } },
    yAxis: [
      { type: 'value', name: '通量（t）', nameTextStyle: titleStyle, ...axisCommon, splitLine: { lineStyle: { color: '#f0f2f5' } } },
      { type: 'value', name: '雨量（mm）', nameTextStyle: titleStyle, ...axisCommon, splitLine: { show: false } }
    ],
    series: [
      { name: `${ind.name}通量`, type: 'bar', data: list.map((r) => r[fk]), barMaxWidth: 22, itemStyle: { color: '#017de4', borderRadius: [2, 2, 0, 0] } },
      { name: '关联雨量', type: 'line', yAxisIndex: 1, smooth: true, symbol: 'circle', symbolSize: 5, data: list.map((r) => r.rain), lineStyle: { color: '#16b8b0', width: 2 }, itemStyle: { color: '#16b8b0' } }
    ]
  }
})

/** 单站图2：暴雨过程 24h 邻近雨量站降雨量 × 选定监测项目（滞后响应） */
const rainOption = computed(() => {
  const list = event.value
  const mt = curMetric.value
  return {
    grid: { left: 48, right: 54, top: 32, bottom: 30 },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const r = list[ps[0].dataIndex]
        return `${r.t}<br/>${rainSt.value.nm}雨量：<b>${r.rain}</b> mm<br/>${mt.name}：${r[mt.key]} ${mt.unit}`
      }
    },
    legend: legendStyle,
    xAxis: { type: 'category', data: list.map((r) => r.t), axisTick: { show: false }, axisLine: { lineStyle: { color: '#dcdfe6' } }, axisLabel: { fontSize: 10, color: '#606266', interval: 3 } },
    yAxis: [
      { type: 'value', name: '雨量（mm）', nameTextStyle: titleStyle, ...axisCommon, splitLine: { lineStyle: { color: '#f0f2f5' } } },
      { type: 'value', name: `${mt.name}（${mt.unit}）`, nameTextStyle: titleStyle, ...axisCommon, splitLine: { show: false } }
    ],
    series: [
      { name: '降雨量', type: 'bar', data: list.map((r) => r.rain), barMaxWidth: 10, itemStyle: { color: '#16b8b0' } },
      { name: mt.name, type: 'line', yAxisIndex: 1, smooth: true, symbol: 'none', data: list.map((r) => r[mt.key]), lineStyle: { color: mt.color, width: 2 } }
    ]
  }
})

/** 单站图3：逐日 泵站日放江量 × 选定指标日通量 × 关联雨量 */
const dailyOption = computed(() => {
  const list = daily.value
  const fk = fluxKey.value
  const ck = concKey.value
  const ind = curIndicator.value
  return {
    grid: { left: 54, right: 72, top: 32, bottom: 30 },
    tooltip: {
      trigger: 'axis',
      formatter: (ps) => {
        const r = list[ps[0].dataIndex]
        return `${r.ds}${r.isPump ? ' · 放江日' : ''}<br/>日放江量：<b>${r.pump}</b> 万m³<br/>关联雨量：${r.rain} mm<br/>${ind.name}日通量：<b>${r[fk]}</b> t<br/>${ind.name}浓度：${r[ck]} ${ind.unit}`
      }
    },
    legend: legendStyle,
    xAxis: { type: 'category', data: list.map((r) => r.day), axisTick: { show: false }, axisLine: { lineStyle: { color: '#dcdfe6' } }, axisLabel: { fontSize: 10, color: '#606266', interval: 3, formatter: (v) => `${v}日` } },
    yAxis: [
      { type: 'value', name: '放江(万m³)', nameTextStyle: titleStyle, ...axisCommon, splitLine: { lineStyle: { color: '#f0f2f5' } } },
      { type: 'value', name: '通量(t)', nameTextStyle: titleStyle, ...axisCommon, splitLine: { show: false } },
      { type: 'value', name: '雨量(mm)', offset: 40, nameTextStyle: titleStyle, ...axisCommon, splitLine: { show: false } }
    ],
    series: [
      { name: '日放江量', type: 'bar', data: list.map((r) => r.pump), barMaxWidth: 12, itemStyle: { color: (p) => (p.value > 0 ? '#f59e0b' : 'rgba(0,0,0,0)') } },
      { name: `${ind.name}日通量`, type: 'line', yAxisIndex: 1, smooth: true, symbol: 'none', data: list.map((r) => r[fk]), lineStyle: { color: '#017de4', width: 2 } },
      { name: '关联雨量', type: 'line', yAxisIndex: 2, smooth: true, symbol: 'none', data: list.map((r) => r.rain), lineStyle: { color: '#16b8b0', width: 1.5, type: 'dashed' } }
    ]
  }
})

/** 单站图4：日放江量—日通量散点（气泡大小 = 日雨量，区分放江日/非放江日） */
const scatterOption = computed(() => {
  const list = daily.value
  const fk = fluxKey.value
  const ind = curIndicator.value
  const size = (v) => 7 + Math.min(v[2], 60) * 0.3
  const pack = (rows) => rows.map((r) => [r.pump, r[fk], r.rain, r.ds])
  return {
    grid: { left: 54, right: 24, top: 32, bottom: 44 },
    tooltip: {
      trigger: 'item',
      formatter: (p) => {
        const v = p.value
        return `${v[3]}<br/>日放江量：<b>${v[0]}</b> 万m³<br/>${ind.name}日通量：<b>${v[1]}</b> t<br/>关联雨量：${v[2]} mm`
      }
    },
    legend: legendStyle,
    xAxis: { type: 'value', name: '日放江量（万m³）', nameLocation: 'middle', nameGap: 26, nameTextStyle: titleStyle, ...axisCommon, splitLine: { lineStyle: { color: '#f0f2f5' } } },
    yAxis: { type: 'value', name: '日通量（t）', nameTextStyle: titleStyle, ...axisCommon, splitLine: { lineStyle: { color: '#f0f2f5' } } },
    series: [
      { name: '放江日', type: 'scatter', symbolSize: size, data: pack(list.filter((r) => r.isPump)), itemStyle: { color: 'rgba(245, 158, 11, .72)', borderColor: '#d97706' } },
      { name: '非放江日', type: 'scatter', symbolSize: size, data: pack(list.filter((r) => !r.isPump)), itemStyle: { color: 'rgba(1, 125, 228, .55)', borderColor: '#017de4' } }
    ]
  }
})
</script>

<style scoped>
.wcs { height: 100%; background: #f2f4f7; }
.wc-pane { height: 100%; overflow: auto; padding: 12px; }
.audit-pane { display: flex; flex-direction: column; overflow: hidden; }
.audit-pane .cal-bar, .audit-pane .cal-hd { flex: none; }
/* 数据管理：卡片撑满剩余高度，分页固定在卡片最底部 */
.manage-pane { display: flex; flex-direction: column; overflow: hidden; }
.manage-pane .io-cond { flex: none; }
.manage-pane .card { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.manage-pane .card .bd { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.manage-pane .tbl-scroll { flex: 1; min-height: 0; overflow: auto; }
.manage-pane .mg-page { flex: none; border-top: 1px solid #f0f2f5; margin-top: 0; padding-top: 10px; }
.wc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.wc-tip { font-size: 13px; color: #909399; }
.stats-cond { flex-wrap: wrap; gap: 10px 18px; }
.stats-pane .io-stats { margin-top: 10px; }
.stats-pane .card > .hd { font-size: 13px; }
.stats-pane .card > .hd .tag { font-size: 11px; white-space: nowrap; }
.wc-note {
  margin-top: 12px; padding: 10px 14px; font-size: 12px; line-height: 1.7;
  color: #6b7280; background: #fff; border: 1px solid #e5e7eb; border-radius: 4px;
}
.wc-note b { color: #35506a; }
.stats-pane .cond-tip { margin-left: auto; font-size: 12px; color: #8a94a3; }
.stats-pane .st-v.st-name { font-size: 18px; line-height: 1.45; padding-top: 3px; }
.stats-pane .ov-card { margin-top: 10px; }
.stats-pane .sec-hd {
  display: flex; align-items: baseline; gap: 10px; margin-top: 16px;
  font-size: 14px; font-weight: 700; color: #303133;
}
.stats-pane .sec-hd span { font-size: 12px; font-weight: 400; color: #8a94a3; }

/* ============ 数据审核日历 ============ */
.cal-bar {
  display: flex; align-items: center; gap: 16px; padding: 10px 14px; margin-bottom: 10px;
  background: #fff; border: 1px solid #e5e7eb; border-radius: 10px;
}
.month-in {
  height: 30px; border: 1px solid #d6dfe9; border-radius: 4px; padding: 0 8px;
  font-size: 13px; outline: none; color: #303133;
}
.month-in:focus { border-color: #017de4; }
.cal-sum { display: flex; align-items: center; gap: 18px; font-size: 13px; color: #6b7280; }
.cs { display: inline-flex; align-items: center; gap: 6px; }
.cs b { font-size: 15px; font-variant-numeric: tabular-nums; }
.cs .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.dot.full { background: #26a869; }
.cs .dot.full ~ b, .cs b.done { color: #1d8a55; }
.cs .dot.part { background: #017de4; }
.cs .dot.none { background: #cfd6de; }
.cs:nth-child(1) b { color: #1d8a55; }
.cs:nth-child(2) b { color: #017de4; }
.cs:nth-child(3) b { color: #8a94a3; }
.cal-sp { flex: 1; }
.cal-tip { font-size: 12px; color: #a8b3bf; }
.dt-in {
  height: 30px; border: 1px solid #d6dfe9; border-radius: 4px; padding: 0 6px;
  font-size: 13px; color: #303133; outline: none;
}
.dt-in:focus { border-color: #017de4; }
.dt-sep { font-size: 12px; color: #909399; margin: 0 4px; }

.mc-stats { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 12px; }
.mc-stat {
  display: flex; flex-direction: column; gap: 4px; padding: 10px 12px;
  background: #f7f9fc; border: 1px solid #edf1f6; border-radius: 5px;
}
.mc-stat span { font-size: 12px; color: #8a94a3; }
.mc-stat b { font-size: 20px; color: #303133; font-variant-numeric: tabular-nums; }
.mc-stat b.blue { color: #017de4; }
.mc-tag {
  display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; color: #1d8a55;
  background: #eef8f2; border-radius: 10px; padding: 3px 10px;
}
.mc-tag em { font-style: normal; font-size: 11.5px; color: #6fa98a; }

.mg-page {
  display: flex; align-items: center; justify-content: flex-end; gap: 10px;
  padding: 10px 2px 2px; font-size: 12.5px; color: #8a94a3;
}
.mg-page .pg {
  height: 26px; padding: 0 10px; border: 1px solid #d6dfe9; border-radius: 3px;
  background: #fff; color: #5b6b7b; font-size: 12px; cursor: pointer;
}
.mg-page .pg:hover:not(:disabled) { border-color: #017de4; color: #017de4; }
.mg-page .pg:disabled { opacity: .45; cursor: not-allowed; }
table.dt td.empty { text-align: center; color: #93a4b5; padding: 24px 0; }

.cal-hd { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; margin-bottom: 6px; }
.cal-hd span { text-align: center; padding: 2px 0; font-size: 12.5px; color: #8a94a3; font-weight: 500; }

.cal-grid {
  flex: 1; min-height: 0;
  display: grid; grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: minmax(76px, 1fr); gap: 8px; align-content: stretch;
  overflow-y: auto;
}
.day-card {
  position: relative;
  background: #fff; border: 1px solid #e8edf2; border-radius: 10px; padding: 8px 10px;
  display: flex; flex-direction: column; justify-content: center; min-height: 0; overflow: hidden;
  cursor: pointer; transition: box-shadow .2s, border-color .2s, background .2s;
}
.day-card:hover { box-shadow: 0 4px 12px rgba(0, 0, 0, .08); border-color: rgba(1, 125, 228, .35); }
.day-card.empty { background: transparent; border-color: transparent; box-shadow: none; cursor: default; }
.day-card.empty:hover { box-shadow: none; border-color: transparent; }
.day-card.future { background: transparent; border-color: #edf0f4; cursor: default; }
.day-card.future:hover { box-shadow: none; border-color: #edf0f4; }
.day-card.none { background: #fafbfc; }
.day-card.none:hover { background: #fff; }
.day-card.done { background: #f4faf7; border-color: #c6e4d4; }
.day-card.done:hover { border-color: #26a869; }
.day-card.today { border-color: #017de4; box-shadow: 0 0 0 2px rgba(1, 125, 228, .14); }

.dc-top { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.day-num {
  font-size: 19px; font-weight: 700; color: #374151; line-height: 1;
  font-variant-numeric: tabular-nums;
}
.day-card.today .day-num { color: #017de4; }
.day-card.done .day-num { color: #1d8a55; }
.day-card.none .day-num { color: #8a94a3; }
.day-num.plain { color: #b7c0cb; font-weight: 600; font-size: 17px; }
.done-ic {
  width: 18px; height: 18px; border-radius: 50%; background: #26a869; color: #fff;
  font-size: 11px; display: inline-flex; align-items: center; justify-content: center;
}

.dc-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; color: #8a94a3; }
.dc-txt { white-space: nowrap; }
.dc-foot b { font-weight: 700; color: #4b5563; font-variant-numeric: tabular-nums; }
.day-card.part .dc-foot b { color: #017de4; }
.day-card.done .dc-foot b { color: #1d8a55; }
.day-card.none .dc-foot b { color: #a3afbc; }
.dc-lb { font-size: 12px; color: #b7c0cb; }

.pg-mini {
  flex: none; width: 46px; height: 4px; border-radius: 2px;
  background: #eef1f5; overflow: hidden; display: inline-block;
}
.pg-mini i { display: block; height: 100%; border-radius: 2px; background: #cfd6de; transition: width .25s; }
.pg-mini i.part { background: #017de4; }
.pg-mini i.full { background: #26a869; }

.today-tag {
  position: absolute; top: 7px; right: 8px; font-size: 10px; line-height: 15px;
  padding: 0 5px; border-radius: 7px; background: #017de4; color: #fff;
}
.day-card.today .dc-top { padding-right: 28px; }

.btn-line {
  height: 26px; padding: 0 10px; border: 1px solid #017de4; border-radius: 3px;
  background: #fff; color: #017de4; font-size: 12px; cursor: pointer; margin-left: 8px;
}
.btn-line:hover { background: #f2f8ff; }
.btn-line.gray { border-color: #d6dfe9; color: #5b6b7b; }
.btn-line.gray:hover { background: #f7f9fb; }

.cell-in {
  width: 86px; height: 26px; border: 1px solid #dcdfe6; border-radius: 3px;
  padding: 0 6px; font-size: 12.5px; text-align: center; outline: none;
}
.cell-in:focus { border-color: #017de4; }

.st-badge { display: inline-block; font-size: 12px; line-height: 20px; padding: 0 9px; border-radius: 10px; }
.st-badge.green { background: #eef8f2; color: #26a869; }
.st-badge.gray { background: #f4f5f7; color: #8a94a3; }
.st-badge.blue { background: #eef6fe; color: #017de4; }
.st-badge.purple { background: #eef1ff; color: #5a6bd8; }

table.dt .nm b { font-weight: 700; }
table.dt .sub { display: block; font-size: 11px; color: #93a4b5; font-weight: 400; }

.day-ops { display: flex; justify-content: flex-end; margin-bottom: 8px; }
.day-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.day-bar > label { font-size: 13px; color: #5b6b7b; }
.day-sel {
  height: 30px; min-width: 220px; border: 1px solid #d6dfe9; border-radius: 4px;
  padding: 0 8px; font-size: 13px; color: #303133; outline: none; background: #fff;
}
.day-sel:focus { border-color: #017de4; }
.day-month { font-size: 13px; color: #6b7280; }
.day-hl { background: #f0f7ff; }
.day-hl .day-ds { color: #017de4; font-weight: 700; }
.day-ds { font-variant-numeric: tabular-nums; }
.day-fut td { color: #b7c0cb; }
.day-fut-txt { text-align: center; color: #b7c0cb !important; }
.tbl-scroll { overflow-x: auto; }
.tbl-scroll table.dt { table-layout: auto; }

/* 统一弹窗 */
.pop-mask {
  position: fixed; inset: 0; z-index: 2000;
  display: flex; align-items: center; justify-content: center;
  padding: 24px; background: rgba(13, 35, 58, .3);
}
.pop {
  width: 520px; max-width: 96%; max-height: 86vh;
  background: #fff; border-radius: 5px; box-shadow: 0 12px 42px rgba(13, 35, 58, .28);
  display: flex; flex-direction: column; overflow: hidden;
}
.pop.pop-wide { width: 1100px; }
.pop-hd {
  flex: none; display: flex; align-items: center; justify-content: space-between;
  padding: 14px 20px; color: #fff; background: linear-gradient(135deg, #1c86e8, #005db8);
}
.pop-title { display: flex; align-items: baseline; gap: 10px; }
.pop-title b { font-size: 17px; font-weight: 700; }
.pop-title span { font-size: 12.5px; color: rgba(255, 255, 255, .82); }
.pop-x {
  width: 28px; height: 28px; padding: 0; border: 1px solid rgba(255, 255, 255, .5);
  border-radius: 50%; background: rgba(255, 255, 255, .12); color: #fff;
  font-size: 18px; line-height: 1; cursor: pointer;
}
.pop-x:hover { background: rgba(255, 255, 255, .28); }
.pop-body { flex: 1; min-height: 0; overflow: auto; padding: 16px 20px 4px; }
.pop-foot { flex: none; display: flex; justify-content: flex-end; gap: 10px; padding: 12px 20px 18px; }
.pop-btn {
  height: 32px; padding: 0 20px; border: 1px solid #d6dfe9; border-radius: 3px;
  background: #fff; color: #5b6b7b; font-size: 13px; cursor: pointer;
}
.pop-btn:hover { border-color: #017de4; color: #017de4; }
.pop-btn.primary { background: #017de4; border-color: #017de4; color: #fff; }
.pop-btn.primary:hover { background: #0168c4; }

.cfg-row { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; font-size: 13px; color: #35506a; }
.cfg-row > label { flex: none; width: 68px; text-align: right; color: #5b6b7b; }
.cfg-row > input, .cfg-row > select {
  flex: 1; height: 32px; border: 1px solid #dcdfe6; border-radius: 3px; padding: 0 8px;
  font-size: 13px; outline: none; background: #fff; color: #303133;
}
.cfg-row > input:focus, .cfg-row > select:focus { border-color: #017de4; }

.log-empty { color: #93a4b5; font-size: 13px; padding: 20px 0; text-align: center; }
.log-item { display: flex; align-items: center; gap: 12px; padding: 8px 4px; border-bottom: 1px solid #f2f5f9; font-size: 12.5px; }
.log-dot { width: 7px; height: 7px; border-radius: 50%; background: #017de4; flex: none; }
.log-t { color: #93a4b5; white-space: nowrap; }
.log-a { color: #35506a; }
</style>
