<template>
  <div class="ef">
    <!-- 左侧：生成配置 + 历史月报 -->
    <aside class="ef-side">
      <div class="ef-fld">
        <label>年份选择</label>
        <select v-model.number="year">
          <option v-for="y in YEARS" :key="y" :value="y">{{ y }}年</option>
        </select>
      </div>

      <div class="ef-fld">
        <label>月份选择</label>
        <select v-model.number="month">
          <option v-for="m in MONTHS" :key="m" :value="m">{{ m }}月</option>
        </select>
      </div>

      <button class="ef-gen" :disabled="loading" @click="generate">
        <span class="ico">{{ report ? '⟳' : '⚡' }}</span>
        {{ loading ? '生成中…' : (report ? '重新生成' : '生成报告') }}
      </button>

      <div class="ef-tip">
        <span class="ti">💡</span>
        <span>选择年份和月份后点击「生成报告」，右侧显示月报预览；确认无误点击「保存记录」归档，历史月报可在下方列表中点击查看。</span>
      </div>

      <div class="wr-hist">
        <div class="wh-hd">历史月报<span class="wh-cnt">{{ records.length }} 期</span></div>
        <div v-if="!records.length" class="wh-empty">暂无记录</div>
        <div
          v-for="r in records"
          :key="r.id"
          class="wh-item"
          :class="{ on: report && report.period === r.id }"
          @click="openRecord(r)"
        >
          <div class="wh-t">{{ r.year }}年{{ r.month }}月水质自动监测月报</div>
          <div class="wh-d">保存于 {{ r.savedAt }}</div>
        </div>
      </div>
    </aside>

    <!-- 右侧：预览区 -->
    <section class="ef-main">
      <div v-if="!report" class="ef-empty">
        <div class="clip">
          <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
            <rect x="16" y="10" width="32" height="44" rx="4" fill="#e9e2d8" stroke="#8d8175" stroke-width="2" />
            <rect x="24" y="6" width="16" height="8" rx="3" fill="#cbbfae" stroke="#8d8175" stroke-width="2" />
            <g stroke="#8d8175" stroke-width="2" stroke-linecap="round">
              <line x1="23" y1="24" x2="41" y2="24" />
              <line x1="23" y1="31" x2="41" y2="31" />
              <line x1="23" y1="38" x2="35" y2="38" />
            </g>
          </svg>
        </div>
        <div class="t1">暂无报告</div>
        <div class="t2">请在左侧选择年份和月份<br />点击「生成报告」即可预览月报</div>
      </div>

      <template v-else>
        <div class="ef-bar">
          <div class="l">
            <span class="bar-ico">▤</span>
            水质自动监测月报 · {{ report.year }}年{{ report.month }}月
          </div>
          <div class="r">
            <button class="btn-dl" @click="download">⬇ 下载文档</button>
            <button class="btn-save" @click="save">✓ 保存记录</button>
          </div>
        </div>

        <div class="ef-pdf">
          <div class="pdf-tool">
            <span class="pt-item">▣ {{ report.year }}年{{ report.month }}月水质自动监测月报.pdf</span>
            <span class="pt-group">
              <i>‹</i><span class="pg">1 / 1</span><i>›</i>
            </span>
            <span class="pt-group">
              <i>−</i><span class="pg">100%</span><i>+</i>
            </span>
          </div>

          <div class="pdf-scroll">
            <div class="paper">
              <div class="p-head">
                <img class="p-logo" :src="logoUrl" alt="上海水文" />
                <h1>上海市水质自动监测月报</h1>
              </div>
              <div class="p-issue">{{ report.issue }}</div>
              <h2>{{ report.name }}</h2>

              <h3>一、总体情况</h3>
              <p>
                本月全市纳入水质自动监测的站点共 <b>{{ report.total }}</b> 个，
                监测项目为 pH、溶解氧、高锰酸盐指数、氨氮、总磷、总氮 6 项，
                各站数据获取率平均 <b>{{ report.dataRate }}%</b>，数据质量满足月报编制要求。
                本月优良（Ⅲ类及以上）站点 <b>{{ report.good }}</b> 个，优良率 <b>{{ report.goodRate }}%</b>，
                较上月{{ report.momDiff >= 0 ? '上升' : '下降' }} {{ Math.abs(report.momDiff) }} 个百分点。
              </p>

              <h3>二、水质类别状况</h3>
              <p>
                本月自动监测站点水质以 <b>{{ report.mainClass.n }}</b> 为主，共 {{ report.mainClass.count }} 个站点、
                占 {{ report.mainClass.pct }}%。各类别站点数量及比例如下表。
              </p>
              <table class="p-tbl">
                <thead>
                  <tr><th style="width:52px">序号</th><th>水质类别</th><th>站点数</th><th>占比</th></tr>
                </thead>
                <tbody>
                  <tr v-for="(c, i) in report.dist" :key="c.k">
                    <td>{{ i + 1 }}</td>
                    <td>{{ c.n }}</td>
                    <td>{{ c.count }}</td>
                    <td>{{ c.pct }}%</td>
                  </tr>
                </tbody>
              </table>
              <p class="p-note">注：按《地表水环境质量标准》（GB 3838-2002）单因子评价，站点类别取各监测项目中最差类别；湖泊、水库的总磷、总氮按湖泊标准评价。</p>

              <h3>三、主要污染指标</h3>
              <p v-if="report.factors.length">
                本月劣于Ⅲ类的站点共 <b>{{ report.exceedFactors.length }}</b> 个，主要超标项目依次为
                <b>{{ factorText }}</b>。超标站点及超标项目见下表。
              </p>
              <p v-else>本月各站点综合评价均达到Ⅲ类及以上，未出现超标站点。</p>
              <table v-if="report.factors.length" class="p-tbl">
                <thead>
                  <tr><th style="width:52px">序号</th><th>监测项目</th><th>超标站点数</th><th>占自动站比例</th></tr>
                </thead>
                <tbody>
                  <tr v-for="(f, i) in report.factors" :key="f.k">
                    <td>{{ i + 1 }}</td>
                    <td>{{ f.n }}</td>
                    <td>{{ f.count }}</td>
                    <td>{{ f.pct }}%</td>
                  </tr>
                </tbody>
              </table>

              <h3>四、分区水质状况</h3>
              <table class="p-tbl">
                <thead>
                  <tr><th style="width:52px">序号</th><th>行政区</th><th>站点数</th><th>优良站点</th><th>优良率</th><th>主要类别</th></tr>
                </thead>
                <tbody>
                  <tr v-for="(d, i) in report.districtRows" :key="d.dist">
                    <td>{{ i + 1 }}</td>
                    <td>{{ d.dist }}</td>
                    <td>{{ d.count }}</td>
                    <td>{{ d.good }}</td>
                    <td>{{ d.rate }}%</td>
                    <td>{{ d.mainCls }}</td>
                  </tr>
                </tbody>
              </table>

              <h3>五、结论与建议</h3>
              <p>
                本月全市水质自动监测网络运行总体平稳，优良率 {{ report.goodRate }}%，较上月{{ report.momDiff >= 0 ? '提升' : '下降' }}
                {{ Math.abs(report.momDiff) }} 个百分点。
                <template v-if="report.exceedFactors.length">
                  建议对{{ exceedNames }}等站点所在河段加密监测，重点排查{{ factorText }}来源，
                  并结合水文站流量、雨量数据研判污染成因与影响范围。
                </template>
                <template v-else>
                  建议继续保持现有监测与运维方案，加强汛期站点运行保障，确保数据连续可靠。
                </template>
              </p>

              <h3>附表　自动监测站月均水质类别及主要指标</h3>
              <table class="p-tbl">
                <thead>
                  <tr>
                    <th style="width:40px">序号</th>
                    <th style="width:84px">站点</th>
                    <th style="width:90px">河道 / 湖泊</th>
                    <th style="width:78px">行政区</th>
                    <th v-for="p in PARAMS" :key="p.k">{{ p.n }}</th>
                    <th style="width:56px">综合类别</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(r, i) in report.stationRows" :key="r.st.code">
                    <td>{{ i + 1 }}</td>
                    <td>{{ r.st.nm }}</td>
                    <td>{{ r.st.riv }}</td>
                    <td>{{ r.st.dist }}</td>
                    <td v-for="p in r.per" :key="p.k">{{ p.value }}</td>
                    <td>{{ CLS[r.overall].n }}</td>
                  </tr>
                </tbody>
              </table>
              <p class="p-note">注：表中数值为月均值，单位除 pH 外均为 mg/L；综合类别为该站各监测项目中最差类别。</p>

              <div class="p-foot">
                <div>上海市水文总站</div>
                <div>{{ footerDate }}</div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </section>

    <!-- 打印区：仅打印时输出纸面 -->
    <Teleport to="body">
      <div class="print-root">
        <div v-if="printReport" class="paper">
          <div class="p-head">
            <img class="p-logo" :src="logoUrl" alt="上海水文" />
            <h1>上海市水质自动监测月报</h1>
          </div>
          <div class="p-issue">{{ printReport.issue }}</div>
          <h2>{{ printReport.name }}</h2>

          <h3>一、总体情况</h3>
          <p>
            本月全市纳入水质自动监测的站点共 <b>{{ printReport.total }}</b> 个，监测项目为 pH、溶解氧、高锰酸盐指数、氨氮、总磷、总氮 6 项，各站数据获取率平均 <b>{{ printReport.dataRate }}%</b>。本月优良（Ⅲ类及以上）站点 <b>{{ printReport.good }}</b> 个，优良率 <b>{{ printReport.goodRate }}%</b>，较上月{{ printReport.momDiff >= 0 ? '上升' : '下降' }} {{ Math.abs(printReport.momDiff) }} 个百分点。
          </p>

          <h3>二、水质类别状况</h3>
          <p>本月自动监测站点水质以 <b>{{ printReport.mainClass.n }}</b> 为主，共 {{ printReport.mainClass.count }} 个站点、占 {{ printReport.mainClass.pct }}%。</p>
          <table class="p-tbl">
            <thead><tr><th style="width:52px">序号</th><th>水质类别</th><th>站点数</th><th>占比</th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in printReport.dist" :key="c.k">
                <td>{{ i + 1 }}</td><td>{{ c.n }}</td><td>{{ c.count }}</td><td>{{ c.pct }}%</td>
              </tr>
            </tbody>
          </table>
          <p class="p-note">注：按《地表水环境质量标准》（GB 3838-2002）单因子评价，站点类别取各监测项目中最差类别；湖泊、水库的总磷、总氮按湖泊标准评价。</p>

          <h3>三、主要污染指标</h3>
          <p v-if="printReport.factors.length">本月劣于Ⅲ类的站点共 <b>{{ printReport.exceedFactors.length }}</b> 个，主要超标项目依次为 <b>{{ printFactorText }}</b>。</p>
          <p v-else>本月各站点综合评价均达到Ⅲ类及以上，未出现超标站点。</p>
          <table v-if="printReport.factors.length" class="p-tbl">
            <thead><tr><th style="width:52px">序号</th><th>监测项目</th><th>超标站点数</th><th>占自动站比例</th></tr></thead>
            <tbody>
              <tr v-for="(f, i) in printReport.factors" :key="f.k">
                <td>{{ i + 1 }}</td><td>{{ f.n }}</td><td>{{ f.count }}</td><td>{{ f.pct }}%</td>
              </tr>
            </tbody>
          </table>

          <h3>四、分区水质状况</h3>
          <table class="p-tbl">
            <thead>
              <tr><th style="width:52px">序号</th><th>行政区</th><th>站点数</th><th>优良站点</th><th>优良率</th><th>主要类别</th></tr>
            </thead>
            <tbody>
              <tr v-for="(d, i) in printReport.districtRows" :key="d.dist">
                <td>{{ i + 1 }}</td><td>{{ d.dist }}</td><td>{{ d.count }}</td><td>{{ d.good }}</td><td>{{ d.rate }}%</td><td>{{ d.mainCls }}</td>
              </tr>
            </tbody>
          </table>

          <h3>五、结论与建议</h3>
          <p>
            本月全市水质自动监测网络运行总体平稳，优良率 {{ printReport.goodRate }}%，
            较上月{{ printReport.momDiff >= 0 ? '提升' : '下降' }} {{ Math.abs(printReport.momDiff) }} 个百分点。
            <template v-if="printReport.exceedFactors.length">建议对{{ printExceedNames }}等站点所在河段加密监测，重点排查{{ printFactorText }}来源，并结合水文站流量、雨量数据研判污染成因。</template>
            <template v-else>建议继续保持现有监测与运维方案，加强汛期站点运行保障。</template>
          </p>

          <h3>附表　自动监测站月均水质类别及主要指标</h3>
          <table class="p-tbl">
            <thead>
              <tr>
                <th style="width:40px">序号</th><th style="width:84px">站点</th><th style="width:90px">河道 / 湖泊</th><th style="width:78px">行政区</th>
                <th v-for="p in PARAMS" :key="p.k">{{ p.n }}</th>
                <th style="width:56px">综合类别</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in printReport.stationRows" :key="r.st.code">
                <td>{{ i + 1 }}</td><td>{{ r.st.nm }}</td><td>{{ r.st.riv }}</td><td>{{ r.st.dist }}</td>
                <td v-for="p in r.per" :key="p.k">{{ p.value }}</td>
                <td>{{ CLS[r.overall].n }}</td>
              </tr>
            </tbody>
          </table>
          <p class="p-note">注：表中数值为月均值，单位除 pH 外均为 mg/L；综合类别为该站各监测项目中最差类别。</p>

          <div class="p-foot">
            <div>上海市水文总站</div>
            <div>{{ printFooterDate }}</div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { WQ_CLASS_MAP, WQ_PARAMS } from '@/data/waterQuality'
