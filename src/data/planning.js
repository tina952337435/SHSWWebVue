/**
 * 站网规划任务管理演示数据
 * 口径参照评审会：以五年规划 / 专项规划为主线，记录规划内容、逐年计划、完成情况、
 * 规划评估、批复投资、实际投资、完成金额等原始台账。
 */
export const PLAN_TYPES = ['全部', '五年规划', '专项规划']

export const PLANS = [
  {
    id: 'p135',
    name: '上海市水文站网建设“十三五”规划',
    type: '五年规划',
    period: '2016—2020',
    content: '新建水文站 18 站、改建水位站 32 站、更新雨量站 45 站',
    newSt: 18,
    rebuildSt: 77,
    approved: 28600,
    actual: 27100,
    paid: 26480,
    status: '已完成',
    eval: '通过评估，站网密度提升至 0.42 站/百km²',
    unit: '站网管理科'
  },
  {
    id: 'p145',
    name: '上海市水文站网建设“十四五”规划',
    type: '五年规划',
    period: '2021—2025',
    content: '新建水文站 25 站、改建水位站 48 站、改建雨量站 60 站、新建水质站 12 站',
    newSt: 37,
    rebuildSt: 108,
    approved: 46500,
    actual: 43800,
    paid: 40260,
    status: '已完成',
    eval: '待开展终期评估，站网覆盖率 96.5%',
    unit: '站网管理科'
  },
  {
    id: 'p155',
    name: '上海市水文站网建设“十五五”规划',
    type: '五年规划',
    period: '2026—2030',
    content: '规划新建水文站 20 站、改建 30 站，完善长江口及骨干河道巡测站网',
    newSt: 20,
    rebuildSt: 30,
    approved: 52000,
    actual: 6200,
    paid: 5200,
    status: '在建',
    eval: '尚未评估',
    unit: '站网管理科'
  },
  {
    id: 'pinfra',
    name: '上海市水文基础设施提升工程',
    type: '专项规划',
    period: '2023—2027',
    content: '水文测报能力提升：改建测站 88 站、新建自动监测断面 16 处',
    newSt: 16,
    rebuildSt: 88,
    approved: 21800,
    actual: 16350,
    paid: 15200,
    status: '在建',
    eval: '年度评估：进度符合预期',
    unit: '站网管理科'
  },
  {
    id: 'pmod',
    name: '上海市水文现代化规划（2024—2035）',
    type: '专项规划',
    period: '2024—2035',
    content: '到 2035 年建成现代化水文站网体系，新建/改建站点 120 站，测雨雷达 4 部',
    newSt: 60,
    rebuildSt: 60,
    approved: 96000,
    actual: 18400,
    paid: 16800,
    status: '在建',
    eval: '尚未评估',
    unit: '站网管理科'
  },
  {
    id: 'pwater',
    name: '上海市现代水网水文监测配套专项',
    type: '专项规划',
    period: '2025—2028',
    content: '围绕现代水网节点布设水位、流量监测站点 28 站',
    newSt: 28,
    rebuildSt: 0,
    approved: 12800,
    actual: 2400,
    paid: 2100,
    status: '规划',
    eval: '尚未评估',
    unit: '规划科'
  }
]

export const PLAN_STATUS = ['规划', '在建', '已完成', '延期']

/** 建设阶段标签（规划站 / 在建站 / 已启用站 / 历史停用站） */
export const STAGE_TAGS = [
  { k: '规划站', n: '规划站', count: 86, desc: '纳入“十五五”及专项规划、尚未开工的站点' },
  { k: '在建站', n: '在建站', count: 34, desc: '已批复开工、正在建设中的站点' },
  { k: '已启用站', n: '已启用站', count: 718, desc: '现状在册运行的水文测站' },
  { k: '历史停用站', n: '历史停用站', count: 26, desc: '历年撤站、停测的历史测站' }
]

/** 一镇一站覆盖率专题（按行政区） */
export const TOWN_COVERAGE = [
  { dist: '浦东新区', towns: 36, covered: 35 },
  { dist: '闵行区', towns: 14, covered: 14 },
  { dist: '嘉定区', towns: 12, covered: 12 },
  { dist: '宝山区', towns: 12, covered: 11 },
  { dist: '松江区', towns: 17, covered: 17 },
  { dist: '青浦区', towns: 11, covered: 11 },
  { dist: '奉贤区', towns: 13, covered: 12 },
  { dist: '金山区', towns: 11, covered: 10 },
  { dist: '崇明区', towns: 18, covered: 16 }
]
