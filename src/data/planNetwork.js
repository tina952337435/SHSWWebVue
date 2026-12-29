/**
 * 上海市水文现代化建设规划（2023—2035 年）—— 水文站网规划任务演示数据
 * 依据《上海市水文现代化建设规划任务分工表》（附表 2-1）中「水文站网」类别的 4 项任务、9 个项目整理；
 * 规划站点名称参考规划报告附图的各水利片区站点布局图，坐标按所属区现有测站位置做确定性偏移生成。
 */
import { STATIONS, hashStr } from './stationNetwork'

export const PLAN_CATEGORY = '水文站网'

/** 规划库：目前只有客户提供的《上海市水文现代化建设规划（2023—2035 年）》，后续其他规划按同结构追加即可 */
export const PLAN_LIST = [
  {
    id: 'xd2035',
    name: '上海市水文现代化建设规划（2023—2035 年）',
    period: '2023—2035',
    near: 2025,
    far: 2035,
    issued: '沪水务〔2023〕768 号（2023.10 印发）',
    status: '已印发'
  }
]

export const PLAN_TASKS = [
  { id: 't1', name: '水文设施标准化建设', projectIds: [1, 2] },
  { id: 't2', name: '加快完善入江入海监测站网', projectIds: [3] },
  { id: 't3', name: '黄浦江水系站网完善', projectIds: [4, 5, 6, 7] },
  { id: 't4', name: '长江口水文站网功能提升', projectIds: [8, 9] }
]

export const PLAN_PROJECTS = [
  { id: 1, num: 1, taskId: 't1', name: '国家基本水文测站标准化建设', entity: '市、区', stage: '近期（2025 年前）', investTotal: 3200, investDone: 3040 },
  { id: 2, num: 2, taskId: 't1', name: '专用测站及监测断面规范化建设', entity: '市、区', stage: '近期（2025 年前）', investTotal: 1800, investDone: 1440 },
  { id: 3, num: 3, taskId: 't2', name: '吴淞口水文站功能完善与入江入海主要口门监测站网建设', entity: '市、区', stage: '近期（2025 年前）', investTotal: 4600, investDone: 3910 },
  { id: 4, num: 4, taskId: 't3', name: '黄浦江干流及两翼监测站网完善', entity: '市、区', stage: '远期（2035 年前）', investTotal: 6800, investDone: 2720 },
  { id: 5, num: 5, taskId: 't3', name: '水利片区主要控制与代表站完善', entity: '市、区', stage: '近期（2025 年前）', investTotal: 3600, investDone: 2520 },
  { id: 6, num: 6, taskId: 't3', name: '圩区水情监测站网完善', entity: '区', stage: '近期（2025 年前）', investTotal: 2400, investDone: 2040 },
  { id: 7, num: 7, taskId: 't3', name: '城市水文测站建设完善', entity: '市、区', stage: '远期（2035 年前）', investTotal: 4200, investDone: 1260 },
  { id: 8, num: 8, taskId: 't4', name: '长江口区水文站网功能提升', entity: '市、区', stage: '远期（2035 年前）', investTotal: 5200, investDone: 1560 },
  { id: 9, num: 9, taskId: 't4', name: '横沙新洲及三岛片监测站网完善', entity: '市、区', stage: '远期（2035 年前）', investTotal: 3800, investDone: 760 }
]

/** 站点类型（对应报告附图图例） */
export const PLAN_STATION_TYPES = [
  { k: '水文站', n: '水文站' },
  { k: '水位站', n: '水位站' },
  { k: '水位站（待升级）', n: '水位站（待升级）' },
  { k: '雨量站', n: '雨量站' },
  { k: '水位站（水情）', n: '水位站（水情）' },
  { k: '雨量站（水情）', n: '雨量站（水情）' }
]

/** 规划类型（配色沿用系统蓝绿冷色系，避免红橙预警色） */
export const PLAN_ACTIONS = [
  { k: '规划新建', color: '#017de4' },
  { k: '规划改建', color: '#16b8b0' },
  { k: '规划维持', color: '#7b8cff' },
  { k: '信息共享', color: '#26a869' }
]
export const actionColor = (a) => (PLAN_ACTIONS.find((x) => x.k === a) || {}).color || '#5a6b7d'

