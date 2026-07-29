# API 服务（@aibo/server）

矮萝卜平台后端 · **Midway 3 + Koa（Node 20）**

奠基期已通：`health` + **后台短信登录** + **小程序微信登录（test）** + **本地 OSS 上传**；零业务 CRUD。

## 本地启动

```bash
pnpm install
cp server/.env.example server/.env   # 填 MYSQL_PASSWORD
# 建表
mysql -h 127.0.0.1 -u aibo -p aibo < server/sql/001_auth_tables.sql
# 注册后台账号（默认 13631288921 / admin123）
pnpm --filter @aibo/server seed:admin

pnpm dev:api
```

改 `.env` 后需重启 `pnpm dev:api`。

本地 Memurai 若未设密码，请保持 `REDIS_PASSWORD=` 为空（否则会有密码警告，一般仍可连）。

## 已实现接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/v1/common/health` | MySQL + Redis |
| POST | `/v1/common/sms/send` | 发短信验证码（test 返回 `debugCode`） |
| POST | `/v1/admin/auth/sms-login` | 后台短信登录 |
| POST | `/v1/admin/auth/password-login` | 后台手机号密码登录 |
| GET | `/v1/admin/auth/me` | 当前后台用户（admin token） |
| POST | `/v1/admin/auth/logout` | 登出 |
| POST | `/v1/mp/auth/wx-login` | 微信 code 登录 |
| POST | `/v1/mp/auth/bind-phone` | 绑定手机号后发 token |
| GET | `/v1/mp/user/profile` | 小程序资料（mp token） |
| POST | `/v1/common/auth/refresh` | 刷新 token |
| POST | `/v1/common/upload` | 上传文件（需登录；`OSS_MODE=test` 落盘 `server/.data/oss`） |
| GET | `/v1/common/files/download` | 本地签名下载 |
| POST | `/v1/common/files/sign` | 重新签发下载 URL（需登录） |

## 本地联调示例（PowerShell）

```powershell
# 1) 发码（captcha 用测试 token）
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:7001/v1/common/sms/send `
  -ContentType application/json `
  -Body '{"phone":"13800138000","captchaToken":"test-captcha-ok","scene":"admin_login"}'

# 2) 登录（填上一步返回的 debugCode）
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:7001/v1/admin/auth/sms-login `
  -ContentType application/json `
  -Body '{"phone":"13800138000","code":"123456"}'

# 3) 小程序：wx-login → bind-phone
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:7001/v1/mp/auth/wx-login `
  -ContentType application/json -Body '{"code":"dev-code-001"}'
# 再用返回的 wxSessionId + phone 调 /v1/mp/auth/bind-phone
```

`SMS_MODE=test` / `WECHAT_MODE=test` / `CAPTCHA_MODE=test` / `OSS_MODE=test` 为本地默认，不调阿里云/微信正式 API。

```powershell
# 4) 上传（需上一步 accessToken；文件字段名 file）
curl.exe -s -X POST http://127.0.0.1:7001/v1/common/upload `
  -H "Authorization: Bearer <accessToken>" `
  -F "file=@C:\path\to\demo.png;type=image/png" `
  -F "category=avatar"

# 5) 用返回的 url 下载；或 POST /v1/common/files/sign 重新签发
```

规范：[`docs/platform-foundation/`](../docs/platform-foundation/README.md)
