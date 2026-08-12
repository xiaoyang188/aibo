# 客户 Windows 服务器 · 打包更新与线上配置

> 适用环境：阿里云 Windows ECS + phpEnv Apache + PM2 旁路部署（**不碰** `www.gzxzzn.com` / 快普 / phpEnv 全局停止）。  
> 服务器公网 IP：`47.97.21.136`  
> 主域名：`gzxzzn.com`

---

## 1. 线上架构（当前）

```text
浏览器 / 小程序
    │
    ├─ https://aibo.gzxzzn.com   ──► Apache :443 ──► 127.0.0.1:8091 (gateway-web)  ──► 静态 D:\aibo\web
    │                                                      └─ /api/* ──► 7001
    ├─ https://admin.gzxzzn.com  ──► Apache :443 ──► 127.0.0.1:8092 (gateway-admin) ──► 静态 D:\aibo\admin
    │                                                      └─ /v1/* ──► 7001
    └─ https://api.gzxzzn.com    ──► Apache :443 ──► 127.0.0.1:7001 (aibo-api / Midway)

www.gzxzzn.com ──► 原 HKCMS（勿改）
```

### 1.1 目录

| 路径 | 说明 |
|------|------|
| `D:\aibo\server\` | API 源码 + `.env` + `bootstrap.js` |
| `D:\aibo\web\` | 官网静态（`apps/web` 的 `dist`） |
| `D:\aibo\admin\` | 后台静态（`apps/admin` 的 `dist`） |
| `D:\aibo\ops\windows\` | 网关脚本（可选放一份；PM2 启动以实际 cwd 为准） |
| `D:\phpEnv\server\apache\conf\vhosts\` | HTTP/HTTPS 站点 conf |
| `D:\phpEnv\server\apache\conf\ssl\` | 证书（按域名分子目录） |

### 1.2 PM2 进程

| 名称 | 端口 | 说明 |
|------|------|------|
| `aibo-api` | 7001 | Midway API |
| `aibo-gateway-web` | 8091 | 官网静态 + `/api` 反代 |
| `aibo-gateway-admin` | 8092 | 后台静态 + `/v1` 反代 |

常用命令：

```powershell
pm2 list
pm2 logs aibo-api --lines 80
pm2 restart aibo-api
pm2 restart aibo-gateway-web
pm2 restart aibo-gateway-admin
pm2 save
```

### 1.3 域名与 DNS

| 主机记录 | 类型 | 记录值 | 用途 |
|----------|------|--------|------|
| `aibo` | A | `47.97.21.136` | 官网 |
| `admin` | A | `47.97.21.136` | 运营后台 |
| `api` | A | `47.97.21.136` | 小程序 / 开放 API |
| `www` | — | **不要改** | 客户原站 HKCMS |

访问（正式）：

- 官网：https://aibo.gzxzzn.com  
- 后台：https://admin.gzxzzn.com  
- API 健康：https://api.gzxzzn.com/v1/common/health  

调试仍可用：`http://IP:8091` / `:8092` / `:7001`（安全组需放行对应端口）。

### 1.4 Apache 配置文件

| 文件（均在 `conf/vhosts/`） | 作用 |
|----------------------------|------|
| `apache-aibo-web.conf` | `:80` → 8091 |
| `apache-aibo-admin.conf` | `:80` → 8092 |
| `apache-aibo-api.conf` | `:80` → 7001 |
| `apache-aibo-web-ssl.conf` | `:443` → 8091 |
| `apache-aibo-admin-ssl.conf` | `:443` → 8092 |
| `apache-aibo-api-ssl.conf` | `:443` → 7001 |
| `www.gzxzzn.com.conf` | 原站，**勿动** |

`listens.conf` 需含 `Listen 443`。改 conf 后：`httpd -t` → phpEnv **只重启 Apache**（不要停全部服务）。

仓库内模板：`ops/windows/apache-aibo-*.conf`。

### 1.5 关键环境变量（服务器 `D:\aibo\server\.env`）

至少保证：

```env
NODE_ENV=production
MIDWAY_SERVER_PORT=7001

MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=aibo
MYSQL_PASSWORD=***
MYSQL_DATABASE=aibo

REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

PUBLIC_API_BASE=https://api.gzxzzn.com
# 小程序封面/Banner：API 提供 /assets/*（目录=官网 dist 的 assets）
WEB_ASSETS_ROOT=D:/aibo/web/assets

# 按实际：SMS_MODE / CAPTCHA_MODE / OSS_MODE / WECHAT_MODE
# JWT_SECRET、AES_KEY、APP_KEYS 使用强随机串
```

改 `.env` 后必须：`pm2 restart aibo-api`。

### 1.6 前端生产配置

| 应用 | 配置位置 | 正式值 |
|------|----------|--------|
| 后台 | `apps/admin/.env.production` → `VITE_GLOB_API_URL` | `https://admin.gzxzzn.com` |
| 官网 | 代码内 `API_BASE = '/api'` | 无需改域名，同源即可 |
| 小程序 | `apps/mp/app.js` → `globalData.apiBase` | `https://api.gzxzzn.com` |

微信公众平台 → 开发设置 → 服务器域名：