/* 各项目站点池（名称参考报告附图，按所在区取现有测站位置做偏移） */
const SPECS = [
  {
    projectId: 1,
    districts: ['松江区', '黄浦区', '宝山区', '青浦区', '金山区', '奉贤区'],
    names: ['松浦大桥', '黄浦公园', '吴淞口', '米市渡', '三角渡', '沙港（二）', '大治河西闸（闸外）', '大治河东闸（闸内）', '张家浜东闸', '赵屯', '金泽', '商榻', '淀中', '马家宅', '蒋古渡', '廊下'],
    types: ['水文站', '水文站', '水位站', '水文站'],
    actions: ['规划改建', '规划改建', '规划改建', '规划维持']
  },
  {
    projectId: 2,
    districts: ['静安区', '普陀区', '虹口区', '杨浦区', '浦东新区', '闵行区', '徐汇区'],
    names: ['大场', '庙行', '江湾', '东沟', '西沟闸', '白莲泾套闸', '三林港闸（闸内）', '周浦塘闸（闸内）', '沈庄塘闸（闸外）', '六磊塘水闸', '春申塘闸（闸外）', '姚家浜水闸', '盐铁塘水闸', '金汇港北闸'],
    types: ['水位站', '水位站（待升级）', '水位站（水情）', '雨量站'],
    actions: ['规划改建', '信息共享', '规划改建', '规划新建']
  },
  {
    projectId: 3,
    districts: ['宝山区', '浦东新区', '奉贤区', '金山区'],
    names: ['吴淞（蕴）', '三岔港闸', '高浦港闸', '清水河泵闸', '高桥港套闸', '五号沟闸（闸内）', '赵家沟泵闸', '张家浜东闸', '三甲港闸（闸内）', '大治河东闸（闸内）', '芦潮港闸（闸内）', '芦潮引河闸', '航塘港闸', '南门港闸（闸内）', '南竹港南闸', '金汇港南闸', '龙泉港南闸', '张泾河出海闸'],
    types: ['水位站（待升级）', '水位站', '水文站', '雨量站（水情）'],
    actions: ['规划新建', '规划新建', '规划改建', '规划新建', '信息共享', '规划新建']
  },
  {
    projectId: 4,
    districts: ['宝山区', '徐汇区', '浦东新区', '闵行区', '松江区', '奉贤区', '金山区', '青浦区'],
    names: ['龙华港闸', '杨思闸', '张家塘泵闸', '三林港闸（闸内）', '春申塘闸（闸外）', '周浦塘闸（闸内）', '沈庄塘闸（闸外）', '六磊塘水闸', '姚家浜水闸', '盐铁塘水闸', '大治河西闸', '金汇港北闸', '南横泾闸（闸内）', '巨潮港节制闸', '南竹港北闸', '南沙港闸（闸内）', '千步泾北', '北竹港闸', '紫竹', '叶榭塘水利枢纽', '毛竹港闸', '大涨泾闸', '洞泾港闸', '油墩港闸（闸内）', '紫石泾闸（闸内）', '北泖泾南', '女儿泾水闸', '淀浦河东闸'],
    types: ['水位站', '水文站', '水位站（水情）', '雨量站'],
    actions: ['规划改建', '规划新建', '规划新建', '规划维持', '规划改建', '信息共享']
  },
  {
    projectId: 5,
    districts: ['嘉定区', '青浦区', '松江区', '金山区'],
    names: ['浏岛大桥', '盐铁塘北闸', '赵屯', '商榻北', '商榻', '淀中', '大观园', '金泽', '联农', '三和', '新元', '中洪', '枫泾工业区', '枫泾', '新义', '蒋古渡', '马家宅', '廊下', '黄姑塘闸'],
    types: ['水文站', '水位站', '水位站（待升级）', '雨量站'],
    actions: ['规划改建', '规划新建', '规划维持', '规划改建', '信息共享']
  },
  {
    projectId: 6,
    districts: ['青浦区', '松江区', '金山区', '奉贤区'],
    names: ['小汉港闸', '石塘港闸', '大莲湖闸', '莲湖闸', '莲盛', '钱盛闸', '朱枫闸', '蒸淀', '泖洋港闸', '朱家角', '淀浦河西闸', '双桥', '夏阳湖', '新谊河', '大盈', '八仙泾闸', '四号河东闸', '柴塘闸', '张泾闸', '镇南坪', '前云', '徐泾闸', '南蟠龙港闸', '凤溪', '新通波塘'],
    types: ['水位站（水情）', '水位站（水情）', '雨量站（水情）'],
    actions: ['规划新建', '规划新建', '规划改建', '信息共享']
  },
  {
    projectId: 7,
    districts: ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区', '浦东新区'],
    names: ['陆家嘴', '洋泾', '金杨新村', '世纪公园', '潍坊新村', '塘桥', '北蔡', '周家渡', '三林', '杨思', '彭浦', '大宁', '曹杨', '长风', '虹桥', '莘庄', '五角场', '新江湾城'],
    types: ['水位站', '雨量站', '水文站', '水位站（待升级）'],
    actions: ['规划新建', '规划新建', '规划改建', '规划新建', '信息共享']
  },
  {
    projectId: 8,
    districts: ['崇明区', '宝山区', '浦东新区'],
    names: ['崇明', '南门', '堡镇', '新河', '庙镇', '竖新', '陈家镇', '长兴', '横沙', '吴淞口', '外高桥', '高桥', '三甲港', '五号沟闸（闸内）'],
    types: ['水文站', '水位站', '雨量站', '水位站（待检验）'],
    actions: ['规划改建', '规划新建', '规划维持', '信息共享']
  },
  {
    projectId: 9,
    districts: ['崇明区'],
    names: ['横沙新洲', '横沙岛', '长兴岛', '圆沙', '潘石', '凤凰镇', '前卫', '创建', '东滩', '西沙', '明珠湖', '新洲东'],
    types: ['水位站', '水文站', '雨量站', '水位站（水情）'],
    actions: ['规划新建', '规划新建', '规划改建', '信息共享']
  }
]

