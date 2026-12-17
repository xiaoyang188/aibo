# 03 · 部署与环境（Deployment & Environment）

> **步骤 4 定稿** · 决策日期：2026-07-22  
> 宝塔部署、三套环境、域名、进程、数据库；奠基期手动发版。

---

## 1. 部署架构（奠基期）

```text
                    ┌─────────────────┐
  小程序 / Vben ──► │  Nginx (宝塔)    │
                    │  SSL 终止        │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
        api.xxx.com   admin.xxx.com   (官网静态)
              │              │
              └──────┬───────┘
                     ▼
              ┌─────────────┐
              │ PM2         │
              │ Midway API  │  ← 单实例，端口如 7001
              └──────┬──────┘
                     │
         ┌───────────┼───────────┐
         ▼           ▼           ▼
    RDS MySQL    Redis       阿里云 OSS
    (同地域)     (同地域)
```

| 项 | 选择 |
|----|------|
| 部署 | **宝塔 + Nginx + PM2** |
| 进程 | **PM2 单实例**（奠基期） |
| 容器/K8s | **不使用** |
| CI/CD | **业务期再说**；奠基期手动部署 |
| Node | **20 LTS** |
| 数据库 | **阿里云 RDS MySQL** |

---

## 2. 三套环境

| 环境 | 用途 | 部署位置 | 密钥 |
|------|------|----------|------|
| **local** | 开发者本机 | localhost | 本地 `.env` |
| **test** | 联调、小程序体验版 | ECS（可与 prod 同机不同端口或独立机） | 独立一套 |
| **prod** | 生产 | ECS | 独立一套，**禁止**与 test 共用 |

**强制检查**（prod 发布前）：

```text
□ SMS_MODE=prod
□ CAPTCHA_MODE=prod
□ JWT_SECRET / AES_KEY 与 test 不同
□ 微信使用正式小程序 AppId（非测试号混用）
```

---

## 3. 域名规划

| 域名 | 用途 | 指向 |
|------|------|------|
| `api.{主域名}` | API 服务 | Nginx → `127.0.0.1:7001` |
| `admin.{主域名}` | Vben 后台静态 | Nginx 静态目录（`npm run build` 产物） |
| `www.{主域名}` 或根域 | 官网 PC 静态 | Nginx 静态目录 或 GitHub Pages |
| 小程序 request 合法域名 | 微信后台配置 | **`https://api.{主域名}`** |

示例：

```text
https://api.aibo.com/v1/common/health
https://admin.aibo.com/
https://www.aibo.com/
```

### 3.1 三端前端部署方式

| 端 | 技术栈 | 构建 | 部署 |
|----|--------|------|------|
| 官网 PC | Vue 3 + Vite（**MPA**） | `npm run build` → `dist/` | GitHub Pages / 宝塔 Nginx 静态 |
| 后台 | Vue Vben Admin | `npm run build` → `dist/` | 宝塔 Nginx 静态 → `admin.{域名}` |
| 小程序 | 微信原生 | 微信开发者工具上传 | 微信公众平台发布 |

**官网 MPA 要点**：

- 多入口 HTML（首页、关于、留资表单等），与现有原型页面对应
- 构建产物纯静态，**无需 Node 运行时**
- 资源带 content hash，避免缓存问题（替代原型里的 `?v=` 方案）
- 原型目录 `prototypes/web-pc/` **保留作视觉参考**，不直接部署生产

### 3.2 Nginx 要点

- 强制 HTTPS（Let's Encrypt 或阿里云证书）
- `client_max_body_size` ≥ 上传限制（如 220m，覆盖约 100MB 企业视频）
- 反向代理头：`X-Real-IP`、`X-Forwarded-For`、`X-Forwarded-Proto`
- API 与后台可同机不同 `server_name`

---

## 4. 目录与仓库（已定 · monorepo）

**单仓库 monorepo**，pnpm workspace + turbo：

