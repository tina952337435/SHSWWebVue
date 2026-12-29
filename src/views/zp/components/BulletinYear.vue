<template>
  <div class="bl">
    <!-- 一、概述（统计块 / 纯文字 两种展示方式可切换） -->
    <div class="bl-sec ov-hd" data-sec="sec-ov">
      <span>一、概述</span>
      <div class="ov-seg">
        <button type="button" :class="{ on: ovMode === 'blocks' }" @click="ovMode = 'blocks'">统计</button>
        <button type="button" :class="{ on: ovMode === 'text' }" @click="ovMode = 'text'">文字</button>
      </div>
    </div>
    <div v-if="ovMode === 'blocks'" class="ov-stats">
      <div class="ev-card">
        <div class="ev-k">全市平均降水量 · {{ B.level }}</div>
        <div class="ev-v">{{ nf(B.city.p, 1) }}<i>毫米</i></div>
      </div>
      <div class="ev-card">
        <div class="ev-k">地表水资源量</div>
        <div class="ev-v">{{ nf(B.city.s, 2) }}<i>亿立方米</i></div>
      </div>
      <div class="ev-card">
        <div class="ev-k">地下水与地表水资源不重复量</div>
        <div class="ev-v">{{ nf(B.city.nr, 2) }}<i>亿立方米</i></div>
      </div>
      <div class="ev-card">
        <div class="ev-k">本地水资源总量</div>
        <div class="ev-v">{{ nf(B.city.t, 2) }}<i>亿立方米</i></div>
      </div>
      <div class="ev-card">
        <div class="ev-k">太湖流域来水量</div>
        <div class="ev-v">{{ nf(B.city.th, 1) }}<i>亿立方米</i></div>
      </div>
      <div class="ev-card">
        <div class="ev-k">长江干流来水量</div>
        <div class="ev-v">{{ nf(B.city.cj, 1) }}<i>亿立方米</i></div>
      </div>
    </div>
    <div v-else class="bl-card bl-overview">{{ overviewText }}</div>

    <!-- 二、水资源量 -->
    <div class="bl-sec">二、水资源量</div>

    <!-- 1. 全市平均降水量 -->
    <div class="bl-blk" data-sec="sec-w1">
      <div class="bl-h">1、全市平均降水量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="monthlyOpt" :height="400" /></div>
        <div class="bl-table">
          <table class="dt compact">
            <thead>
              <tr><th style="width:74px">月份</th><th class="num">降水量（毫米）</th></tr>
            </thead>
            <tbody>
              <tr v-for="m in B.monthly" :key="m.m">
                <td>{{ m.m }}</td><td class="num">{{ nf(m.p, 1) }}</td>
              </tr>
              <tr class="sumrow">
                <td><b>全年</b></td><td class="num"><b>{{ nf(B.city.p, 1) }}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 2. 行政分区降水量 -->
    <div class="bl-blk" data-sec="sec-w2">
      <div class="bl-h">2、行政分区降水量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="admPrecipOpt" :height="400" /></div>
        <div class="bl-table">
          <table class="dt">
            <thead>
              <tr>
                <th rowspan="2" style="width:78px">行政区</th>
                <th colspan="2" class="grp">{{ B.year }}年</th>
                <th colspan="2" class="grp">{{ B.prevYear }}年</th>
                <th colspan="2" class="grp">多年平均</th>
              </tr>
              <tr>
                <th class="num">降水量<br>(毫米)</th><th class="num">折合水量<br>(亿立方米)</th>
                <th class="num">降水量<br>(毫米)</th><th class="num">折合水量<br>(亿立方米)</th>
                <th class="num">降水量<br>(毫米)</th><th class="num">折合水量<br>(亿立方米)</th>
              </tr>
            </thead>
            <tbody>
              <tr class="sumrow">
                <td><b>全市</b></td>
                <td class="num">{{ nf(B.city.p, 1) }}</td><td class="num">{{ nf(B.city.pw, 2) }}</td>
                <td class="num">{{ nf(B.prevCity.p, 1) }}</td><td class="num">{{ nf(B.prevCity.pw, 2) }}</td>
                <td class="num">{{ nf(B.avgCity.p, 1) }}</td><td class="num">{{ nf(B.avgCity.pw, 2) }}</td>
              </tr>
              <tr v-for="(r, i) in B.adm" :key="r.name">
                <td>{{ r.name }}</td>
                <td class="num">{{ nf(r.p, 1) }}</td><td class="num">{{ nf(r.pw, 2) }}</td>
                <td class="num">{{ nf(B.prevAdm[i].p, 1) }}</td><td class="num">{{ nf(B.prevAdm[i].pw, 2) }}</td>
                <td class="num">{{ nf(B.avgAdm[i].p, 1) }}</td><td class="num">{{ nf(B.avgAdm[i].pw, 2) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 3. 水资源分区降水量 -->
    <div class="bl-blk" data-sec="sec-w3">
      <div class="bl-h">3、水资源分区降水量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="zonePrecipOpt" :height="290" /></div>
        <div class="bl-table">
          <table class="dt">
            <thead>
              <tr>
                <th rowspan="2" style="width:112px">水资源分区</th>
                <th colspan="2" class="grp">{{ B.year }}年</th>
                <th colspan="2" class="grp">{{ B.prevYear }}年</th>
                <th colspan="2" class="grp">多年平均</th>
              </tr>
              <tr>
                <th class="num">降水量<br>(毫米)</th><th class="num">折合水量<br>(亿立方米)</th>
                <th class="num">降水量<br>(毫米)</th><th class="num">折合水量<br>(亿立方米)</th>
                <th class="num">降水量<br>(毫米)</th><th class="num">折合水量<br>(亿立方米)</th>
              </tr>
            </thead>
            <tbody>
              <tr class="sumrow">
                <td><b>合计</b></td>
                <td class="num">{{ nf(B.city.p, 1) }}</td><td class="num">{{ nf(B.city.pw, 2) }}</td>
                <td class="num">{{ nf(B.prevCity.p, 1) }}</td><td class="num">{{ nf(B.prevCity.pw, 2) }}</td>
                <td class="num">{{ nf(B.avgCity.p, 1) }}</td><td class="num">{{ nf(B.avgCity.pw, 2) }}</td>
              </tr>
              <tr v-for="(r, i) in B.zone" :key="r.name">
                <td>{{ r.name }}</td>
                <td class="num">{{ nf(r.p, 1) }}</td><td class="num">{{ nf(r.pw, 2) }}</td>
                <td class="num">{{ nf(B.prevZone[i].p, 1) }}</td><td class="num">{{ nf(B.prevZone[i].pw, 2) }}</td>
                <td class="num">{{ nf(B.avgZone[i].p, 1) }}</td><td class="num">{{ nf(B.avgZone[i].pw, 2) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 4. 蒸发量 -->
    <div class="bl-blk" data-sec="sec-w4">
      <div class="bl-h">4、蒸发量</div>
      <div class="ev-stats">
        <div class="ev-card">
          <div class="ev-k">全市平均蒸发量</div>
          <div class="ev-v">{{ nf(B.city.ev, 1) }}<i>毫米</i></div>
        </div>
        <div class="ev-card">
          <div class="ev-k">陆域部分平均蒸发量</div>
          <div class="ev-v">{{ nf(B.city.evLand, 1) }}<i>毫米</i></div>
        </div>
        <div class="ev-card">
          <div class="ev-k">岛域部分平均蒸发量</div>
          <div class="ev-v">{{ nf(B.city.evIsland, 1) }}<i>毫米</i></div>
        </div>
      </div>
    </div>

    <!-- 5. 各行政区地表水资源量 -->
    <div class="bl-blk" data-sec="sec-w5">
      <div class="bl-h">5、各行政区地表水资源量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="admDepthOpt" :height="400" /></div>
        <div class="bl-table">
          <table class="dt">
            <thead>
              <tr>
                <th rowspan="2" style="width:78px">行政分区</th>
                <th colspan="2" class="grp">{{ B.year }}年</th>
                <th rowspan="2" class="num">{{ B.prevYear }}年地表<br>水资源量<br>(亿立方米)</th>
                <th rowspan="2" class="num">多年平均地<br>表水资源量<br>(亿立方米)</th>
                <th rowspan="2" class="num">与{{ B.prevYear }}年<br>比较<br>(±%)</th>
                <th rowspan="2" class="num">与多年平均<br>比较<br>(±%)</th>
              </tr>
              <tr>
                <th class="num">地表水资源量<br>(亿立方米)</th>
                <th class="num">径流深<br>(毫米)</th>
              </tr>
            </thead>
            <tbody>
              <tr class="sumrow">
                <td><b>全市</b></td>
                <td class="num">{{ nf(B.city.s, 2) }}</td><td class="num">{{ nf(B.city.depth, 1) }}</td>
                <td class="num">{{ nf(B.prevCity.s, 2) }}</td><td class="num">{{ nf(B.avgCity.s, 2) }}</td>
                <td class="num">{{ pct(B.city.s, B.prevCity.s) }}</td><td class="num">{{ pct(B.city.s, B.avgCity.s) }}</td>
              </tr>
              <tr v-for="(r, i) in B.adm" :key="r.name">
                <td>{{ r.name }}</td>
                <td class="num">{{ nf(r.s, 2) }}</td><td class="num">{{ nf(r.depth, 1) }}</td>
                <td class="num">{{ nf(B.prevAdm[i].s, 2) }}</td><td class="num">{{ nf(B.avgAdm[i].s, 2) }}</td>
                <td class="num">{{ pct(r.s, B.prevAdm[i].s) }}</td><td class="num">{{ pct(r.s, B.avgAdm[i].s) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 6. 水资源分区地表水资源量 -->
    <div class="bl-blk" data-sec="sec-w6">
      <div class="bl-h">6、水资源分区地表水资源量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="zoneDepthOpt" :height="290" /></div>
        <div class="bl-table">
          <table class="dt">
            <thead>
              <tr>
                <th rowspan="2" style="width:112px">水资源分区</th>
                <th colspan="2" class="grp">{{ B.year }}年</th>
                <th rowspan="2" class="num">{{ B.prevYear }}年地表<br>水资源量<br>(亿立方米)</th>
                <th rowspan="2" class="num">多年平均地<br>表水资源量<br>(亿立方米)</th>
                <th rowspan="2" class="num">与{{ B.prevYear }}年<br>比较<br>(±%)</th>
                <th rowspan="2" class="num">与多年平均<br>比较<br>(±%)</th>
              </tr>
              <tr>
                <th class="num">地表水资源量<br>(亿立方米)</th>
                <th class="num">径流深<br>(毫米)</th>
              </tr>
            </thead>
            <tbody>
              <tr class="sumrow">
                <td><b>全市</b></td>
                <td class="num">{{ nf(B.city.s, 2) }}</td><td class="num">{{ nf(B.city.depth, 1) }}</td>
                <td class="num">{{ nf(B.prevCity.s, 2) }}</td><td class="num">{{ nf(B.avgCity.s, 2) }}</td>
                <td class="num">{{ pct(B.city.s, B.prevCity.s) }}</td><td class="num">{{ pct(B.city.s, B.avgCity.s) }}</td>
              </tr>
              <tr v-for="(r, i) in B.zone" :key="r.name">
                <td>{{ r.name }}</td>
                <td class="num">{{ nf(r.s, 2) }}</td><td class="num">{{ nf(r.depth, 1) }}</td>
                <td class="num">{{ nf(B.prevZone[i].s, 2) }}</td><td class="num">{{ nf(B.avgZone[i].s, 2) }}</td>
                <td class="num">{{ pct(r.s, B.prevZone[i].s) }}</td><td class="num">{{ pct(r.s, B.avgZone[i].s) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 7. 地下水资源量 -->
    <div class="bl-blk" data-sec="sec-w7">
      <div class="bl-h">7、地下水资源量</div>
      <div class="ev-stats">
        <div class="ev-card">
          <div class="ev-k">全市地下水资源量</div>
          <div class="ev-v">{{ nf(B.city.g, 2) }}<i>亿立方米</i></div>
        </div>
        <div class="ev-card">
          <div class="ev-k">地下水与地表水资源不重复计算量</div>
          <div class="ev-v">{{ nf(B.city.nr, 2) }}<i>亿立方米</i></div>
        </div>
        <div class="ev-card">
          <div class="ev-k">行政分区最大 · {{ gwMax.name }}</div>
          <div class="ev-v">{{ nf(gwMax.g, 2) }}<i>亿立方米</i></div>
        </div>
        <div class="ev-card">
          <div class="ev-k">行政分区最小 · {{ gwMin.name }}</div>
          <div class="ev-v">{{ nf(gwMin.g, 2) }}<i>亿立方米</i></div>
        </div>
      </div>
      <div class="ev-stats gw-sub">
        <div v-for="z in B.zone" :key="z.name" class="ev-card">
          <div class="ev-k">{{ z.name }}地下水资源量</div>
          <div class="ev-v">{{ nf(z.g, 2) }}<i>亿立方米</i></div>
        </div>
      </div>
    </div>

    <!-- 8. 行政区水资源量 -->
    <div class="bl-blk" data-sec="sec-w8">
      <div class="bl-h">8、行政区水资源量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="admWaterOpt" :height="400" /></div>
        <div class="bl-table">
          <div class="tbl-unit">单位：亿立方米</div>
          <table class="dt">
            <thead>
              <tr>
                <th style="width:88px">行政分区</th>
                <th class="num">地表水资源量</th>
                <th class="num">地下水资源量</th>
                <th class="num">地下水与地表<br>水资源不重复量</th>
                <th class="num">水资源总量</th>
              </tr>
            </thead>
            <tbody>
              <tr class="sumrow">
                <td><b>合计</b></td>
                <td class="num">{{ nf(B.city.s, 2) }}</td><td class="num">{{ nf(B.city.g, 2) }}</td>
                <td class="num">{{ nf(B.city.nr, 2) }}</td><td class="num">{{ nf(B.city.t, 2) }}</td>
              </tr>
              <tr v-for="r in B.adm" :key="r.name">
                <td>{{ r.name }}</td>
                <td class="num">{{ nf(r.s, 2) }}</td><td class="num">{{ nf(r.g, 2) }}</td>
                <td class="num">{{ nf(r.nr, 2) }}</td><td class="num">{{ nf(r.t, 2) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 9. 水资源分区水资源量 -->
    <div class="bl-blk" data-sec="sec-w9">
      <div class="bl-h">9、水资源分区水资源量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="zoneWaterOpt" :height="290" /></div>
        <div class="bl-table">
          <div class="tbl-unit">单位：亿立方米</div>
          <table class="dt">
            <thead>
              <tr>
                <th style="width:112px">水资源分区</th>
                <th class="num">地表水资源量</th>
                <th class="num">地下水资源量</th>
                <th class="num">地下水与地表<br>水资源不重复量</th>
                <th class="num">水资源总量</th>
              </tr>
            </thead>
            <tbody>
              <tr class="sumrow">
                <td><b>合计</b></td>
                <td class="num">{{ nf(B.city.s, 2) }}</td><td class="num">{{ nf(B.city.g, 2) }}</td>
                <td class="num">{{ nf(B.city.nr, 2) }}</td><td class="num">{{ nf(B.city.t, 2) }}</td>
              </tr>
              <tr v-for="r in B.zone" :key="r.name">
                <td>{{ r.name }}</td>
                <td class="num">{{ nf(r.s, 2) }}</td><td class="num">{{ nf(r.g, 2) }}</td>
                <td class="num">{{ nf(r.nr, 2) }}</td><td class="num">{{ nf(r.t, 2) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 三、过境水资源量 -->
    <div class="bl-sec">三、过境水资源量</div>

    <div class="bl-blk" data-sec="sec-t1">
      <div class="bl-h">1、太湖流域来水量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="thOpt" :height="270" /></div>
        <div class="bl-table">
          <table class="dt">
            <thead>
              <tr><th style="width:96px">时段</th><th class="num">来水量（亿立方米）</th></tr>
            </thead>
            <tbody>
              <tr><td>{{ B.year }}年</td><td class="num">{{ nf(B.city.th, 2) }}</td></tr>
              <tr><td>{{ B.prevYear }}年</td><td class="num">{{ nf(B.prevCity.th, 2) }}</td></tr>
              <tr><td>多年平均</td><td class="num">{{ nf(B.avgCity.th, 2) }}</td></tr>
            </tbody>
          </table>
          <div class="tbl-note">计量断面：黄浦江松浦大桥断面</div>
        </div>
      </div>
    </div>

    <div class="bl-blk" data-sec="sec-t2">
      <div class="bl-h">2、长江干流来水量</div>
      <div class="bl-split">
        <div class="bl-chart"><BarChart :option="cjOpt" :height="270" /></div>
        <div class="bl-table">
          <table class="dt">
            <thead>
              <tr><th style="width:96px">时段</th><th class="num">来水量（亿立方米）</th></tr>
            </thead>
            <tbody>
              <tr><td>{{ B.year }}年</td><td class="num">{{ nf(B.city.cj, 2) }}</td></tr>
              <tr><td>{{ B.prevYear }}年</td><td class="num">{{ nf(B.prevCity.cj, 2) }}</td></tr>
              <tr><td>多年平均</td><td class="num">{{ nf(B.avgCity.cj, 2) }}</td></tr>
            </tbody>
          </table>
          <div class="tbl-note">计量断面：长江徐六泾水文站</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import BarChart from '@/components/BarChart.vue'
import { getBulletin, BULLETIN_ADM, BULLETIN_ZONE } from '@/data/waterBulletin'

const props = defineProps({
  year: { type: Number, default: 2025 }
})

const B = computed(() => getBulletin(props.year))
/** 概述展示方式：统计块（默认）/ 纯文字 */
const ovMode = ref('blocks')

function nf(v, d = 2) { return v == null || isNaN(v) ? '—' : Number(v).toFixed(d) }
function pct(v, base) {
  if (v == null || base == null || !base) return '—'
  return (((v - base) / base) * 100).toFixed(1)
}

/* ================= 文字部分 ================= */
const overviewText = computed(() => {
  const b = B.value
  const c = b.city
  return `${b.year}年上海市平均降水量${nf(c.p, 1)}毫米，属${b.level}。地表水资源量${nf(c.s, 2)}亿立方米，地下水与地表水资源不重复量${nf(c.nr, 2)}亿立方米，本地水资源总量${nf(c.t, 2)}亿立方米。${b.year}年太湖流域来水量${nf(c.th, 1)}亿立方米，长江干流来水量${nf(c.cj, 1)}亿立方米。`
})

/** 行政分区地下水资源量最大 / 最小的区 */
const gwMax = computed(() => {
  const list = B.value.adm.filter((r) => r.g != null)
  return list.reduce((a, b) => (b.g > a.g ? b : a), list[0] || { name: '—', g: null })
})
const gwMin = computed(() => {
  const list = B.value.adm.filter((r) => r.g != null)
  return list.reduce((a, b) => (b.g < a.g ? b : a), list[0] || { name: '—', g: null })
})

/* ================= 图表 ================= */
const C_CUR = '#F5C242'
const C_PREV = '#4EC9A8'
const C_AVG = '#A6D7F0'
const C_MON = '#3FA9F0'

function groupBar(x, series, yName) {
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: {
      bottom: 0, itemWidth: 11, itemHeight: 10, itemGap: 18,
      textStyle: { fontSize: 12, color: '#5b6b7b' }
    },
    grid: { left: 62, right: 16, top: 34, bottom: 52 },
    xAxis: {
      type: 'category', data: x,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { interval: 0, fontSize: 11, color: '#5b6b7b', margin: 10 }
    },
    yAxis: {
      type: 'value', name: yName,
      nameTextStyle: { fontSize: 11, color: '#5b6b7b', padding: [0, 0, 4, 0] },
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#606266' },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: series.map((s) => ({
      name: s.name, type: 'bar', data: s.data,
      barMaxWidth: 16, barGap: '0%', barCategoryGap: '34%',
      itemStyle: { color: s.color }
    }))
  }
}

const monthlyOpt = computed(() => {
  const b = B.value
  return {
    ...groupBar(
      b.monthly.map((m) => m.m),
      [
        { name: `${b.year}年`, data: b.monthly.map((m) => m.p), color: C_MON },
        { name: '多年平均', data: b.monthly.map((m) => m.avg), color: C_CUR }
      ],
      '降水量（毫米）'
    )
  }
})

const admPrecipOpt = computed(() => {
  const b = B.value
  const names = BULLETIN_ADM
  return groupBar(names, [
    { name: `${b.year}年`, data: b.adm.map((r) => r.p), color: C_CUR },
    { name: `${b.prevYear}年`, data: b.prevAdm.map((r) => r.p), color: C_PREV },
    { name: '多年平均', data: b.avgAdm.map((r) => r.p), color: C_AVG }
  ], '年降水量（毫米）')
})

const zonePrecipOpt = computed(() => {
  const b = B.value
  const names = BULLETIN_ZONE
  return groupBar(names, [
    { name: `${b.year}年`, data: b.zone.map((r) => r.p), color: C_CUR },
    { name: `${b.prevYear}年`, data: b.prevZone.map((r) => r.p), color: C_PREV },
    { name: '多年平均', data: b.avgZone.map((r) => r.p), color: C_AVG }
  ], '年降水量（毫米）')
})

const admDepthOpt = computed(() => {
  const b = B.value
  return groupBar(BULLETIN_ADM, [
    { name: `${b.year}年`, data: b.adm.map((r) => r.depth), color: C_CUR },
    { name: `${b.prevYear}年`, data: b.prevAdm.map((r) => r.depth), color: C_PREV },
    { name: '多年平均', data: b.avgAdm.map((r) => r.depth), color: C_AVG }
  ], '年径流深（毫米）')
})

const zoneDepthOpt = computed(() => {
  const b = B.value
  return groupBar(BULLETIN_ZONE, [
    { name: `${b.year}年`, data: b.zone.map((r) => r.depth), color: C_CUR },
    { name: `${b.prevYear}年`, data: b.prevZone.map((r) => r.depth), color: C_PREV },
    { name: '多年平均', data: b.avgZone.map((r) => r.depth), color: C_AVG }
  ], '年径流深（毫米）')
})

const admWaterOpt = computed(() => {
  const b = B.value
  return groupBar(BULLETIN_ADM, [
    { name: '地表水资源量', data: b.adm.map((r) => r.s), color: '#F5C242' },
    { name: '地下水资源量', data: b.adm.map((r) => r.g), color: '#4EC9A8' },
    { name: '水资源总量', data: b.adm.map((r) => r.t), color: '#8FC5E8' }
  ], '水资源量（亿立方米）')
})

const zoneWaterOpt = computed(() => {
  const b = B.value
  return groupBar(BULLETIN_ZONE, [
    { name: '地表水资源量', data: b.zone.map((r) => r.s), color: '#F5C242' },
    { name: '地下水资源量', data: b.zone.map((r) => r.g), color: '#4EC9A8' },
    { name: '水资源总量', data: b.zone.map((r) => r.t), color: '#8FC5E8' }
  ], '水资源量（亿立方米）')
})

function inflowOpt(b, key, name) {
  const x = [`${b.year}年`, `${b.prevYear}年`, '多年平均']
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 70, right: 16, top: 30, bottom: 34 },
    xAxis: {
      type: 'category', data: x,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dcdfe6' } },
      axisLabel: { interval: 0, fontSize: 12, color: '#5b6b7b', margin: 10 }
    },
    yAxis: {
      type: 'value', name: '来水量（亿立方米）',
      nameTextStyle: { fontSize: 11, color: '#5b6b7b', padding: [0, 0, 4, 0] },
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { fontSize: 11, color: '#606266' },
      splitLine: { lineStyle: { color: '#f0f2f5' } }
    },
    series: [{
      name, type: 'bar', barMaxWidth: 34,
      data: [
        { value: b.city[key], itemStyle: { color: C_CUR } },
        { value: b.prevCity[key], itemStyle: { color: C_PREV } },
        { value: b.avgCity[key], itemStyle: { color: C_AVG } }
      ]
    }]
  }
}
const thOpt = computed(() => inflowOpt(B.value, 'th', '太湖流域来水量'))
const cjOpt = computed(() => inflowOpt(B.value, 'cj', '长江干流来水量'))
</script>

<style scoped>
.bl { display: flex; flex-direction: column; gap: 10px; padding-bottom: 8px; }

.bl-sec {
  font-size: 15px; font-weight: 700; color: #017de4;
  padding: 4px 2px 2px; border-bottom: 1px solid #e6eef7;
}
/* 概述：标题行右侧切换（统计块 / 纯文字） */
.ov-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ov-seg { display: inline-flex; border: 1px solid #cfe2f5; border-radius: 4px; overflow: hidden; background: #f5f9ff; }
.ov-seg button {
  height: 24px; padding: 0 11px; border: none; background: transparent;
  font-size: 12px; font-family: inherit; color: #5b6b7b; cursor: pointer; transition: all .15s ease;
}
.ov-seg button + button { border-left: 1px solid #cfe2f5; }
.ov-seg button:hover { color: #017de4; }
.ov-seg button.on { background: #017de4; color: #fff; font-weight: 600; }
.ov-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
.ov-stats .ev-card { padding: 10px 12px; }
.ov-stats .ev-k { min-height: 18px; }
.ov-stats .ev-v { font-size: 22px; }

.bl-card {
  padding: 11px 14px; border: 1px solid #e6eef7; border-radius: 4px;
  background: #f7fbff; font-size: 13.5px; line-height: 1.9; color: #2f4358;
}
.bl-text { background: #fafbfd; border-color: #eef0f4; }

.bl-blk {
  border: 1px solid #eef0f4; border-radius: 4px; padding: 10px 12px 12px;
  background: #fff;
}
.bl-h {
  display: flex; align-items: center;
  font-size: 14.5px; font-weight: 700; color: #1a5fa8; letter-spacing: .3px;
  padding: 5px 10px; margin: -2px 0 10px;
  background: linear-gradient(90deg, #eaf4ff 0%, rgba(234, 244, 255, 0) 78%);
  border-left: 3px solid #017de4; border-radius: 0 4px 4px 0;
}

.bl-split { display: flex; gap: 12px; align-items: flex-start; }
.bl-chart { flex: 0 0 44%; min-width: 0; }
.bl-table {
  flex: 1; min-width: 0; overflow-x: auto;
  border: 1px solid #e6eef0; border-radius: 4px;
}
.bl-table table.dt { width: 100%; font-size: 12.5px; }
/* 所有表格统一表头样式（参照公报：浅绿表头 + 隔行浅蓝），表头内部不画分隔线 */
.bl-table table.dt th {
  position: static; top: auto; /* 不做吸顶：双表头第二行不再被全局 sticky 偏移顶出空隙 */
  padding: 6px 4px; font-size: 12px; font-weight: 600;
  color: #2f6a4d; background: #e8f2e5; border-bottom: none;
}
.bl-table table.dt th.grp { background: #e8f2e5; color: #2f6a4d; text-align: center; }
.bl-table table.dt td { padding: 6px 4px; }
.bl-table table.dt.compact td { padding: 4px 4px; }
.bl-table table.dt .num { white-space: nowrap; }
.bl-table table.dt tbody tr:not(.sumrow):nth-child(even) td { background: #f1f8fd; }
.bl-table table.dt tbody tr.sumrow td { background: #e8f2fc; color: #174a7c; font-weight: 700; }
.tbl-unit { padding: 6px 10px 0; text-align: right; font-size: 12px; color: #8296a8; }
.tbl-note { padding: 8px 10px; font-size: 12px; color: #8296a8; border-top: 1px dashed #eef0f4; }

/* 蒸发量 / 地下水资源量：统计块 */
.ev-stats { display: flex; gap: 12px; }
.ev-stats.gw-sub { margin-top: 10px; }
.ev-card {
  flex: 1; padding: 10px 14px; border: 1px solid #dde8f7; border-radius: 5px;
  background: linear-gradient(180deg, #f5f9ff, #eaf2fd);
}
.ev-k { font-size: 12px; color: #7f8a99; }
.ev-v {
  margin-top: 3px; font-size: 24px; font-weight: 800; line-height: 1.25; color: #1a7ae0;
  font-variant-numeric: tabular-nums;
}
.ev-v i { font-style: normal; font-size: 12px; font-weight: 400; color: #7f8a99; margin-left: 4px; }
</style>