/** 按区取现有测站作为锚点，叠加确定性偏移（约 0.5~2km）生成规划站点坐标 */
function anchorPool(districts) {
  const inD = STATIONS.filter((s) => districts.includes(s.dist))
  return inD.length ? inD : STATIONS
}

export const PLAN_STATIONS = (() => {
  const out = []
  SPECS.forEach((sp) => {
    const pool = anchorPool(sp.districts)
    sp.names.forEach((nm, i) => {
      const h = hashStr(sp.projectId + '#' + nm)
      const anchor = pool[h % pool.length]
      const dl = ((h % 200) - 100) / 100 * 0.018   // ±0.018°（约 2km）
      const dt = (((h >> 3) % 200) - 100) / 100 * 0.014
      const type = sp.types[h % sp.types.length].replace('待检验', '待升级')
      const action = sp.actions[i % sp.actions.length]
      const proj = PLAN_PROJECTS.find((p) => p.id === sp.projectId)
      out.push({
        code: `GH${String(sp.projectId).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
        name: nm,
        lon: Number((anchor.lon + dl).toFixed(6)),
        lat: Number((anchor.lat + dt).toFixed(6)),
        dist: anchor.dist,
        slp: anchor.slp,
        type,
        action,
        projectId: sp.projectId,
        taskId: proj.taskId,
        stage: proj.stage,
        entity: proj.entity,
        note: `${proj.name}`
      })
    })
  })
  return out
})()

/** 项目投资完成率（%），以及站点建设进度（已完成 / 在建 / 未开工） */
const PROJECT_PROGRESS = Object.fromEntries(PLAN_PROJECTS.map((p) => [
  p.id,
  p.investTotal ? Math.round((p.investDone / p.investTotal) * 100) : 0
]))

for (const s of PLAN_STATIONS) {
  const rate = PROJECT_PROGRESS[s.projectId] || 0
  const h = hashStr(s.code + 'pg') % 100
  s.progress = h < rate ? '已完成' : (h < rate + (100 - rate) / 2 ? '在建' : '未开工')
  s.progressRate = rate
}

export function stationsOfProject(projectId) {
  return PLAN_STATIONS.filter((s) => s.projectId === projectId)
}
export function stationsOfTask(task) {
  const ids = task.projectIds || []
  return PLAN_STATIONS.filter((s) => ids.includes(s.projectId))
}
export function projectProgress(projectId) {
  return PROJECT_PROGRESS[projectId] || 0
}
export function projectStats(projectId) {
  const list = stationsOfProject(projectId)
  const by = (k) => list.filter((s) => s.action === k).length
  const done = list.filter((s) => s.progress === '已完成').length
  const building = list.filter((s) => s.progress === '在建').length
  const p = PLAN_PROJECTS.find((x) => x.id === projectId) || {}
  return {
    total: list.length,
    new: by('规划新建'),
    rebuild: by('规划改建'),
    keep: by('规划维持'),
    share: by('信息共享'),
    done,
    building,
    notStarted: list.length - done - building,
    investTotal: p.investTotal || 0,
    investDone: p.investDone || 0,
    rate: PROJECT_PROGRESS[projectId] || 0
  }
}
