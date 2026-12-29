<template>
  <div class="biz">
    <div ref="formRef" class="form1">
      <!-- 1 基础资料 -->
      <div class="section-block">
        <div :id="'biz-sec-0'" class="ListTitle" @click="toggle(0)">
          <span class="ysts-numorder">1</span>基础资料
          <span class="collapse-icon">{{ collapsed[0] ? '+' : '−' }}</span>
        </div>
        <div v-show="!collapsed[0]" class="sec-body">
          <div class="irow">
            <div class="ClassName"><span class="k">测站编码：</span><span class="View">{{ d.station_code }}</span></div>
            <div class="ClassName"><span class="k">级别：</span><span class="View">{{ d.level }}</span></div>
            <div class="ClassName"><span class="k">设立日期：</span><span class="View">{{ d.establishment_date }}</span></div>
            <div class="ClassName"><span class="k">站别：</span><span class="View">{{ d.station_type }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName"><span class="k">所在河流：</span><span class="View">{{ d.river_location }}</span></div>
            <div class="ClassName"><span class="k">岸别：</span><span class="View">{{ d.bank_side }}</span></div>
            <div class="ClassName"><span class="k">流域：</span><span class="View">{{ d.basin }}</span></div>
            <div class="ClassName"><span class="k">水系：</span><span class="View">{{ d.water_system }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName"><span class="k">流入河流：</span><span class="View">{{ d.inflow_river }}</span></div>
            <div class="ClassName"><span class="k">测亭面积：</span><span class="View">{{ d.gauge_house_area }}</span></div>
            <div class="ClassName"><span class="k">站点面积：</span><span class="View">{{ d.land_area }}</span></div>
            <div class="ClassName"><span class="k">管理房面积：</span><span class="View">{{ d.management_house_area }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName"><span class="k">观测场面积：</span><span class="View">{{ d.observation_field_area }}</span></div>
            <div class="ClassName"><span class="k">报汛级别：</span><span class="View">{{ d.flood_report_level }}</span></div>
            <div class="ClassName"><span class="k">经度(E)：</span><span class="View">{{ d.longitude_e }}</span></div>
            <div class="ClassName"><span class="k">纬度(N)：</span><span class="View">{{ d.latitude_n }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName"><span class="k">监测方式：</span><span class="View">{{ d.monitoring_method }}</span></div>
            <div class="ClassName"><span class="k">数据传输方式：</span><span class="View">{{ d.data_transmission_mode }}</span></div>
            <div class="ClassName"><span class="k">测站地址：</span><span class="View">{{ d.station_address }}</span></div>
            <div class="ClassName"><span class="k">管理机构：</span><span class="View">{{ d.management_agency }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName full"><span class="k">观测项目：</span><span class="View">{{ d.observation_items }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName full"><span class="k">建设项目：</span><span class="View">{{ d.construction_project }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName full"><span class="k">水文监测环境保护范围：</span><span class="View">{{ d.hydrological_monitoring_environment_protection_scope }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName full"><span class="k">测站位置特点：</span><span class="View">{{ d.station_location_characteristics }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName full"><span class="k">测验河段特征：</span><span class="View">{{ d.measurement_reach_characteristics }}</span></div>
          </div>
        </div>
      </div>

      <!-- 2 特征值 -->
      <div class="section-block">
        <div :id="'biz-sec-1'" class="ListTitle" @click="toggle(1)">
          <span class="ysts-numorder">2</span>特征值
          <span class="collapse-icon">{{ collapsed[1] ? '+' : '−' }}</span>
        </div>
        <div v-show="!collapsed[1]" class="sec-body">
          <div class="irow">
            <div class="ClassName half"><span class="k">水位编码：</span><span class="View">{{ c.water_level_code }}</span></div>
            <div class="ClassName half"><span class="k">降蒸编码：</span><span class="View">{{ c.evaporation_code }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName full"><span class="k">现流量测验方法：</span><span class="View">{{ c.current_flow_measurement_method }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">多年平均径流量：</span><span class="View">{{ c.multi_year_average_annual_runoff }}</span></div>
            <div class="ClassName half"><span class="k">统计时段：</span><span class="View">{{ c.multi_year_average_annual_runoff_year }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">历史最大年径流量：</span><span class="View">{{ c.historical_max_annual_runoff }}</span></div>
            <div class="ClassName half"><span class="k">出现年份：</span><span class="View">{{ c.historical_max_annual_runoff_year }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">历史最小年径流量：</span><span class="View">{{ c.historical_min_annual_runoff }}</span></div>
            <div class="ClassName half"><span class="k">出现年份：</span><span class="View">{{ c.historical_min_annual_runoff_year }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">历史最高水位：</span><span class="View">{{ c.historical_highest_water_level }}</span></div>
            <div class="ClassName half"><span class="k">出现日期：</span><span class="View">{{ c.historical_highest_water_level_date }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">历史最低水位：</span><span class="View">{{ c.historical_lowest_water_level }}</span></div>
            <div class="ClassName half"><span class="k">出现日期：</span><span class="View">{{ c.historical_lowest_water_level_date }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">历史最大年降水量：</span><span class="View">{{ c.historical_max_annual_precipitation }}</span></div>
            <div class="ClassName half"><span class="k">出现年份：</span><span class="View">{{ c.historical_max_annual_precipitation_year }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">多年平均降水量：</span><span class="View">{{ c.multi_year_average_annual_precipitation }}</span></div>
            <div class="ClassName half"><span class="k">统计时段：</span><span class="View">{{ c.statistical_period_precipitation }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">历史最大年蒸发量：</span><span class="View">{{ c.historical_max_annual_evaporation }}</span></div>
            <div class="ClassName half"><span class="k">出现年份：</span><span class="View">{{ c.historical_max_annual_evaporation_year }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">多年平均蒸发量：</span><span class="View">{{ c.multi_year_average_annual_evaporation }}</span></div>
            <div class="ClassName half"><span class="k">统计时段：</span><span class="View">{{ c.statistical_period_evaporation }}</span></div>
          </div>
          <div class="irow">
            <div class="ClassName half"><span class="k">历史最高水温：</span><span class="View">{{ c.historical_highest_water_temperature }}</span></div>
            <div class="ClassName half"><span class="k">历史最低水温：</span><span class="View">{{ c.historical_lowest_water_temperature }}</span></div>
          </div>
        </div>
      </div>

      <!-- 3 主要任务 -->
      <div class="section-block">
        <div :id="'biz-sec-2'" class="ListTitle" @click="toggle(2)">
          <span class="ysts-numorder">3</span>主要任务
          <span class="collapse-icon">{{ collapsed[2] ? '+' : '−' }}</span>
        </div>
        <div v-show="!collapsed[2]" class="sec-body">
          <div class="irow">
            <div class="ClassName full"><span class="View text">{{ info.main_task }}</span></div>
          </div>
        </div>
      </div>

      <!-- 4 功能作用 -->
      <div class="section-block">
        <div :id="'biz-sec-3'" class="ListTitle" @click="toggle(3)">
          <span class="ysts-numorder">4</span>功能作用
          <span class="collapse-icon">{{ collapsed[3] ? '+' : '−' }}</span>
        </div>
        <div v-show="!collapsed[3]" class="sec-body">
          <div class="irow">
            <div class="ClassName full"><span class="View text">{{ info.function_role }}</span></div>
          </div>
        </div>
      </div>

      <!-- 5 历史沿革 -->
      <div class="section-block">
        <div :id="'biz-sec-4'" class="ListTitle" @click="toggle(4)">
          <span class="ysts-numorder">5</span>历史沿革
          <span class="collapse-icon">{{ collapsed[4] ? '+' : '−' }}</span>
        </div>
        <div v-show="!collapsed[4]" class="sec-body">
          <table class="hist-tb">
            <thead>
              <tr>
                <th>设立或变动</th>
                <th>发生年月</th>
                <th>测站名称</th>
                <th>站别</th>
                <th>领导机关</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(r, i) in histRows" :key="i">
                <td>{{ r.event }}</td>
                <td>{{ r.date }}</td>
                <td>{{ r.station_name_at_time }}</td>
                <td>{{ r.station_type }}</td>
                <td>{{ r.leading_authority }}</td>
                <td>{{ r.remark || '' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 右侧悬浮标签导航 -->
    <div class="section-tabs-right" :class="{ collapsed: isCollapsed }">
      <span class="toggle-btn" @click="isCollapsed = !isCollapsed">{{ isCollapsed ? '‹' : '›' }}</span>
      <template v-if="!isCollapsed">
        <span
          v-for="(tab, index) in tabs"
          :key="index"
          class="tab-item"
          :class="{ active: activeTab === index }"
          @click="scrollToSection(index)"
        >{{ tab }}</span>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { stationByCode, hashStr } from '@/data/stationNetwork'
import { baseInfo } from '@/data/stationProfile'

const props = defineProps({
  stcd: { type: String, default: '' },
  stnm: { type: String, default: '' }
})
const pStcd = inject('stcd', null)
const stcd = computed(() => props.stcd || (pStcd && pStcd.value) || '')

const tabs = ['基础资料', '特征值', '主要任务', '功能作用', '历史沿革']
const activeTab = ref(0)
const isCollapsed = ref(false)
const collapsed = ref([false, false, false, false, false])
const formRef = ref(null)

function toggle(i) { collapsed.value[i] = !collapsed.value[i] }
function scrollToSection(i) {
  activeTab.value = i
  const el = document.getElementById('biz-sec-' + i)
  const form = formRef.value
  if (el && form) {
    const top = el.getBoundingClientRect().top - form.getBoundingClientRect().top + form.scrollTop
    form.scrollTo({ top: top - 2, behavior: 'smooth' })
  }
}

const info = computed(() => {
  const s = stationByCode(stcd.value)
  return s ? baseInfo(s) : {}
})

function fmtCoord(v) {
  const n = Math.abs(Number(v))
  if (!isFinite(n)) return '—'
  const d = Math.floor(n)
  const mf = (n - d) * 60
  const m = Math.floor(mf)
  const sec = ((mf - m) * 60).toFixed(1)
  return `${d}° ${m}′ ${sec}″`
}

/* 基础资料 */
const d = computed(() => {
  const b = info.value
  const s = stationByCode(stcd.value) || {}
  return {
    station_code: b.stcd || s.code || '—',
    level: b.station_grade || '一般水文测站',
    establishment_date: b.st_estb || `${s.year || ''}`,
    station_type: b.stcl || s.cat || '—',
    river_location: b.river_name || s.riv || '—',
    bank_side: b.bank || '—',
    basin: b.bsnm === '太湖流域' ? '太湖' : (b.bsnm || '太湖'),
    water_system: b.rvnm || s.system || '—',
    inflow_river: '长江',
    gauge_house_area: b.pavilion_area || '—',
    land_area: b.land_area || '—',
    management_house_area: b.house_area || '—',
    observation_field_area: b.obs_field_area || '—',
    flood_report_level: b.flood_level || '—',
    longitude_e: fmtCoord(s.lon),
    latitude_n: fmtCoord(s.lat),
    monitoring_method: b.base_mode || '自动监测',
    data_transmission_mode: b.data_way || '4G',
    station_address: b.address || '—',
    management_agency: b.manage_sw_brname || b.unit || s.unit || '—',
    observation_items: b.test_item || (s.elems || []).join('、') || '—',
    construction_project: b.project_name || '—',
    hydrological_monitoring_environment_protection_scope: b.env_desc || '—',
    station_location_characteristics: b.pos_feature || '—',
    measurement_reach_characteristics: b.river_feature || '—'
  }
})

/* 特征值 */
const c = computed(() => {
  const s = stationByCode(stcd.value) || {}
  const b = info.value
  const h = hashStr((s.code || '') + 'cv')
  return {
    water_level_code: b.wl_code || s.code || '—',
    evaporation_code: b.rain_code || '—',
    current_flow_measurement_method: b.multi_flow_method || 'H-ADCP',
    multi_year_average_annual_runoff: `${60 + (h % 160)} 亿 m³`,
    multi_year_average_annual_runoff_year: '2007-2023年',
    historical_max_annual_runoff: `${200 + (h % 90)} 亿 m³`,
    historical_max_annual_runoff_year: `${2014 + (h % 10)} 年`,
    historical_min_annual_runoff: `${40 + (h % 50)} 亿 m³`,
    historical_min_annual_runoff_year: `${1990 + (h % 12)} 年`,
    historical_highest_water_level: `${(4 + (h % 20) / 10).toFixed(2)}m`,
    historical_highest_water_level_date: '2021.7.26',
    historical_lowest_water_level: `${(0.8 + (h % 6) / 10).toFixed(2)}m`,
    historical_lowest_water_level_date: '1996.1.5',
    historical_max_annual_precipitation: `${1600 + (h % 300)}.0mm`,
    historical_max_annual_precipitation_year: '1999 年',
    multi_year_average_annual_precipitation: `${1100 + (h % 180)}.1mm`,
    statistical_period_precipitation: '1990-2023 年',
    historical_max_annual_evaporation: `${880 + (h % 90)}.7mm`,
    historical_max_annual_evaporation_year: '2013 年',
    multi_year_average_annual_evaporation: `${780 + (h % 80)}.7mm`,
    statistical_period_evaporation: '2006-2023 年',
    historical_highest_water_temperature: `${(33 + (h % 3)).toFixed(1)}℃`,
    historical_lowest_water_temperature: `${(1.5 + (h % 4)).toFixed(1)}℃`
  }
})

/* 历史沿革 */
const histRows = computed(() => {
  const s = stationByCode(stcd.value)
  if (!s) return []
  const h = hashStr(s.code + 'hist')
  const rows = [{
    event: '设立',
    date: `${s.year}.${1 + (h % 12)}`,
    station_name_at_time: s.nm,
    station_type: s.cat,
    leading_authority: s.unit,
    remark: ''
  }]
  if (h % 2 === 0) {
    rows.push({
      event: '更改站名',
      date: `${s.year + 6}.1`,
      station_name_at_time: s.nm,
      station_type: s.cat,
      leading_authority: s.unit,
      remark: ''
    })
  }
  return rows
})
</script>

<style scoped>
.biz { position: relative; height: 100%; display: flex; gap: 10px; overflow: hidden; }
.form1 { flex: 1; min-width: 0; height: 100%; overflow-y: auto; padding: 2px 40px 18px 4px; box-sizing: border-box; }

.section-block { margin-bottom: 10px; }
.ListTitle {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  font-size: 14px;
  font-weight: 700;
  color: #245c85;
  cursor: pointer;
  background: #f2f7fd;
  border: 1px solid #e2edf8;
  border-radius: 4px;
  user-select: none;
}
.ysts-numorder {
  width: 22px;
  height: 22px;
  flex: none;
  border-radius: 50%;
  background: #017de4;
  color: #fff;
  font-size: 12px;
  line-height: 22px;
  text-align: center;
}
.collapse-icon { margin-left: auto; font-size: 15px; font-weight: 700; color: #7a8fa5; }

.sec-body { padding: 8px 4px 2px; }
.irow { display: flex; gap: 10px; margin-bottom: 6px; }
.ClassName {
  flex: 1;
  min-width: 0;
  min-height: 42px;
  display: flex;
  align-items: center;
  background: #f7fafd;
  border: 1px solid #e9f0f7;
  border-radius: 3px;
  padding: 8px 12px;
  font-size: 13px;
  line-height: 1.55;
  box-sizing: border-box;
}
.ClassName.half { flex: 0 0 calc(50% - 5px); }
.ClassName.full { flex: 1 1 100%; }
.ClassName .k { flex: none; color: #7a8fa5; }
.ClassName .View { color: #17324a; font-weight: 700; word-break: break-all; margin-left: 2px; }
.ClassName .View.text { color: #35506a; font-weight: 500; margin-left: 0; line-height: 1.75; }

.hist-tb { width: 100%; border-collapse: collapse; font-size: 13px; }
.hist-tb th, .hist-tb td { border: 1px solid #e6edf5; padding: 8px 6px; text-align: center; }
.hist-tb th { background: #eef5fc; color: #35506a; font-weight: 600; white-space: nowrap; }
.hist-tb td { color: #35506a; }

/* 右侧悬浮标签导航 */
.section-tabs-right {
  position: absolute;
  right: 2px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  z-index: 10;
  border: 1px solid #cfe0f2;
  border-radius: 5px 0 0 5px;
  border-right: none;
  overflow: hidden;
  background: #fff;
  box-shadow: -1px 2px 8px rgba(20, 50, 80, .08);
}
.section-tabs-right.collapsed { width: 26px; }
.toggle-btn {
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #017de4;
  font-size: 14px;
  background: #f2f7fd;
  border-bottom: 1px solid #e2edf8;
}
.toggle-btn:hover { background: #e4f1fe; }
.tab-item {
  padding: 9px 10px;
  cursor: pointer;
  color: #5b6b7b;
  font-size: 12.5px;
  text-align: center;
  white-space: nowrap;
  border-bottom: 1px solid #eef2f6;
  transition: background .12s, color .12s;
}
.tab-item:last-child { border-bottom: none; }
.tab-item:hover { color: #017de4; background: #f5f9ff; }
.tab-item.active { color: #017de4; background: #eaf4fe; font-weight: 700; }
</style>
