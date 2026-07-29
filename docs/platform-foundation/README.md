# 矮萝卜 · 平台奠基规范（Platform Foundation）

> 本目录存放**平台奠基期**架构规范，与效果图、业务需求文档分离。  
> 每完成一步决策，生成一份 `.md` 文件；全部完成后作为 Midway 后端与三端联调的「宪法」。

## 阶段定义

**平台奠基期**：定规范 + 空壳 API + 三方通 + 可部署；**不交付业务功能**。

## 三端技术栈（已定）

| 端 | 技术栈 | 包名 | 部署 |
|----|--------|------|------|
| 官网 PC | Vue 3 + Vite（MPA） | `@aibo/web` | GitHub Pages / 宝塔 |
| 小程序 | 微信原生 | `@aibo/mp` | 微信公众平台 |
| 后台 | Vue Vben Admin | `@aibo/admin` | 宝塔 `admin.` |
| API | Midway（Node 20） | `@aibo/server` | PM2 `api.` |

共享包：`packages/`（`shared-types`、`constants`、`api-client`、`ui-tokens`）

> 原型 `prototypes/` 仅参考；生产在 `apps/` + `server/`。

```bash
pnpm install && pnpm build
```

## 文档索引

| 步骤 | 文件 | 状态 | 说明 |
|------|------|------|------|
| 1 | [00-charter.md](./00-charter.md) | ✅ 已定稿 | 项目宪章：边界、阶段、已决策项 |
| 2 | [01-api-contract.md](./01-api-contract.md) | ✅ 已定稿 | API 契约：响应格式、错误码、版本 |
| 3 | [02-auth-security.md](./02-auth-security.md) | ✅ 已定稿 | 鉴权与安全：Token、加密、限流 |
| 4 | [03-deployment-env.md](./03-deployment-env.md) | ✅ 已定稿 | 部署与环境：宝塔、三套环境、配置 |
| 5 | [04-third-party.md](./04-third-party.md) | ✅ 已定稿 | 三方集成：微信、短信、OSS 边界 |
| 6 | [05-ops-observability.md](./05-ops-observability.md) | ✅ 已定稿 | 运维与可观测：日志、健康检查、压测 |

## 附表（references/）

| 文件 | 说明 |
|------|------|
| [references/error-codes.md](./references/error-codes.md) | 错误码全表（第 2 步后生成） |
| [references/env-variables.md](./references/env-variables.md) | 环境变量清单（第 4 步后生成） |

## 奠基期验收清单

- [x] 双轨登录跑通（小程序微信 + 后台短信，`*_MODE=test`）
- [x] OSS 上传 / 私有读签名 URL 跑通（`OSS_MODE=test` 本地盘）
- [x] 短信发码 / 校验跑通（含限流）
- [x] `/admin/*` 未登录 → 401；mp token 访问 admin → 403
- [x] 全链路 requestId 日志
- [x] health 含 DB + Redis
- [x] `.env.example` 完整，生产密钥未进 Git
- [x] 本目录 6 份规范已定稿
- [x] **业务接口 0 个**（严格零业务）

> 仍可后补：prod 真短信 / 真微信 / 真阿里云 OSS；官网与小程序业务页。