import { AUTO_REPORT_YEARS, AUTO_REPORT_MONTHS, genWaterAutoReport } from '@/data/waterAutoReport'
import { records, saveRecord } from '@/store/waterAutoReport'

const YEARS = AUTO_REPORT_YEARS
const MONTHS = AUTO_REPORT_MONTHS
const PARAMS = WQ_PARAMS
const CLS = WQ_CLASS_MAP
const logoUrl = `${import.meta.env.BASE_URL}images/logo.png`

const year = ref(2026)
const month = ref(9)
const report = ref(null)
const printReport = ref(null)
const loading = ref(false)

const factorText = computed(() =>
  report.value ? report.value.factors.map((f) => f.n).join('、') : ''
)
const exceedNames = computed(() =>
  report.value ? report.value.exceedFactors.slice(0, 4).map((x) => x.nm).join('、') : ''
)
const printFactorText = computed(() =>
  printReport.value ? printReport.value.factors.map((f) => f.n).join('、') : ''
)
const printExceedNames = computed(() =>
  printReport.value ? printReport.value.exceedFactors.slice(0, 4).map((x) => x.nm).join('、') : ''
)

const footerDate = computed(() => (report.value ? nextMonthOf(report.value) : ''))
const printFooterDate = computed(() => (printReport.value ? nextMonthOf(printReport.value) : ''))

