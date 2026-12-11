/**
 * 生态流量（水位）实时监测 demo 数据
 * 12 个控制断面：9 个上海市重点河道（水位考核）+ 3 个国家重点河湖（流量/水位）
 * 每个断面都有「目标值」：水位断面看目标水位，流量断面看目标流量，统一参与达标 / 低于目标判定。
 */

/** 9 个上海市重点河道（水位考核） */
export const WL_SECTIONS = [
  { name: '邬家路桥', district: '浦东新区', lon: 121.560, lat: 31.120, z: 3.02, target: 2.98 },
  { name: '北桥', district: '闵行区', lon: 121.445, lat: 31.025, z: 2.74, target: 2.80 },
  { name: '罗店', district: '宝山区', lon: 121.340, lat: 31.410, z: 2.55, target: 2.50 },
  { name: '嘉定南门', district: '嘉定区', lon: 121.255, lat: 31.385, z: 2.62, target: 2.58 },
  { name: '张堰', district: '金山区', lon: 121.245, lat: 30.805, z: 2.98, target: 2.95 },
  { name: '陈坊桥', district: '松江区', lon: 121.220, lat: 31.070, z: 2.46, target: 2.52 },
  { name: '青浦南门', district: '青浦区', lon: 121.110, lat: 31.150, z: 2.90, target: 2.85 },
  { name: '南桥', district: '奉贤区', lon: 121.460, lat: 30.910, z: 2.38, target: 2.35 },
  { name: '崇明新城', district: '崇明区', lon: 121.400, lat: 31.620, z: 3.10, target: 3.05 }
]

/**
 * 3 个国家重点河湖：
 * 大通（长江上游，日均流量）、松浦大桥（日均流量 + 氯离子）、淀山湖·元荡（水位，4 站平均）
 * 大通上游站在上海境外，图上落位到西侧上游方向示意。
 */
export const WL_AUX = [
  { name: '大通', kind: 'q', lon: 120.86, lat: 31.52, q: 28500, tq: 26000, note: '长江上游 · 日均流量' },
  { name: '松浦大桥', kind: 'qc', lon: 121.306333, lat: 30.969583, q: 124, tq: 100, cl: 58, note: '黄浦江 · 日均流量 · 氯离子' },
  { name: '淀山湖·元荡', kind: 'z', lon: 120.905, lat: 31.110, z: 2.99, target: 2.98, note: '水位（4 站平均）' }
]

/** 监测时间（演示用固定时间戳） */
export const WL_TIME = '2026-11-12 10:30:00'

/** 统一取某站的考核指标：{ kind:'z'|'q', cur, tgt, unit, below } */
export function stationMetric(s) {
  if (s.z != null && s.target != null) {
    return { kind: 'z', cur: s.z, tgt: s.target, unit: 'm', below: s.z < s.target }
  }
  if (s.q != null && s.tq != null) {
    return { kind: 'q', cur: s.q, tgt: s.tq, unit: 'm³/s', below: s.q < s.tq }
  }
  return null
}

/** 是否低于目标值：水位/流量低于目标，或氯离子超限，均视为不达标 */
export function isBelow(s) {
  const m = stationMetric(s)
  const clBad = s.cl != null && s.cl > CL_LIMIT
  return (!!m && m.below) || clBad
}

/** 全部 12 个控制断面 */
export const WL_ALL = [...WL_SECTIONS, ...WL_AUX]

/* ================= 管控分类（监测总览） ================= */
export const WL_CAT = {
  eco: '跨省河湖生态流量(水位)管控断面',
  alloc: '跨省江湖水量分配控制',
  sh: '上海市重点河道控制断面'
}

/** 跨省河湖生态流量(水位)管控断面：按 水资源一级区 / 河湖 分组 */
export const WL_ECO_GROUPS = [
  {
    zone: '长江区',
    zoneSub: '（太湖流域）',
    river: '沿江跨省水系',
    sections: [
      { key: '罗店', text: '罗店' },
      { key: '嘉定南门', text: '嘉定南门' }
    ]
  },
  {
    zone: '长江区',
    zoneSub: '（太湖流域）',
    river: '杭嘉湖跨省水系',
    sections: [{ key: '张堰', text: '张堰' }]
  },
  {
    zone: '长江区',
    zoneSub: '（太湖流域）',
    river: '淀山湖·元荡',
    sections: [{ key: '淀山湖·元荡', text: '商榻、千灯浦闸、淀浦河西闸、元荡四站平均水位' }]
  },
  {
    zone: '长江区',
    zoneSub: '（太湖流域）',
    river: '黄浦江',
    sections: [{ key: '松浦大桥', text: '松浦大桥' }]
  }
]

/** 跨省江湖水量分配控制：松浦大桥（太湖流域 · 黄浦江） */
export const WL_ALLOC_GROUPS = [
  {
    basin: '太湖流域',
    river: '黄浦江',
    sections: [{ key: '松浦大桥', text: '松浦大桥' }]
  }
]