- **request 合法域名**：`https://api.gzxzzn.com`
- **downloadFile 合法域名**：`https://api.gzxzzn.com`（`<image>` 拉网络图需要）

### 1.7 安全组（建议）

| 端口 | 用途 |
|------|------|
| 80 / 443 | 对外 HTTP/HTTPS |
| 3389 | RDP（建议限制来源 IP） |
| 8091 / 8092 / 7001 | 可选；正式走域名后可不对公网开放 |

---

## 2. 打包与更新（日常）

在本机仓库根目录操作；产物用远程桌面 / 压缩包拷到服务器覆盖。

### 2.1 只改了官网 `apps/web`

```powershell
cd D:\Desktop\aibo
pnpm --filter @aibo/web build
```

- 产物：`apps/web/dist\`
- 上传覆盖：`D:\aibo\web\`（保留目录结构，含 `assets\`）
- **无需**重启 PM2；浏览器 Ctrl+F5

### 2.2 只改了后台 `apps/admin`

```powershell
cd D:\Desktop\aibo\apps\admin
pnpm build
```

- 产物：`apps/admin/dist\` 或 `dist.zip`
- 上传覆盖：`D:\aibo\admin\`
- 若改过 `VITE_GLOB_API_URL`，必须重新 build，不能只改服务器上的静态文件里的旧配置指望生效（以 `_app.config.js` 为准）
- **无需**重启 API；强刷后台页

验收：开发者工具 Network 请求应为 `https://admin.gzxzzn.com/v1/...`。

### 2.3 只改了小程序 `apps/mp`

1. 确认 `app.js` 中 `apiBase` 为 `https://api.gzxzzn.com`
2. 微信开发者工具打开 `apps/mp` → 编译 → 上传 / 提交审核 / 发版  
3. 无需动服务器静态目录

### 2.4 改了 `server`（API 代码）

在服务器（或本机构建后把 `dist`/整个 `server` 同步上去）：

```powershell
cd D:\aibo\server
npm install
npm run build
pm2 restart aibo-api
```

有新 npm 依赖才需要 `npm install`。  
验收：`curl.exe https://api.gzxzzn.com/v1/common/health`

### 2.5 新建表 / 改表（`server/sql`）

1. 在仓库按编号增加 SQL，参考 `server/sql/README.md`
2. **只对库 `aibo` 执行**，禁止动 `hkcms`
3. Windows 推荐用 UTF-8 脚本，避免中文变 `???`：

```powershell
cd D:\aibo\server
node scripts\run-sql-utf8.mjs 0xx_your_file.sql
# 或乱码修复（慎用，会重灌种子）：
# node scripts\fix-all-utf8.mjs
```

也可用 HeidiSQL：先 `SET NAMES utf8mb4;`，文件编码 UTF-8。

4. 若同时改了 API 代码：先执行 SQL，再按 **2.4** 重启 API  
5. 纯 DDL/种子、代码未改：一般**不必**重启

### 2.6 改了网关脚本 `ops/windows/gateway-*.mjs`

覆盖服务器对应文件后：

```powershell
pm2 restart aibo-gateway-web
pm2 restart aibo-gateway-admin
```

### 2.7 改了 Apache / 证书

1. 编辑 `D:\phpEnv\server\apache\conf\vhosts\` 或替换 `conf\ssl\{域名}\` 下证书文件  
2. `cd D:\phpEnv\server\apache\bin` → `.\httpd.exe -t` → `.\httpd.exe -S`  
3. phpEnv **只重启 Apache**  
4. 验收：`curl.exe https://api.gzxzzn.com/v1/common/health`

免费证书到期前在阿里云续期/重签，下载 Apache 包替换 `_public.crt` / `.key` / `_chain.crt`。

---

## 3. 更新对照速查

| 改动 | 本机打包 | 覆盖路径 | 重启 |
|------|----------|----------|------|
| web | `pnpm --filter @aibo/web build` | `D:\aibo\web\` | 无 |
| admin | `apps/admin` 下 `pnpm build` | `D:\aibo\admin\` | 无 |
| mp | 微信工具上传 | — | 无 |
| server 代码 | 同步后 `npm run build` | `D:\aibo\server\` | `pm2 restart aibo-api` |
| `.env` | — | `D:\aibo\server\.env` | `pm2 restart aibo-api` |
| SQL | — | 对 `aibo` 执行 | 视是否改代码 |
| gateway | — | 网关 `.mjs` | 对应 gateway |
| Apache/证书 | — | `phpEnv\...\vhosts` / `ssl` | 重启 Apache |

---

## 4. 红线

- 不点 phpEnv「停止全部服务」
- 不改 `www.gzxzzn.com` 解析与 conf
- 不操作客户库 `hkcms`
- 不把服务器 `.env`、证书私钥提交 Git
- SQL 导入必须 utf8mb4，避免官网/后台中文 `???`

---

## 5. 验收命令

```powershell
curl.exe https://api.gzxzzn.com/v1/common/health
curl.exe -I https://aibo.gzxzzn.com/
curl.exe -I https://admin.gzxzzn.com/
pm2 list
```

浏览器：官网、后台登录、原站 `www` 仍正常。
