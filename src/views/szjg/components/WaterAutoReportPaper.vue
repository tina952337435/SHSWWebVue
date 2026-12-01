<template>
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
      <b>{{ factorText }}</b>。各超标项目涉及的站点数量见下表。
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
          <th style="width:92px">河道 / 湖泊</th>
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
</template>

<script setup>
import { computed } from 'vue'
import { WQ_CLASS_MAP, WQ_PARAMS } from '@/data/waterQuality'

const props = defineProps({
  report: { type: Object, required: true }
})

const PARAMS = WQ_PARAMS
const CLS = WQ_CLASS_MAP
const logoUrl = `${import.meta.env.BASE_URL}images/logo.png`

const factorText = computed(() => props.report.factors.map((f) => f.n).join('、'))
const exceedNames = computed(() => props.report.exceedFactors.slice(0, 4).map((x) => x.nm).join('、'))
const footerDate = computed(() => {
  const r = props.report
  const y = r.month === 12 ? r.year + 1 : r.year
  const m = r.month === 12 ? 1 : r.month + 1
  return `${y}年${m}月5日`
})
</script>
