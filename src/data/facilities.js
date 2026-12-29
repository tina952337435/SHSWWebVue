/**
 * 设施台账（与「设备」分开管理）
 * 字段与内容参照客户提供的设施表：测站/断面、设施名称、管理单位、维护周期(月)、规格、
 * 分类、数量、状态、图片、二维码；编码按「站码 + FS序号」唯一编号。
 */
import { STATIONS, hashStr } from './stationNetwork'

export const FACILITY_TYPES = [
  { k: '安全设施设备', n: '安全设施设备' },
  { k: '供电设施', n: '供电设施' },
  { k: '供水设施', n: '供水设施' },
  { k: '通讯设施', n: '通讯设施' },
  { k: '基础设施', n: '基础设施' },
  { k: '测验河段基础设施', n: '测验河段基础设施' }
]

const TEAMS = ['松浦监测中队', '吴淞监测中队', '苏州河监测中队']
const DISTRICT_UNIT_MAP = {
  浦东新区: '浦东新区水文水资源管理事务中心',
  闵行区: '闵行区水文站',
  宝山区: '宝山区水文站',
  嘉定区: '嘉定区水文站',
  金山区: '金山区水文站',
  松江区: '松江区水文站',
  青浦区: '青浦区水文勘测队',
  奉贤区: '奉贤区水文站',
  崇明区: '崇明区水文站'
}
function unitOf(st) {
  const du = DISTRICT_UNIT_MAP[st.dist]
  const h = hashStr(st.code + 'mgmt')
  if (du && h % 5 < 3) return du
  return TEAMS[h % 3]
}

/** 标准设施清单（每个测站/断面一套，数值按站码做轻微差异） */
const TPL = [
  { name: '救生衣', cycle: '', spec: '', cat: '安全设施设备', qty: 1 },
  { name: '救生绳', cycle: '每年清洁一次', spec: '', cat: '安全设施设备', qty: 1 },
  { name: '防撞警示灯', cycle: '', spec: '', cat: '安全设施设备', qty: 2 },
  { name: '市电/自发电', cycle: '', spec: '380V/220V 20kv', cat: '供电设施', qty: null },
  { name: '市政自来水', cycle: '', spec: '4分/6分管', cat: '供水设施', qty: null },
  { name: '光缆', cycle: '', spec: '', cat: '通讯设施', qty: null },
  { name: '测亭', cycle: '', spec: '钢混两层89m2', cat: '基础设施', qty: 1 },
  { name: '引桥', cycle: '', spec: '钢混5.8m*1.8m', cat: '基础设施', qty: 1 },
  { name: '防撞墩', cycle: '', spec: '钢混/钢管', cat: '基础设施', qty: 1 },
  { name: '水准点', cycle: '', spec: '三等', cat: '测验河段基础设施', qty: 5 }
]

export const FACILITIES = (() => {
  const out = []
  for (const st of STATIONS) {
    const h = hashStr(st.code + 'fac')
    const unit = unitOf(st)
    const catName = st.nm
    TPL.forEach((t, i) => {
      // 部分站点缺少个别设施，避免所有站完全一致
      if (i >= 7 && h % 4 === 0 && i !== 9) return
      const facCode = `${st.code}-FS${String(i + 1).padStart(2, '0')}`
      out.push({
        facCode,
        stcd: st.code,
        stnm: catName,
        dist: st.dist,
        slp: st.slp,
        name: t.name,
        unit,
        cycle: t.cycle || '—',
        spec: t.spec || '—',
        cat: t.cat,
        qty: t.qty != null ? t.qty : '—',
        status: '正常',
        image: '',
        // 二维码占位图：按设施编码确定性生成点阵
        qr: facCode
      })
    })
  }
  return out
})()
