# 三方账号开通核对清单

> 仅记录核对项与状态，**不写密钥**。密钥放 `local/`，或各环境 `.env`。

## 阿里云

| 项 | test | prod | 备注 |
|----|------|------|------|
| ECS | ☐ | ☐ | 宝塔 + Nginx + PM2 |
| RDS MySQL | ☐ | ☐ | 与 ECS 同地域 |
| Redis | ☐ | ☐ | 内网 + 密码 |
| OSS 私有桶 | ☐ | ☐ | 签名 URL |
| 短信服务 + 验证码模板 | ☐ | ☐ | 模板审核 |
| 域名 + SSL | ☐ | ☐ | `api.` / `admin.` / `www.` |
| RAM 子账号 AK（仅服务端） | ☐ | ☐ | 最小权限 |

## 微信

| 项 | test | prod | 备注 |
|----|------|------|------|
| 小程序 AppId | ☐ | ☐ | |
| 服务器域名 `api.{域名}` | ☐ | ☐ | HTTPS |
| 手机号快速验证组件 | ☐ | ☐ | 登录必绑手机 |

## 部署

| 项 | test | prod | 备注 |
|----|------|------|------|
| `SMS_MODE` | test | prod | |
| `CAPTCHA_MODE` | test | prod | |
| `JWT_SECRET` 独立 | ☐ | ☐ | 与 prod 不同 |
| health 全绿 | ☐ | ☐ | mysql + redis |
