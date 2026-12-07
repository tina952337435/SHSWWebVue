import { createRouter, createWebHashHistory } from 'vue-router'
import MainLayout from '@/layout/MainLayout.vue'
import { SUBMENUS } from '@/config/menu'

// 水情预报多级菜单：叶子节点统一生成路由
// - 水情综合应用（zh）的叶子 → 图片展示页 ImgView（img 取菜单 img 字段，缺省用 key.png）
// - 历史台风水情特征分析（tffx）的叶子 → 占位页 SwybStub
const SWYB_LEAF_ROUTES = []
function walkSwyb(nodes, base, top) {
  for (const n of nodes) {
    const path = `${base}/${n.k}`
    if (n.children && n.children.length) walkSwyb(n.children, path, top)
    else {
      const isZh = top === 'zh'
      const hasTabs = isZh && Array.isArray(n.tabs) && n.tabs.length > 0
      SWYB_LEAF_ROUTES.push({
        path: path.replace(/^\//, ''),
        component: !isZh
          ? () => import('@/views/swyb/SwybStub.vue')
          : hasTabs
            ? () => import('@/views/swyb/ImgTabs.vue')
            : () => import('@/views/swyb/ImgView.vue'),
        meta: {
          mod: 'swyb',
          sub: top,
          title: n.n,
          img: isZh && !hasTabs ? (n.img || `${n.k}.png`) : undefined,
          tabs: hasTabs ? n.tabs : undefined
        }
      })
    }
  }
}
for (const top of SUBMENUS.swyb || []) walkSwyb(top.children || [], `swyb/${top.k}`, top.k)

// 某个二级模块下第一个叶子节点的路径（用于 /swyb/xxx 的落地重定向）
function firstLeafPath(topKey) {
  const top = (SUBMENUS.swyb || []).find((t) => t.k === topKey)
  const segs = ['swyb', topKey]
  let list = top?.children || []
  while (list.length) {
    const n = list[0]
    segs.push(n.k)
    list = n.children || []
  }
  return '/' + segs.join('/')
}

const routes = [
  { path: '/', redirect: '/home' },
  { path: '/720', name: 'screen720', component: () => import('@/views/Screen720.vue'), meta: { title: '综合态势大屏' } },
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: 'home', name: 'home', component: () => import('@/views/Home.vue'), meta: { mod: 'home', title: '平台首页' } },
      { path: 'zw', redirect: '/zw/gis' },
      { path: 'zw/gis', name: 'zw-gis', component: () => import('@/views/zw/StationGIS.vue'), meta: { mod: 'zw', sub: 'gis', title: '站网一张图' } },
      { path: 'zw/stations', name: 'zw-stations', component: () => import('@/views/zw/StationLedger.vue'), meta: { mod: 'zw', sub: 'stations', title: '测站管理' } },
      { path: 'zw/stat', name: 'zw-stat', component: () => import('@/views/zw/StationStats.vue'), meta: { mod: 'zw', sub: 'stat', title: '统计分析' } },
      { path: 'zw/sb', name: 'zw-sb', component: () => import('@/views/zw/FacilityManage.vue'), meta: { mod: 'zw', sub: 'sb', title: '设施设备管理' } },
      { path: 'zw/jz', name: 'zw-jz', component: () => import('@/views/zw/BuildProgress.vue'), meta: { mod: 'zw', sub: 'jz', title: '建设进展' } },
      { path: 'zw/bz', name: 'zw-bz', component: () => import('@/views/zw/Standards.vue'), meta: { mod: 'zw', sub: 'bz', title: '标准规范规程' } },
      { path: 'zw/tjdc', name: 'zw-tjdc', component: () => import('@/views/zw/StationSurvey.vue'), meta: { mod: 'zw', sub: 'tjdc', title: '水文统计调查' } },
      { path: 'zw/gd', name: 'zw-gd', component: () => import('@/views/zw/WorkOrder.vue'), meta: { mod: 'zw', sub: 'gd', title: '工单系统' } },
      { path: 'zw/cb', name: 'zw-cb', component: () => import('@/views/zw/ShipManage.vue'), meta: { mod: 'zw', sub: 'cb', title: '船舶管理' } },
      { path: 'swjc/rt', name: 'swjc-rt', component: () => import('@/views/zp/RealtimePerception.vue'), meta: { mod: 'swjc', sub: 'rt', title: '主要断面流量实时感知' } },
      { path: 'swjc/brmgr', name: 'swjc-brmgr', component: () => import('@/views/zp/BoundaryInflowReport.vue'), meta: { mod: 'swjc', sub: 'brmgr', title: '边界来水监测月报' } },
      { path: 'swjc/brgen', name: 'swjc-brgen', component: () => import('@/views/zp/BoundaryReportGen.vue'), meta: { mod: 'swjc', sub: 'brmgr', title: '边界来水监测月报 · 生成' } },
      { path: 'szjg', redirect: '/szjg/szgis' },
      { path: 'szjg/szgis', name: 'szjg-szgis', component: () => import('@/views/szjg/WaterQualityGIS.vue'), meta: { mod: 'szjg', sub: 'szgis', title: '水质一张图' } },
      { path: 'szjg/sjhb', name: 'szjg-sjhb', component: () => import('@/views/szjg/DataSubmitAudit.vue'), meta: { mod: 'szjg', sub: 'sjhb', title: '数据上报与审查' } },
      { path: 'szjg/szcx', name: 'szjg-szcx', component: () => import('@/views/szjg/WaterQuery.vue'), meta: { mod: 'szjg', sub: 'szcx', title: '水质数据查询' } },
      { path: 'szjg/szpj', name: 'szjg-szpj', component: () => import('@/views/szjg/WaterEvaluate.vue'), meta: { mod: 'szjg', sub: 'szpj', title: '水质评价' } },
      { path: 'szjg/szyyb', name: 'szjg-szyyb', component: () => import('@/views/szjg/WaterAutoReportManage.vue'), meta: { mod: 'szjg', sub: 'szyyb', title: '水质自动监测月报' } },
      { path: 'szjg/szyybg', name: 'szjg-szyybg', component: () => import('@/views/szjg/WaterAutoReportGen.vue'), meta: { mod: 'szjg', sub: 'szyybg', title: '水质自动监测月报 · 月报生成' } },
      { path: 'szjg/cszb', name: 'szjg-cszb', component: () => import('@/views/szjg/UrbanWaterConserv.vue'), meta: { mod: 'szjg', sub: 'cszb', title: '城市水保站' } },
      /* ---------- 水资源评价 → 水资源评价管理 ---------- */
      { path: 'zp/sanc', name: 'zp-sanc', component: () => import('@/views/zp/SancDataQuery.vue'), meta: { mod: 'zp', sub: 'sanc', title: '三调数据' } },
      { path: 'zp/gongbao', name: 'zp-gongbao', component: () => import('@/views/zp/ResourceQuery.vue'), meta: { mod: 'zp', sub: 'gongbao', title: '历年公报' } },
      { path: 'zp/wmap', name: 'zp-wmap', component: () => import('@/views/zp/WaterResourceMap.vue'), meta: { mod: 'zp', sub: 'wmap', title: '水资源量一张图' } },
      { path: 'zp/rainiso', name: 'zp-rainiso', component: () => import('@/views/zp/RainIsoSurface.vue'), meta: { mod: 'zp', sub: 'rainiso', title: '降水等值面' } },
      { path: 'zp/model', name: 'zp-model', component: () => import('@/views/zp/ModelCalc.vue'), meta: { mod: 'zp', sub: 'model', title: '模型计算' } },
      { path: 'zp/annual', name: 'zp-annual', component: () => import('@/views/zp/AnnualReport.vue'), meta: { mod: 'zp', sub: 'annual', title: '年报' } },

      /* ---------- 水资源评价 → 生态流量(水位)管理 ---------- */
      { path: 'zp/stll', redirect: '/zp/stllov' },
      { path: 'zp/stllov', name: 'zp-stllov', component: () => import('@/views/zp/WaterLevelMonitor.vue'), meta: { mod: 'zp', sub: 'stllov', title: '监测总览' } },
      { path: 'zp/stllmulti', name: 'zp-stllmulti', component: () => import('@/views/zp/MultiStationStats.vue'), meta: { mod: 'zp', sub: 'stllmulti', title: '多站统计分析' } },
      { path: 'zp/stllstat', name: 'zp-stllstat', component: () => import('@/views/zp/EcoFlowStats.vue'), meta: { mod: 'zp', sub: 'stllstat', title: '单站统计分析' } },
      { path: 'zp/slldispatch', name: 'zp-slldispatch', component: () => import('@/views/zp/EcoFlowWarnings.vue'), meta: { mod: 'zp', sub: 'slldispatch', title: '调度记录' } },
      { path: 'zp/stllflow', component: () => import('@/views/SubStub.vue'), meta: { mod: 'zp', sub: 'stllflow', title: '预警流程' } },
      { path: 'zp/stllreport', name: 'zp-stllreport', component: () => import('@/views/zp/EcoReportManage.vue'), meta: { mod: 'zp', sub: 'stllreport', title: '月报' } },
      { path: 'zp/stllqc', name: 'zp-stllqc', component: () => import('@/views/zp/EcoConfirmManage.vue'), meta: { mod: 'zp', sub: 'stllqc', title: '质控管理' } },

      /* ---------- 二级页面（不占菜单） ---------- */
      { path: 'zp/stlrb', name: 'zp-stlrb', component: () => import('@/views/zp/EcoFlowReport.vue'), meta: { mod: 'zp', sub: 'stllreport', title: '月报 · 生成' } },
      { path: 'zp/qrsj', name: 'zp-qrsj', component: () => import('@/views/zp/EcoConfirmData.vue'), meta: { mod: 'zp', sub: 'stllqc', title: '质控数据' } },

      /* ---------- 旧地址兼容 ---------- */
      { path: 'zp/qr', redirect: '/zp/gongbao' },
      { path: 'zp/qcmanage', redirect: '/zp/stllqc' },
      { path: 'zp/stlrmgr', redirect: '/zp/stllreport' },
      { path: 'zp/brmgr', redirect: '/swjc/brmgr' },
      { path: 'zp/brgen', redirect: '/swjc/brgen' },
      { path: 'zp/stllwarn', redirect: '/zp/slldispatch' },
      { path: 'zp/stllrule', redirect: '/zp/stllflow' },
      { path: 'swyb', redirect: firstLeafPath('zh') },
      { path: 'swyb/zh', redirect: firstLeafPath('zh') },
      { path: 'swyb/zh/zhxx', name: 'swyb-zh-zhxx', component: () => import('@/views/swyb/WaterInfoApp.vue'), meta: { mod: 'swyb', sub: 'zh', leaf: 'zhxx', title: '综合信息' } },
      { path: 'swyb/zh/sqyc', name: 'swyb-zh-sqyc', component: () => import('@/views/swyb/WaterForecast.vue'), meta: { mod: 'swyb', sub: 'zh', leaf: 'sqyc', title: '水情预测' } },
      { path: 'swyb/zh/sqtj', name: 'swyb-zh-sqtj', component: () => import('@/views/swyb/WaterStats.vue'), meta: { mod: 'swyb', sub: 'zh', leaf: 'sqtj', title: '水情统计' } },
      { path: 'swyb/zh/sqtb', name: 'swyb-zh-sqtb', component: () => import('@/views/swyb/WaterBulletin.vue'), meta: { mod: 'swyb', sub: 'zh', leaf: 'sqtb', title: '水情通报' } },
      { path: 'swyb/zh/tfb', name: 'swyb-zh-tfb', component: () => import('@/views/swyb/TyphoonReport.vue'), meta: { mod: 'swyb', sub: 'zh', leaf: 'tfb', title: '台风专报' } },
      { path: 'swyb/zh/xtgl', name: 'swyb-zh-xtgl', component: () => import('@/views/swyb/SystemManage.vue'), meta: { mod: 'swyb', sub: 'zh', leaf: 'xtgl', title: '系统管理' } },
      { path: 'swyb/hsyb', name: 'swyb-hsyb', component: () => import('@/views/swyb/FloodForecast.vue'), meta: { mod: 'swyb', sub: 'hsyb', title: '洪水预报' } },
      { path: 'swyb/tfjc', name: 'swyb-tfjc', component: () => import('@/views/swyb/TyphoonMonitor.vue'), meta: { mod: 'swyb', sub: 'tfjc', title: '台风暴雨监视' } },
      { path: 'swyb/tffx', redirect: firstLeafPath('tffx') },
      { path: 'swyb/tffx/lstf', name: 'swyb-tffx-lstf', component: () => import('@/views/swyb/TyphoonHistory.vue'), meta: { mod: 'swyb', sub: 'tffx', leaf: 'lstf', title: '历史台风' } },
      { path: 'swyb/tffx/bysh', name: 'swyb-tffx-bysh', component: () => import('@/views/swyb/StormSurge.vue'), meta: { mod: 'swyb', sub: 'tffx', leaf: 'bysh', title: '暴雨增水' } },
      { path: 'swyb/tffx/shyb', name: 'swyb-tffx-shyb', component: () => import('@/views/swyb/SurgeForecast.vue'), meta: { mod: 'swyb', sub: 'tffx', leaf: 'shyb', title: '增水预报' } },
      ...SWYB_LEAF_ROUTES,
      { path: 'swyb/yjfb', name: 'swyb-yjfb', component: () => import('@/views/swyb/ForecastWarning.vue'), meta: { mod: 'swyb', sub: 'yjfb', title: '预报预警发布' } },
      { path: 'zp/:sub', name: 'zp-sub', component: () => import('@/views/SubStub.vue'), meta: { mod: 'zp' } },
      { path: ':mod', name: 'module', component: () => import('@/views/ModuleStub.vue'), meta: {} }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/home' }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.afterEach((to) => {
  if (to.meta && to.meta.title) {
    document.title = `${to.meta.title} - 上海市水文行业综合业务管理系统`
  }
})

export default router
