# 一张图底图加载不出来 —— 最简处理

## 现象

页面里底图空白，控制台报：

```
Access to image at 'https://service-api.onemap.sh.cegn.cn/...' has been blocked by CORS policy:
The request client is not a secure context ...
```

同一个瓦片地址粘到地址栏能打开 —— 这不算服务正常，浏览器只允许"直接打开"，不允许"页面里加载"。

## 原因（一句话）

Chrome / Edge（及 360、QQ 等 Chromium 内核浏览器）禁止**公网 http 页面**加载**内网服务**的图片。Firefox 不受此限制。

## 处理（已内置，无需配置）

前端已内置两个瓦片地址，**官方地址失败自动切内网反代**：

| 顺序 | 地址 |
|---|---|
| 1 | `https://service-api.onemap.sh.cegn.cn/OneMapServer/rest/services/j01_basemap_normal/MapServer/tile` |
| 2 | `http://10.89.11.44:8093/ditu/OneMapServer/rest/services/j01_basemap_normal/MapServer/tile?blankTile=false&jcmp-token=d01b7f932ff44c04bd0b026e9daaae97` |

规则：任意一张瓦片连续失败 3 次 → 自动换下一个地址；两个都失败 → 用 Esri 备用底图。

代码位置：`src/utils/mapProj.js`（`SOURCES`、`nextTileBase()`），各地图页 `onTileError()` 里触发切换。

## 用这套方案的注意事项

页面地址和瓦片地址要在**同一台机器同一端口**才最稳（同源）。
如果页面还在公网 `http://47.99.86.232:8051`，切到 `10.89.11.44` 也会被同样规则拦；这种情况下把前端部署到 `http://10.89.11.44:8093/shsw/` 即可（`base:'./'`，hash 路由，放子目录直接可用）。

## 排查对照

| 瓦片请求 | 含义 | 处理 |
|---|---|---|
| 200 | 正常 | — |
| 403 | token 或 Referer 不认 | 确认用的是本项目 token `d01b7f93…` |
| 404 | 路径拼错 | 检查 z/r/c 位置与 `/tile` 结尾 |
| 被 PNA 拦截 | 页面与瓦片不在同一档网络 | 页面挪到内网地址，或改用 Firefox |

## 给客户的一句话

> 不是系统坏了，是浏览器安全策略不允许"公网页面"读取"内网地图服务"。请用内网地址访问（如 `http://10.89.11.44:8093/shsw/`），或改用 Firefox。
