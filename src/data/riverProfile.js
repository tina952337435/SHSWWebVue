/**
 * 河道水位沿程线 · 演示数据
 *
 * 按河道顺序预设站点，沿程水位由确定性公式生成（同一时刻刷新不变）。
 * 每个站点的警戒/保证水位依据该站水位过程自动取整计算，保证参考线位于过程线上方。
 */
import { hashStr } from './stationNetwork'

export const RIVERS = [
  {
    k: 'huangpu', n: '黄浦江干流', base: 2.55, step: 0.17, amp: 0.11, noise: 0.012,
    stations: [
      { nm: '三角渡' }, { nm: '米市渡' }, { nm: '松浦大桥' }, { nm: '沙港' },
      { nm: '大治河西' }, { nm: '杨思闸' }, { nm: '黄浦公园' }, { nm: '吴淞口' }
    ]
  },
  {
    k: 'suzhou', n: '苏州河', base: 2.58, step: 0.015, amp: 0.07, noise: 0.008,
    stations: [
      { nm: '赵屯' }, { nm: '黄渡' }, { nm: '北新泾' }, { nm: '曹家渡' }, { nm: '温州路' }
    ]
  },
  {
    k: 'changjiang', n: '长江口', base: 2.72, step: 0.12, amp: 0.3, noise: 0.018,
    stations: [
      { nm: '崇明南门' }, { nm: '堡镇港' }, { nm: '横沙' }, { nm: '长兴' },
      { nm: '吴淞口' }, { nm: '五号沟闸(闸外)' }, { nm: '大治河东闸(闸外)' }
    ]
  },
  {
    k: 'taipu', n: '太浦河', base: 2.5, step: 0.04, amp: 0.08, noise: 0.008,
    stations: [
      { nm: '金泽' }, { nm: '练塘' }, { nm: '八百亩' }, { nm: '商榻' }, { nm: '东团' }, { nm: '河祝' }
    ]
  },
  {
    k: 'dianpu', n: '淀浦河', base: 2.5, step: 0.025, amp: 0.08, noise: 0.008,
    stations: [
      { nm: '淀峰' }, { nm: '青浦南门' }, { nm: '朱家角' }, { nm: '徐泾' }, { nm: '七宝' }, { nm: '闵行' }
    ]
  },
  {
    k: 'dazhi', n: '大治河', base: 2.6, step: 0.02, amp: 0.12, noise: 0.01,
    stations: [
      { nm: '大治河西闸（闸外）' }, { nm: '航头' }, { nm: '新场' }, { nm: '宣桥' }, { nm: '惠南' }, { nm: '大治河东闸(闸外)' }
    ]
  }
]

export const STEP = 5 * 60 * 1000

/**
 * @param {object} river RIVERS 中的河道配置
 * @param {number} startMs 起始时间
 * @param {number} endMs 结束时间（不含）
 * @param {number} step 采样步长（默认 5 分钟）
 */
export function buildRiverProfile(river, startMs, endMs, step = STEP) {
  const times = []
  for (let t = startMs; t < endMs; t += step) times.push(t)
  if (!times.length) times.push(startMs)

  const stations = river.stations.map((s, si) => {
    const seed = hashStr(s.nm + '|' + river.k)
    const phase = ((seed % 1000) / 1000) * Math.PI * 2
    const phase2 = (((seed >>> 10) % 1000) / 1000) * Math.PI * 2
    const amp = river.amp * (0.75 + (((seed >>> 20) % 100) / 100) * 0.5)
    const base = river.base + river.step * si
    const values = s.nodata
      ? times.map(() => null)
      : times.map((t) => {
          const h = t / 3600000
          const n = ((hashStr(seed + '|' + Math.floor(t / step)) % 1000) / 1000 - 0.5) * 2
          const v = base + amp * Math.sin((2 * Math.PI * h) / 12.42 + phase) +
            0.06 * Math.sin((2 * Math.PI * h) / 24 + phase2) + n * river.noise
          return Math.round(v * 100) / 100
        })
    const valid = values.filter((v) => v != null)
    const mx = valid.length ? Math.max(...valid) : base + amp
    const wrz = Math.round((mx + 0.35) * 100) / 100
    const grz = Math.round((wrz + 0.45) * 100) / 100
    return { nm: s.nm, nodata: !!s.nodata, values, wrz, grz }
  })

  return { times, stations }
}
