/**
 * 系统菜单结构
 * 顶栏一级菜单（7 项）+ 水资源评价二级菜单（6 项）
 */

export const SYS_TITLE = '上海市水文行业综合业务管理系统'

export const MODULES = [
  { k: 'jsc', n: '驾驶舱', d: '综合态势驾驶舱 · 独立大屏', icon: '✈', href: 'http://47.99.86.232:8047/' },
  { k: 'home', n: '平台首页', d: '门户首页 · 综合态势与业务入口', icon: '⌂' },
  { k: 'zw', n: '站网管理', d: '监测站网台账 · 站点布设与档案维护', icon: '⛭' },
  { k: 'swjc', n: '水文监测', d: '雨量 / 水位 / 流量实时监测与站点管理', icon: '◈' },
  { k: 'swyb', n: '水情预报', d: '洪水预报 · 预警发布与会商', icon: '☁', drop: true },
  { k: 'szjg', n: '水质监管', d: '断面水质监测 · 指标与达标评价', icon: '≈' },
  { k: 'zp', n: '水资源评价', d: '水资源量计算 · 出入境评价 · 生态流量监测', icon: '◉' },
  { k: 'swzb', n: '水文整编', d: '资料整编 · 图表与成果报表', icon: '▤' }
]

export const SUBMENUS = {
  zw: [
    { k: 'gis', n: '站网一张图', s: '测站分布 · 可视化测站 · 专题图导出', st: 'done' },
    { k: 'stations', n: '测站管理', s: '测站台账 · 标签化 · 自定义统计', st: 'done' },
    { k: 'stat', n: '统计分析', s: '站网构成 · 水系分布 · 站类管理', st: 'done' },
    { k: 'sb', n: '设施设备管理', s: '设备台账 · 状态预警 · 更换工单联动', st: 'done' },
    { k: 'jz', n: '规划任务管理', s: '五年规划 · 专项规划 · 投资与完成情况台账', st: 'done' },
    // 水文统计调查（数据录入/审核/综合查询）本期先从菜单撤下，页面与路由保留，后续可随时恢复
    // { k: 'tjdc', n: '水文统计调查', s: '年报填报 · 数据审核 · 综合查询', st: 'done' },
    { k: 'gd', n: '工单系统', s: '巡检工单 · 记录模板 · 多维统计', st: 'done' },
    {
      k: 'cb',
      n: '船舶管理',
      s: '船舶台账 · 用船登记 · 维修用油 · 船员管理',
      st: 'done',
      children: [
        { k: 'ledger', n: '船舶台账', path: '/zw/cb/ledger', s: '船舶档案 · 证件临期', st: 'done' },
        { k: 'apply', n: '用船登记', path: '/zw/cb/apply', s: '月度航行记录表', st: 'done' },
        { k: 'repair', n: '维修台账', path: '/zw/cb/repair', s: '船舶维修记录', st: 'done' },
        { k: 'fuel', n: '用油台账', path: '/zw/cb/fuel', s: '船用油卡使用统计', st: 'done' },
        { k: 'stats', n: '统计分析', path: '/zw/cb/stats', s: '航行与用油统计', st: 'done' },
        { k: 'crew', n: '船员管理', path: '/zw/cb/crew', s: '船员基本信息与证书', st: 'done' }
      ]
    },
    { k: 'sp', n: '松浦大桥站数字展示', s: '松浦大桥站数字孪生展示', st: 'done', href: 'http://47.99.86.232:8052/' },
    { k: 'bz', n: '标准规范规程', s: '标准检索 · 分级分类 · 原文查阅', st: 'done' },
    { k: 'group', n: '测站自定义分组', s: '自定义分组 · 测站归类管理', st: 'done' }
  ],
  zp: [
    {
      k: 'zpgl',
      n: '水资源评价管理',
      s: '水资源量一张图 · 三调数据 · 历年公报 · 降水等值面 · 模型计算 · 年报',
      st: 'done',
      children: [
        { k: 'wmap', n: '水资源量一张图', s: '进出水量 · 地表/地下水资源量 · 分区着色', st: 'done' },
        { k: 'sanc', n: '三调数据', s: '三调成果查询 · 多指标 · 多年对比', st: 'done' },
        { k: 'gongbao', n: '历年公报', s: '历年水资源公报指标查询', st: 'done' },
        { k: 'rainiso', n: '降水等值面', s: '降雨等值面 · 站点分布 · 分级图例', st: 'done' },
        { k: 'model', n: '模型计算', s: '按月提取模型成果 · 与人工结果对比', st: 'done' },
        { k: 'annual', n: '年报', s: '年报归档 · 文件上传 / 下载 / 查询', st: 'done' }
      ]
    },
    {
      k: 'stll',
      n: '生态流量(水位)管理',
      s: '监测总览 · 统计分析 · 调度记录 · 月报 · 质控管理',
      st: 'done',
      children: [
        { k: 'stllov', n: '监测总览', s: '实时水位流量 · 达标与告警状态', st: 'done' },
        { k: 'stllmulti', n: '多站统计分析', s: '选定时段 · 各断面特征值统计', st: 'done' },
        { k: 'stllstat', n: '单站统计分析', s: '单断面过程线 · 分期统计', st: 'done' },
        { k: 'slldispatch', n: '调度记录', s: '调度报备记录 · 上报流程', st: 'done' },
        { k: 'stllflow', n: '预警流程', s: '待监测预警方案发文后补充', st: 'pending' },
        { k: 'stllreport', n: '月报', s: '月报记录管理 · 生成 / 预览 / 下载', st: 'done' },
        { k: 'stllqc', n: '质控管理', s: '区县确认断面水位 · 按日进度 / 归档', st: 'done' }
      ]
    }
  ],
  swjc: [
    { k: 'yt', n: '水文一张图', s: '全要素实时感知 · 综合情况与告警', st: 'done' },
    { k: 'dq', n: '水文数据查询', s: '单站要素查询 · 过程线 · 明细表', st: 'done' },
    { k: 'ycx', n: '河道水位沿程线', s: '河道沿程水位对比 · 时间回放', st: 'done' },
    {
      k: 'sqfx',
      n: '水情分析',
      s: '单站/多站水位对比 · 排名 · 历史时段与极值',
      st: 'pending',
      children: [
        { k: 'dzdn', n: '单站多年水位对比', s: '待后续建设', st: 'pending' },
        { k: 'dzty', n: '多站同期水位对比', s: '待后续建设', st: 'pending' },
        { k: 'zgswpm', n: '各站最高水位排名', s: '待后续建设', st: 'pending' },
        { k: 'lnsddb', n: '多年历史时段对比', s: '待后续建设', st: 'pending' },
        { k: 'jzdb', n: '极值对比', s: '待后续建设', st: 'pending' }
      ]
    },
    {
      k: 'yqfx',
      n: '雨情分析',
      s: '雨量特征值 · 多站雨情 · 时段与多年降雨分析',
      st: 'pending',
      children: [
        { k: 'qsyltz', n: '全市雨量特征值统计', s: '待后续建设', st: 'pending' },
        { k: 'qyyltz', n: '区域雨量特征值统计', s: '待后续建设', st: 'pending' },
        { k: 'dzyqfx', n: '多站雨情分析', s: '待后续建设', st: 'pending' },
        { k: 'sdjyfx', n: '时段降雨分析', s: '待后续建设', st: 'pending' },
        { k: 'dzdyjy', n: '单站多年降雨分析', s: '待后续建设', st: 'pending' },
        { k: 'gzzdylpm', n: '各站最大雨量排名', s: '待后续建设', st: 'pending' }
      ]
    },
    {
      k: 'llfx',
      n: '流量分析',
      s: '多站同期流量对比 · 单站多年流量对比',
      st: 'pending',
      children: [
        { k: 'dztyll', n: '多站同期流量对比', s: '待后续建设', st: 'pending' },
        { k: 'dzdyll', n: '单站多年流量对比', s: '待后续建设', st: 'pending' }
      ]
    },
    // 主要断面流量实时感知暂从菜单撤下，页面与路由保留，后续可随时恢复
    // { k: 'rt', n: '主要断面流量实时感知', s: '全站流量与流向一张图', st: 'done' },
    { k: 'brmgr', n: '边界来水监测月报', s: '边界来水量月度统计 · 生成与归档', st: 'done' },
    { k: 'swannual', n: '水文年度报告', s: '年度报告记录管理 · 生成 / 预览 / 下载', st: 'done' }
  ],
  szjg: [
    { k: 'szgis', n: '水质一张图', s: '断面与在线站分布 · 专题场景 · 热力图', st: 'done' },
    { k: 'szcx', n: '水质数据查询', s: '按时间查询全站各项指标数据', st: 'done' },
    {
      k: 'szpj',
      n: '水质评价',
      s: '评价统计 · 放江影响 · 人工评价 · 标准查阅 · 自动评价配置',
      st: 'done',
      children: [
        { k: 'pjstat', n: '评价统计', s: '时段类别统计 · 分行政区优Ⅲ类比例', st: 'done' },
        { k: 'pjfj', n: '放江影响', s: '放江日 / 降雨日 / 劣Ⅴ类日 日历表', st: 'done' },
        { k: 'pjrp', n: '人工评价', s: '人工站数据导入与评价', st: 'done' },
        { k: 'pjstd', n: '评价标准查阅', s: 'GB3838 标准限值查阅', st: 'done' },
        { k: 'pjcfg', n: '自动评价配置', s: '站点与评价标准对应关系', st: 'done' }
      ]
    },
    {
      k: 'sjsh',
      n: '数据审查',
      s: '数据审核 · 校验规则',
      st: 'done',
      children: [
        { k: 'sjhb', n: '数据审核', s: '按单位/站点/时间逐项审核监测数据', st: 'done' },
        { k: 'sjrz', n: '审核日志', s: '数据修改与审核操作记录', st: 'done' },
        { k: 'sjjz', n: '校验规则', s: '按站点/指标配置上下限与校验阈值', st: 'done' }
      ]
    },
    {
      k: 'jcjg',
      n: '水质监测成果',
      s: '水质自动监测月报 · 骨干河湖水质分析报告 · 自定义图表',
      st: 'done',
      children: [
        { k: 'szyyb', n: '水质自动监测月报', s: '自动站月度评价 · 月报生成与归档', st: 'done' },
        { k: 'gghh', n: '骨干河湖水质分析报告', s: '骨干河湖水质分析 · 报告生成与归档', st: 'done' },
        { k: 'zdtu', n: '自定义图表', s: '拖拽图表画布 · 换类型/换色/换数据口径', st: 'done' }
      ]
    },
    {
      k: 'cszb',
      n: '城市水保站',
      s: '数据审核 · 数据管理 · 统计分析',
      st: 'done',
      children: [
        { k: 'cszbsh', n: '数据审核', s: '监测数据审核 · 修改留痕 · 日志', st: 'done' },
        { k: 'cszbgl', n: '数据管理', s: '导入 · 编辑 · 删除', st: 'done' },
        { k: 'cszbtj', n: '统计分析', s: '污染物通量 · 雨量/泵站日放江量关联分析', st: 'done' }
      ]
    }
  ],
  swyb: [
    {
      k: 'zh',
      n: '水情综合应用',
      s: '实时雨情 · 水位 · 潮位总览与超警提示',
      st: 'done',
      children: [
        {
          k: 'zhxx',
          n: '综合信息',
          children: [
            { k: 'sq', n: '水情' },
            {
              k: 'yq',
              n: '雨情',
              tabs: [
                { label: '实时', img: 'yq_rt.png' },
                { label: '等值面绘制', img: 'yq_dzm.png' }
              ]
            },
            {
              k: 'gq',
              n: '工情',
              tabs: [
                { label: '实时', img: 'gq_rt.png' },
                { label: '预测放江', img: 'gq_ycfj.png' }
              ]
            },
            { k: 'zsyb', n: '增水预报' },
            { k: 'qxyb', n: '气象预报' },
            { k: 'windy', n: 'Windy' },
            { k: 'tflj', n: '台风路径' },
            { k: 'yjyx', n: '应急响应' }
          ]
        },
        {
          k: 'sqyc',
          n: '水情预测',
          children: [
            {
              k: 'mxys',
              n: '模型演算',
              children: [
                { k: 'mxys1', n: '模型演算' },
                { k: 'zdyb', n: '自动预报配置' },
                { k: 'jxcb', n: '精细化潮位边界' }
              ]
            },
            {
              k: 'yscg',
              n: '演算成果',
              children: [
                { k: 'hwsq', n: '河网水位超警分析' },
                { k: 'hwss', n: '河网水势分析' },
                { k: 'hwll', n: '河网流量分析' },
                { k: 'sph', n: '水利片区水量交换' },
                { k: 'dbz', n: '代表站水位分析' },
                { k: 'cgbg', n: '成果报告' }
              ]
            },
            {
              k: 'fadb',
              n: '方案对比',
              children: [
                { k: 'fadbfx', n: '方案对比分析' },
                { k: 'lsfagl', n: '历史方案管理' }
              ]
            }
          ]
        },
        {
          k: 'sqtj',
          n: '水情统计',
          children: [
            {
              k: 'sqfx',
              n: '水情分析',
              children: [
                { k: 'sdcj', n: '时段超警统计' },
                { k: 'dbzcj', n: '代表站超警水位分析' }
              ]
            },
            {
              k: 'yqfx',
              n: '雨情分析',
              children: [
                { k: 'mysl', n: '面雨量小时过程' },
                { k: 'qsz', n: '全市雨量特征值统计' }
              ]
            },
            {
              k: 'cxlfx',
              n: '槽蓄量分析',
              children: [
                { k: 'jtcx', n: '静态槽蓄量计算' },
                { k: 'dtcx', n: '动态槽蓄量计算' }
              ]
            },
            {
              k: 'llfx',
              n: '流量分析',
              children: [
                { k: 'dztq', n: '多站同期流量对比' },
                { k: 'dzduo', n: '单站多年流量对比' }
              ]
            }
          ]
        },
        {
          k: 'sqtb',
          n: '水情通报',
          children: [
            {
              k: 'sqkb',
              n: '水情快报',
              children: [
                { k: 'kbsc', n: '快报生成' },
                { k: 'kbjl', n: '快报记录' }
              ]
            },
            { k: 'sqyb', n: '水情月报' },
            { k: 'sqybjb', n: '水情月报简报' },
            { k: 'myq', n: '梅雨期总结报告' },
            { k: 'xq', n: '汛期总结报告' }
          ]
        },
        {
          k: 'tfb',
          n: '台风专报',
          children: [
            { k: 'fbcz', n: '风暴潮预报专报' },
            { k: 'szh', n: '苏州河水位预测' }
          ]
        },
        {
          k: 'xtgl',
          n: '系统管理',
          children: [
            { k: 'yhz', n: '用户组' },
            { k: 'yhxx', n: '用户信息管理' },
            { k: 'cdgl', n: '系统菜单管理' }
          ]
        }
      ]
    },
    {
      k: 'tffx',
      n: '历史台风水情特征分析',
      s: '多场次对比 · 特征值统计',
      st: 'done',
      children: [
        {
          k: 'lstf',
          n: '历史台风',
          children: [
            { k: 'tfxx', n: '台风信息' },
            { k: 'tfxs', n: '台风相似分析' },
            { k: 'ztgl', n: '专题管理' },
            { k: 'ztfb', n: '专题发布' },
            { k: 'ztfl', n: '专题分类' }
          ]
        },
        {
          k: 'bysh',
          n: '暴雨增水',
          children: [
            { k: 'bsgc', n: '暴雨水位过程' },
            { k: 'bsyz', n: '暴雨水位上涨因子分析' },
            { k: 'bszf', n: '暴雨水位涨幅关系分析' }
          ]
        },
        {
          k: 'shyb',
          n: '增水预报',
          children: [
            { k: 'jygs', n: '经验公式' },
            { k: 'ybfs', n: '预报风速风向' },
            { k: 'fsyc', n: '风速风向预报增水' },
            { k: 'hscw', n: '海事潮位数据' },
            { k: 'xlzb', n: '相邻站关系预报增水' }
          ]
        }
      ]
    }
  ]
}

export const MOD_DESC = {
  zw: '站网一张图与可视化测站、测站台账与自定义统计、水文统计年报填报审核、巡检工单与船舶用船管理。',
  swjc: '接入雨量、水位、流量实时数据，提供站点运行状态监视、缺测异常提示与历史过程线查询。',
  swyb: '基于实时水情与预报模型，发布洪水预警等级，管理预警会商、预报成果签发与通知。',
  szjg: '水质监测数据汇交审查、组合查询与评价统计、监测成果报表、城市水保站专题。',
  swzb: '对各类水文基础资料进行整编，形成水位流量表、降雨成果表、特征值统计与年度整编成果。'
}