/** 上海市重点河道控制断面（9 个，dual=双控站点，同时纳入跨省河湖管控） */
export const WL_SH_LIST = [
  { key: '邬家路桥', district: '浦东新区', river: '大治河' },
  { key: '罗店', district: '宝山区', river: '练祁河', dual: true },
  { key: '北桥', district: '闵行区', river: '俞塘' },
  { key: '嘉定南门', district: '嘉定区', river: '嘉定城河', dual: true },
  { key: '张堰', district: '金山区', river: '张泾河', dual: true },
  { key: '陈坊桥', district: '松江区', river: '辰山塘' },
  { key: '青浦南门', district: '青浦区', river: '柘泽塘' },
  { key: '南桥', district: '奉贤区', river: '贝港河' },
  { key: '崇明新城', district: '崇明区', river: '老滧港' }
]

export function stationByName(name) {
  return WL_ALL.find((s) => s.name === name) || null
}

/**
 * 跨省河湖行：带合并（序号 / 水资源一级区 / 河湖 / 控制断面）信息；
 * 松浦大桥拆成「日均流量 + 氯离子」两行，指标列区分。
 */
export function ecoRows() {
  const rows = []
  let seq = 0
  WL_ECO_GROUPS.forEach((g) => {
    seq += 1
    const groupRows = []
    g.sections.forEach((sec) => {
      const st = stationByName(sec.key)
      const m = st ? stationMetric(st) : null
      const secRows = [{
        text: sec.text,
        key: sec.key,
        st,
        metric: m,
        indicator: m ? (m.kind === 'z' ? '水位' : '流量') : '—',
        below: m ? m.below : false
      }]
      if (st && st.cl != null) {
        secRows.push({
          text: sec.text,
          key: sec.key,
          st,
          metric: { kind: 'cl', cur: st.cl, tgt: CL_LIMIT, unit: 'mg/L', below: st.cl > CL_LIMIT },
          indicator: '氯离子',
          below: st.cl > CL_LIMIT
        })
      }
      secRows.forEach((r, i) => {
        r.secSpan = i === 0 ? secRows.length : 0
        groupRows.push(r)
      })
    })
    groupRows.forEach((r, i) => {
      rows.push({
        ...r,
        seq: i === 0 ? seq : '',
        span: i === 0 ? groupRows.length : 0,
        zone: g.zone,
        zoneSub: g.zoneSub,
        river: g.river
      })
    })
  })
  return rows
}

/** 跨省江湖水量分配控制行 */
export function allocRows() {
  const rows = []
  let seq = 0
  WL_ALLOC_GROUPS.forEach((g) => {
    seq += 1
    g.sections.forEach((sec, i) => {
      const st = stationByName(sec.key)
      const m = st ? stationMetric(st) : null
      rows.push({
        seq: i === 0 ? seq : '',
        span: i === 0 ? g.sections.length : 0,
        basin: g.basin,
        river: g.river,
        text: sec.text,
        key: sec.key,
        st,
        metric: m,
        indicator: m ? (m.kind === 'z' ? '水位' : '净泄流量') : '—',
        below: m ? m.below : false
      })
    })
  })
  return rows
}

/** 上海市重点河道行 */
export function shRows() {
  return WL_SH_LIST.map((x, i) => {
    const st = stationByName(x.key)
    return {
      ...st,
      idx: i + 1,
      district: x.district,
      river: x.river,
      dual: !!x.dual,
      metric: st ? stationMetric(st) : null,
      below: st ? isBelow(st) : false
    }
  })
}

const fmt = (v, d = 2) => (v == null ? '—' : Number(v).toFixed(d))

/** 明细表行（9 个上海市重点河道） */
export function sectionRows() {
  return WL_SECTIONS.map((s, i) => ({
    idx: i + 1,
    ...s,
    below: isBelow(s),
    diff: s.z == null || s.target == null ? null : Number((s.z - s.target).toFixed(2))
  }))
}

/** 氯离子浓度上限（mg/L） */
export const CL_LIMIT = 250

/**
 * 明细表行（3 个国家重点河湖）
 * 松浦大桥同时考核「日均流量」和「氯离子浓度」两个指标，各占一行，
 * 站名用 rowSpan 合并；任一指标不达标即该站整体不达标。
 */
export function auxRows() {
  const rows = []
  WL_AUX.forEach((a) => {
    const m = stationMetric(a)
    if (a.cl == null) {
      rows.push({
        name: a.name,
        showName: true,
        rowSpan: 1,
        metric: m.kind === 'z' ? '水位' : '日均流量',
        cur: m.cur,
        tgt: m.tgt,
        unit: m.unit,
        below: m.below
      })
      return
    }
    // 双指标：流量 + 氯离子
    rows.push({
      name: a.name,
      showName: true,
      rowSpan: 2,
      metric: '日均流量',
      cur: m.cur,
      tgt: m.tgt,
      unit: m.unit,
      below: m.below
    })
    rows.push({
      name: a.name,
      showName: false,
      rowSpan: 0,
      metric: '氯离子',
      cur: a.cl,
      tgt: CL_LIMIT,
      unit: 'mg/L',
      below: a.cl > CL_LIMIT
    })
  })
  return rows
}
