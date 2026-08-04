# API 服务（@aibo/server）

矮萝卜平台后端 · **Midway 3 + Koa（Node 20）**

## 能力摘要（首发）

- 鉴权：后台短信/密码登录、小程序微信登录、token 刷新
- 业务：线索（含 CSV 导出）、订单、设备与规格、小程序云端清单
- 内容：方案 / 文章 CMS、广告位（官网 / 小程序分端）、站点配置、站内信、后台通知、反馈
- 基础设施：短信（`SMS_MODE=test|prod`）、OSS 上传（`OSS_MODE=test|prod`，prod 接阿里云）、health

SQL 按序执行见 [`ops/sql-checklist.md`](../ops/sql-checklist.md) / [`server/sql/README.md`](./sql/README.md)。

## 本地启动

```bash
pnpm install
cp server/.env.example server/.env   # 填 MYSQL_PASSWORD
# 按 ops/sql-checklist.md 执行 001→026
pnpm --filter @aibo/server seed:admin   # 默认后台账号见 seed 脚本

pnpm dev:api
```

改 `.env` 后需重启 `pnpm dev:api`。

本地 Memurai 若未设密码，请保持 `REDIS_PASSWORD=` 为空。

## 常用接口（节选）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/v1/common/health` | MySQL + Redis |
| POST | `/v1/common/sms/send` | 发短信验证码（test 返回 `debugCode`） |
| POST | `/v1/admin/auth/sms-login` | 后台短信登录 |
| POST | `/v1/admin/auth/password-login` | 后台手机号密码登录 |
| GET | `/v1/admin/leads` | 线索列表 |
| GET | `/v1/admin/leads/export` | 线索 CSV 导出 |
| POST | `/v1/mp/auth/wx-login` | 微信 code 登录 |
| POST | `/v1/common/upload` | 上传（MIME 白名单：jpeg/png/webp/gif/pdf） |
| GET | `/v1/common/files/download` | 本地签名下载（`OSS_MODE=test`） |

`SMS_MODE=test` / `WECHAT_MODE=test` / `CAPTCHA_MODE=test` / `OSS_MODE=test` 为本地默认。  
`prod` 模式须配置阿里云相关环境变量，缺配置时服务启动失败。

规范：[`docs/platform-foundation/`](../docs/platform-foundation/README.md)
