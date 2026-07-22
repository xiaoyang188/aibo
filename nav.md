# 矮萝卜 · 仓库目录导航

> 单仓 monorepo（pnpm + turbo）。改原型 → `prototypes/`；写生产代码 → `apps/` + `server/`。

```text
aibo/
│
├── index.html                      # 【入口】GitHub Pages 三端原型导航页
├── .nojekyll                       # 【部署】告诉 GitHub Pages 不用 Jekyll 处理
├── .gitignore                      # 【Git】忽略 node_modules、密钥、工具配置等
├── package.json                    # 【根配置】workspace 脚本：pnpm dev:web / build 等
├── pnpm-workspace.yaml             # 【根配置】声明 apps/*、server、packages/* 为工作区
├── pnpm-lock.yaml                  # 【锁文件】依赖版本锁定，提交进 Git
├── turbo.json                      # 【构建】统一 build / lint / typecheck
├── tsconfig.base.json              # 【TS】全仓共享的 TypeScript 基础配置
│
│ ─── ① 生产代码（正式开发）────────────────────────────────
│
├── apps/                           # 【生产前端】三端可部署应用（与原型分离）
│   ├── web/                        # 官网 PC · Vue3 + Vite（MPA 静态托管）· @aibo/web
│   ├── admin/                      # 运营后台 · Vue Vben Admin · @aibo/admin
│   ├── mp/                         # 微信小程序 · 原生 · @aibo/mp
│   └── README.md
│
├── server/                         # 【生产后端】Midway API（Node 20）· @aibo/server
│                                   # 奠基期：health / 登录 / 上传 / 短信；零业务 CRUD
│
├── packages/                       # 【共享包】三端 + API 共用，禁止引用 prototypes
│   ├── shared-types/               # API 响应类型、分页、JWT 载荷 · @aibo/shared-types
│   ├── constants/                  # 错误码、API 路径前缀 · @aibo/constants
│   ├── api-client/                 # HTTP 封装（Bearer、requestId）· @aibo/api-client
│   ├── ui-tokens/                  # 设计令牌（颜色/字体）· @aibo/ui-tokens
│   └── README.md
│
│ ─── ② 原型效果图（只参考，不部署生产）────────────────────
│
├── prototypes/                     # 【原型】高保真 HTML，GitHub Pages 可预览
│   ├── web-pc/                     # 官网 PC 效果图 → 对应 apps/web
│   ├── mp-h5/                      # 小程序 H5 效果图 → 对应 apps/mp
│   ├── admin/                      # 后台管理效果图 → 对应 apps/admin
│   └── README.md
│
│ ─── ③ 文档与项目资料 ────────────────────────────────────
│
├── docs/
│   ├── platform-foundation/        # 【架构宪法】奠基期 6 份规范（API/鉴权/部署等）
│   │   ├── 00-charter.md           # 宪章：边界、技术栈、零业务
│   │   ├── 01-api-contract.md      # API 契约：响应格式、错误码
│   │   ├── 02-auth-security.md     # 鉴权安全：JWT、短信登录、限流
│   │   ├── 03-deployment-env.md    # 部署环境：宝塔、域名、PM2
│   │   ├── 04-third-party.md       # 三方：微信、短信、OSS
│   │   ├── 05-ops-observability.md # 运维：日志、health、冒烟
│   │   └── references/             # 附表：错误码全表、环境变量清单
│   └── project/                    # 【项目资料】需求、思维导图、brief
│       ├── mindmaps/               # 功能思维导图（.mm / .xmind）
│       └── brief/                  # 产品 PPT 等（*.pptx 不进 Git，仅本地）
│
│ ─── ④ 运维与基础资料 ────────────────────────────────────
│
├── ops/
│   ├── accounts/                   # 【账号台账】三方开通核对（模板可提交）
│   │   └── local/                  # 【私密】真实密钥，已 .gitignore，勿提交
│   ├── nginx/                      # 【Nginx】api / admin / www 站点配置模板
│   └── pm2/                        # 【PM2】API 进程 ecosystem 配置模板
│
│ ─── ⑤ 脚本与 CI ─────────────────────────────────────────
│
├── scripts/                        # 【脚本】仓库级辅助工具
│   ├── gen_four_pages.py           # 官网原型页面生成脚本
│   ├── fix_all.py                  # 原型批量修补脚本
│   └── smoke/                      # 奠基期压测：k6 100 并发 health 冒烟
│
└── .github/
    └── workflows/
        └── ci.yml                  # 【CI】pnpm install + typecheck（基础流水线）
```

## 对照速查

| 你想做…                        | 去哪个目录                              |
| ------------------------------ | --------------------------------------- |
| 改官网 / 小程序 / 后台**原型** | `prototypes/web-pc` · `mp-h5` · `admin` |
| 写正式官网 / 后台 / 小程序     | `apps/web` · `admin` · `mp`             |
| 写后端 API                     | `server/`                               |
| 改错误码、API 类型、设计色     | `packages/`                             |
| 查架构规范                     | `docs/platform-foundation/`             |
| 配 Nginx / PM2 / 账号清单      | `ops/`                                  |
| 跑冒烟压测                     | `scripts/smoke/`                        |

## 常用命令

```bash
pnpm install       # 安装依赖
pnpm dev:web       # 启动官网（脚手架后）
pnpm dev:admin     # 启动后台
pnpm dev:api       # 启动 API
pnpm build         # 全仓构建
pnpm typecheck     # 类型检查
```
