/**
 * 上海「一张图」地图公共投影与瓦片配置
 *
 * 一张图的瓦片缓存按上海本地格网（上海2000城建坐标，单位米）编号，底图本身也是在
 * 这个平面上渲染的。矢量数据必须换算到同一套城建坐标再画，才能和底图严丝合缝；
 * 用经纬度 + 墨卡托投影叠上去，越往外围偏得越多（墨卡托在 31°N 放大约 1.17 倍）。
 * 经纬度 → 城建坐标 的一阶变换由参考工程里同一套水利片区的「经纬度版」与
 * 「2000 版」逐点拟合得到，残差 < 5 m。
 *
 * 供「主要断面流量实时感知」与「站网GIS」共用。
 */

export const CJ = { ax: 95192.4, bx: -28.79, cx: -11561907.8, ay: 50.97, by: 110872.1, cy: -3469339.4 }
const CJ_DET = CJ.ax * CJ.by - CJ.bx * CJ.ay

export const cjX = (lon, lat) => CJ.ax * lon + CJ.bx * lat + CJ.cx
export const cjY = (lon, lat) => CJ.ay * lon + CJ.by * lat + CJ.cy
export const cjLon = (x, y) => (CJ.by * (x - CJ.cx) - CJ.bx * (y - CJ.cy)) / CJ_DET
export const cjLat = (x, y) => (CJ.ax * (y - CJ.cy) - CJ.ay * (x - CJ.cx)) / CJ_DET

// 城建坐标范围（米）
export const BBOX = { x0: -88000, x1: 82500, y0: -76000, y1: 79500 }
export const MW = 1000
export const X0 = BBOX.x0
export const Y0 = BBOX.y1
export const XS = BBOX.x1 - X0
export const YS = Y0 - BBOX.y0
export const MH = Math.round((MW * YS) / XS) // 保持 1:1 比例，避免底图拉伸

/** 经纬度 → 视口 SVG 坐标 [x, y] */
export function proj(lon, lat) {
  return [((cjX(lon, lat) - X0) / XS) * MW, ((Y0 - cjY(lon, lat)) / YS) * MH]
}

/* ================= OneMap 底图瓦片 ================= */
// 三种取图方式（打包时用环境变量选）：
//   1. 默认：直连一张图服务（需在内网/VPN）
//   2. VITE_ONEMAP_BASE=/onemap：走 nginx 反代（服务器需能访问一张图）
//   3. VITE_LOCAL_TILES=1：读本地 public/tiles 离线瓦片（客户无需 VPN，推荐公网部署）
export const LOCAL_TILES = import.meta.env.VITE_LOCAL_TILES === '1'
export const TILE_TOKEN = 'd01b7f932ff44c04bd0b026e9daaae97'

/** 一张图官方瓦片地址（直连；浏览器安全策略拦截时自动切下面的内网地址） */
export const DIRECT_TILE_BASE = 'https://service-api.onemap.sh.cegn.cn/OneMapServer/rest/services/j01_basemap_normal/MapServer/tile'

/** 内网现成的一张图反代（客户网络里普遍可达，免登录、同 token 可用） */
export const INTRA_TILE_BASE = 'http://10.89.11.44:8093/ditu/OneMapServer/rest/services/j01_basemap_normal/MapServer/tile'
const INTRA_TILE_QUERY = `blankTile=false&jcmp-token=${TILE_TOKEN}`

/**
 * 瓦片源：官方 → 内网反代（离线包除外）。
 * 页面连续 3 张瓦片失败时调 nextTileBase() 自动切到下一个。
 */
const SOURCES = LOCAL_TILES
  ? [{ base: `${import.meta.env.BASE_URL}tiles`, query: '', local: true }]
  : [
      { base: DIRECT_TILE_BASE, query: `jcmp-token=${TILE_TOKEN}` },
      { base: INTRA_TILE_BASE, query: INTRA_TILE_QUERY }
    ]

let srcIdx = 0
export const currentTileBase = () => SOURCES[Math.min(srcIdx, SOURCES.length - 1)].base
export const tileBaseCount = () => SOURCES.length

/** 切到下一个瓦片源；已是最后一个返回 false */
export function nextTileBase() {
  if (srcIdx < SOURCES.length - 1) {
    srcIdx += 1
    return true
  }
  return false
}
export function resetTileBase() { srcIdx = 0 }

/** 兼容旧引用：当前生效的瓦片基址 */
export const TILE_BASE = SOURCES[0].base

// 一张图缓存把城建坐标（米）直接铺在与 Web 墨卡托同尺寸的世界格网上编号：
//   col = (x + 20037508.34) / 世界宽 × 2^级别
//   row = (20037508.34 − y) / 世界宽 × 2^级别
// 所以行列号直接由城建坐标算出，不需要任何额外偏移。
export const WORLD = 40075016.69
export const WORLD_HALF = 20037508.342787
export const tileUrl = (z, r, c) => {
  const src = SOURCES[Math.min(srcIdx, SOURCES.length - 1)]
  const path = `${src.base}/${z}/${r}/${c}`
  if (src.local) return `${path}.png`
  return src.query ? `${path}?${src.query}` : path
}

// 备用浅色底图（标准 Web 墨卡托）：OneMap 不可用时自动顶上，按经纬度反算位置贴上
export const TILE_FALLBACK = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile'
export const fallbackUrl = (z, x, y) => `${TILE_FALLBACK}/${z}/${y}/${x}`
