# 部署说明（内网 + 一张图底图）

## 背景

Chrome / Edge 的 **Private Network Access** 规则：

> 公网 http 页面 → 内网资源 = **直接拦截**（报错：not a secure context / more-private address space）

所以我们这套系统发布在公网 `http://47.99.86.232:8051` 时，客户端（在 VPN 里）能直接打开瓦片地址，但页面里的 `<image>` 请求会被浏览器拦掉，底图空白。

**结论：页面必须从"内网地址"提供，且瓦片最好走同源路径。**

---

## 方案一（推荐）：内网 nginx，前端 + 瓦片同源

### 1. 打包

项目根目录新建 `.env.production`：

```ini
VITE_ONEMAP_BASE=/onemap
```

```bash
npm run build
```

> 代码已做兜底：若 `/onemap/` 反代不可用，前端会自动尝试直连一张图；两者都失败才退到备用底图（Esri 浅灰）。所以这一份包在"有反代"和"直连能通"两种环境都能用。

### 2. 部署

把 `dist/` 内容放到内网服务器（示例 `/data/shsw`），并使用本目录的 `nginx-shsw.conf`：

```bash
cp deploy/nginx-shsw.conf /etc/nginx/conf.d/shsw.conf
# 按需修改 listen 端口和 root 路径
nginx -t && nginx -s reload
```

### 3. 验证

```bash
# 页面
curl -I http://10.x.x.x:9090/

# 瓦片（应返回 200 image/png）
curl -I "http://10.x.x.x:9090/onemap/tile/10/511/514?jcmp-token=d01b7f932ff44c04bd0b026e9daaae97"
```

客户端访问 `http://10.x.x.x:9090/`，F12 → Network 中瓦片请求应全部是
`http://10.x.x.x:9090/onemap/tile/...`（同源），状态 200。

### 前提

部署 nginx 的这台机器必须能访问 `service-api.onemap.sh.cegn.cn`。
如果**只有客户端**能访问一张图、内网服务器不能，则方案一不成立，用方案二。

---

## 方案二：内网部署，前端直连一张图

适用于"内网服务器访问不了一张图、但客户端在 VPN 里能访问"的环境。

### 1. 打包（不设 VITE_ONEMAP_BASE）

```bash
npm run build
```

### 2. 部署

仍用 `nginx-shsw.conf`，但删掉 `location /onemap/` 整段即可（前端不走它）。

### 3. 前提与风险

- 页面必须从**内网地址**访问（`http://10.x.x.x`），公网 IP 会被 PNA 拦
- 客户端浏览器到一张图的请求属于"内网 → 内网"，正常放行
- 若客户端把一张图域名解析到 **127.0.0.1**（部分安全接入客户端会这样），
  "内网页面 → 本机回环"仍会被拦，这种情况**只能用方案一**

---

## 方案一之二：复用内网现成的一张图反代（有现成 `/ditu` 时首选）

客户另一个系统用的是内网现成的反代：

```
http://10.89.11.44:8093/ditu/OneMapServer/rest/services/j01_basemap_normal/MapServer/tile/8/128/127?blankTile=false&jcmp-token=d01b7f932ff44c04bd0b026e9daaae97
```

打包配置（项目根目录 `.env.production`，模板见本目录 `.env.production.example`）：

```ini
VITE_TILE_BASE=http://10.89.11.44:8093/ditu/OneMapServer/rest/services/j01_basemap_normal/MapServer/tile
VITE_TILE_QUERY=blankTile=false&jcmp-token=d01b7f932ff44c04bd0b026e9daaae97
```

> token 用本项目自己的 `d01b7f93…`，不沿用他人系统的 `2ec026d4…`。

⚠️ **前提**：本系统页面也要部署在 `10.89.11.44:8093` 下的某个路径（如 `/shsw/`），
这样瓦片请求与页面**同源**（同主机同端口），浏览器不拦。
如果页面还在公网 `47.99.86.232`，用这个内网地址依然会被 PNA 拦。

瓦片源失败会自动降级：`VITE_TILE_BASE` → `VITE_ONEMAP_BASE(/onemap)` → 官方直连 → Esri 备用底图。

---

## 方案三：离线瓦片（仅限有授权的情况）

```bash
node scripts/download-tiles.mjs 8 13      # 需在能访问一张图的机器上执行
set VITE_LOCAL_TILES=1 && npm run build     # Windows cmd
```

把 `dist/` 整体部署即可，客户端无需 VPN。
⚠️ 未取得一张图数据使用授权时不要采用此方案。

---

## 常用排查

| 现象 | 原因 | 处理 |
|---|---|---|
| 页面正常、底图空白，控制台报 PNA / CORS | 页面是公网 http | 换内网地址访问，或走方案一 |
| 瓦片请求 404 | `/onemap/` 反代路径不对 | 检查 `proxy_pass` 结尾斜杠与上游路径是否拼对 |
| 瓦片请求 403 | 一张图校验 Referer / token | 确认 `proxy_set_header Referer ""`；token 是否过期 |
| 底图是灰色 Esri 图 | 一张图两个源都失败，已自动降级 | 按上表排查 |