```text
aibo/
├── package.json / pnpm-workspace.yaml / turbo.json
├── index.html                  # GitHub Pages 入口
├── apps/                       # @aibo/web · @aibo/admin · @aibo/mp
├── server/                     # @aibo/server（Midway）
├── packages/                   # shared-types · constants · api-client · ui-tokens
├── prototypes/                 # 原型（仅参考）
├── docs/                       # platform-foundation + project
├── ops/                        # accounts · nginx · pm2
├── scripts/                    # 工具脚本 · smoke/
└── .github/workflows/          # CI
```

| 包名 | 路径 |
|------|------|
| `@aibo/web` | `apps/web/` |
| `@aibo/admin` | `apps/admin/` |
| `@aibo/mp` | `apps/mp/` |
| `@aibo/server` | `server/` |

```bash
pnpm install
pnpm dev:api      # API
pnpm dev:web      # 官网（脚手架后）
pnpm build        # turbo 全仓构建
```

独立仓 `aibo-api`：**不再推荐**（奠基期单仓即可）。


---

## 5. 宝塔部署流程（奠基期标准操作）

### 5.1 首次部署

```text
1. ECS 安装宝塔、Node 20、PM2、Nginx、MySQL 客户端
2. 创建 RDS、Redis、OSS（与 ECS 同地域）
3. 添加站点 api.{域名}、admin.{域名}，申请 SSL
4. 克隆代码 → cd server → npm ci → npm run build
5. 配置 .env（见 env-variables.md）
6. pm2 start ecosystem.config.js --env production
7. Nginx 反代到 7001
8. curl https://api.{域名}/v1/common/health
9. 微信小程序后台配置 request 合法域名
```

### 5.2 日常发版

```text
1. git pull
2. npm ci && npm run build
3. pm2 reload <app-name>
4. 验证 health
5. 失败则 git checkout 上一版本 + 重复 2-4（回滚）
```

### 5.3 PM2 建议配置要点

```javascript
// ecosystem.config.js 要点
{
  name: 'aibo-api',
  script: 'bootstrap.js',
  instances: 1,           // 奠基期
  exec_mode: 'fork',
  env_production: {
    NODE_ENV: 'production',
    MIDWAY_SERVER_PORT: 7001,
  },
}
```

---

## 6. 服务依赖与网络

| 服务 | 要求 |
|------|------|
| RDS MySQL | ECS 安全组 + RDS 白名单互放 |
| Redis | 内网地址优先，设密码 |
| OSS | ECS 出网访问；AK 仅服务端 |
| 阿里云短信 | 出网 HTTPS |

---

## 7. 配置管理原则

1. **十二因子**：配置进环境变量，不进代码。
2. **`.env.example`** 提交 Git；`.env` **禁止**提交。
3. `config/config.default.ts` 只读 `process.env`，无真实密钥默认值。
4. local 可复制 `.env.example` 为 `.env` 自行填写。

完整变量清单 → [references/env-variables.md](./references/env-variables.md)

---

## 8. 奠基期部署验收

- [ ] `https://api.{域名}/v1/common/health` 返回 `code:0`，且 DB、Redis 状态正常
- [ ] SSL 有效，无混合内容
- [ ] PM2 开机自启：`pm2 startup` + `pm2 save`
- [ ] prod 环境变量已核对（SMS_MODE、CAPTCHA_MODE）
- [ ] 小程序 request 域名配置完成
- [ ] 回滚步骤文档化并演练一次

---

## 9. 禁止项

- ❌ prod 使用 test 的 JWT_SECRET / 数据库
- ❌ 在宝塔面板明文长期暴露 `.env` 给无关人员
- ❌ API 无 SSL 就给小程序配置 request 域名
- ❌ 奠基期引入 K8s 增加运维负担（无充分理由）

---

## 修订记录

| 日期 | 说明 |
|------|------|
| 2026-07-22 | 步骤 4 定稿：宝塔、Node20、PM2 单实例、子域名、RDS MySQL、手动发版 |
| 2026-07-22 | 补充三端前端技术栈与部署：官网 Vue3+Vite MPA、Vben、小程序原生 |
