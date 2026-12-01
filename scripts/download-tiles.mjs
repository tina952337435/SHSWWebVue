/**
 * 一次性下载上海一张图瓦片到 public/tiles（离线底图）
 *
 * 用法（需在内网 / VPN 环境执行）：
 *   node scripts/download-tiles.mjs            # 默认 8—13 级
 *   node scripts/download-tiles.mjs 8 15       # 自定义级别范围
 *
 * 下载完成后打包：
 *   set VITE_LOCAL_TILES=1 && npm run build
 *
 * 目录格式：public/tiles/{z}/{row}/{col}.png
 * 与前端 utils/mapProj.js 的 tileUrl 一致。
 */
import fs from 'node:fs'
import path from 'node:path'
import https from 'node:https'

const BBOX = { x0: -88000, x1: 82500, y0: -76000, y1: 79500 } // 城建坐标（米）
const ZMIN = Number(process.argv[2] || 8)
const ZMAX = Number(process.argv[3] || 13)
const BASE = 'https://service-api.onemap.sh.cegn.cn/OneMapServer/rest/services/j01_basemap_normal/MapServer/tile'
const TOKEN = 'd01b7f932ff44c04bd0b026e9daaae97'
const OUT = path.resolve('public/tiles')
const WORLD = 40075016.69
const HALF = 20037508.342787
const DELAY = 25 // 每张之间间隔，避免把服务打挂

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function download(url, file) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        res.resume()
        reject(new Error(`HTTP ${res.statusCode}`))
        return
      }
      fs.mkdirSync(path.dirname(file), { recursive: true })
      const ws = fs.createWriteStream(file)
      res.pipe(ws)
      ws.on('finish', () => resolve())
      ws.on('error', reject)
    }).on('error', reject)
  })
}

let ok = 0
let fail = 0
let skip = 0
let total = 0

for (let z = ZMIN; z <= ZMAX; z++) {
  const t = WORLD / 2 ** z
  const c0 = Math.floor((BBOX.x0 + HALF) / t)
  const c1 = Math.floor((BBOX.x1 + HALF) / t)
  const r0 = Math.floor((HALF - BBOX.y1) / t)
  const r1 = Math.floor((HALF - BBOX.y0) / t)
  total += (c1 - c0 + 1) * (r1 - r0 + 1)
}

console.log(`计划下载 ${ZMIN}—${ZMAX} 级，共 ${total} 张瓦片 → ${OUT}`)

for (let z = ZMIN; z <= ZMAX; z++) {
  const t = WORLD / 2 ** z
  const c0 = Math.floor((BBOX.x0 + HALF) / t)
  const c1 = Math.floor((BBOX.x1 + HALF) / t)
  const r0 = Math.floor((HALF - BBOX.y1) / t)
  const r1 = Math.floor((HALF - BBOX.y0) / t)

  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const file = path.join(OUT, String(z), String(r), `${c}.png`)
      if (fs.existsSync(file) && fs.statSync(file).size > 0) {
        skip++
        continue
      }
      const url = `${BASE}/${z}/${r}/${c}?jcmp-token=${TOKEN}`
      try {
        await download(url, file)
        ok++
      } catch (e) {
        fail++
      }
      process.stdout.write(`\rz=${z}  成功 ${ok}  跳过 ${skip}  失败 ${fail}`)
      await sleep(DELAY)
    }
  }
}

console.log(`\n完成：新增 ${ok}，跳过 ${skip}，失败 ${fail}`)
console.log(`下一步：set VITE_LOCAL_TILES=1 && npm run build`)