function nextMonthOf(r) {
  const y = r.month === 12 ? r.year + 1 : r.year
  const m = r.month === 12 ? 1 : r.month + 1
  return `${y}年${m}月5日`
}

function generate() {
  if (loading.value) return
  loading.value = true
  setTimeout(() => {
    report.value = genWaterAutoReport(year.value, month.value)
    loading.value = false
  }, 450)
}

function openRecord(r) {
  year.value = r.year
  month.value = r.month
  report.value = genWaterAutoReport(r.year, r.month)
}

async function download() {
  printReport.value = report.value
  await nextTick()
  window.addEventListener('afterprint', () => { printReport.value = null }, { once: true })
  window.print()
}

function save() {
  const { created } = saveRecord(report.value.year, report.value.month)
  ElMessage.success({
    message: `${report.value.year}年${report.value.month}月月报已${created ? '保存' : '更新'}，可在左侧历史月报中查看`,
    offset: 78
  })
}
</script>

<style scoped>
.wr-hist { margin-top: 22px; border-top: 1px solid #e3e8ef; padding-top: 14px; }
.wh-hd { display: flex; align-items: center; font-size: 13px; font-weight: 700; color: var(--txt2); margin-bottom: 8px; }
.wh-cnt { margin-left: auto; font-weight: 400; font-size: 12px; color: var(--txt3); }
.wh-empty { font-size: 12.5px; color: var(--txt3); padding: 6px 0; }
.wh-item { padding: 8px 9px; border: 1px solid #e5eaf1; border-radius: 4px; background: #fff; cursor: pointer; margin-bottom: 6px; }
.wh-item:hover { border-color: #017de4; }
.wh-item.on { border-color: #017de4; background: #f2f8ff; }
.wh-t { font-size: 12.5px; color: #17324a; font-weight: 600; line-height: 1.5; }
.wh-d { font-size: 11.5px; color: #93a4b5; margin-top: 2px; }
</style>
