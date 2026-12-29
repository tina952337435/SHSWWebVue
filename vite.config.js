import { fileURLToPath, URL } from 'node:url'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { join, extname, normalize, sep } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * ArcGIS JS API 3.31 不放进本项目：开发时用中间件把 /ArcGis/* 转发到外部目录。
 * 可用环境变量 ARCGIS_DIR 指定 SDK 根目录（含 3.31 子目录）。
 */
const ARCGIS_DIR = normalize(
  process.env.ARCGIS_DIR ||
  'D:/项目/上海水文/数字孪生苏州河/Project/Web/swzzLargeScreenSzh/public/ArcGis'
)

const MIME = {
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
}

/** 把 /ArcGis/* 映射到外部 SDK 目录 */
function arcgisStatic() {
  return {
    name: 'arcgis-static',
    configureServer(server) {
      server.middlewares.use('/ArcGis', (req, res, next) => {
        const rel = decodeURIComponent((req.url || '/').split('?')[0])
        const file = normalize(join(ARCGIS_DIR, rel))
        // 防目录穿越
        if (!file.startsWith(ARCGIS_DIR.endsWith(sep) ? ARCGIS_DIR : ARCGIS_DIR + sep)) {
          res.statusCode = 403
          res.end('forbidden')
          return
        }
        if (!existsSync(file) || !statSync(file).isFile()) {
          next()
          return
        }
        res.setHeader('Content-Type', MIME[extname(file).toLowerCase()] || 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        createReadStream(file).pipe(res)
      })
    }
  }
}

// 老系统（swzz）内网地址：通过同域反代把老系统页面嵌入新系统（解决 X-Frame-Options 跨域限制）
// 可用环境变量 SWZZ_ORIGIN 覆盖，例如 SWZZ_ORIGIN=http://10.91.3.242:9090
const SWZZ_ORIGIN = process.env.SWZZ_ORIGIN || 'http://10.91.3.242:9090'

// 演示版：无接口，不配置任何代理，数据全部前端内置
export default defineConfig({
  plugins: [vue(), arcgisStatic()],
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5176,
    open: true,
    proxy: {
      // 老系统静态页面与资源（/swzzWeb/...）→ 内网，并去掉 X-Frame-Options 以便 iframe 嵌入
      '/swzzWeb': {
        target: SWZZ_ORIGIN,
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyRes', (proxyRes) => {
            delete proxyRes.headers['x-frame-options']
            delete proxyRes.headers['content-security-policy']
          })
        }
      },
      // 老系统接口（/swzz/...）→ 内网
      '/swzz/': {
        target: SWZZ_ORIGIN,
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 10000
  }
})
