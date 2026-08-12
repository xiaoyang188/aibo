# 环境变量清单（Environment Variables）

> 隶属部署与鉴权规范 · **禁止**将真实值提交 Git。  
> 复制为 `server/.env.example` 时去掉「示例」列真实密钥。

---

## 应用基础

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `NODE_ENV` | 是 | `production` | `local` / `test` / `production` |
| `MIDWAY_SERVER_PORT` | 否 | `7001` | API 监听端口 |

---

## JWT 与加密

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `JWT_SECRET` | 是 | `(随机≥32字符)` | HS256 密钥 |
| `JWT_MP_ACCESS_DAYS` | 否 | `0` | 小程序 access 有效天数；`0`=长期有效 |
| `JWT_ADMIN_ACCESS_DAYS` | 否 | `0` | 后台 access 有效天数；`0`=长期有效 |
| `JWT_REFRESH_DAYS` | 否 | `7` | refresh token 有效天数 |
| `AES_KEY` | 是 | `(32字节)` | 手机号等字段 AES-256-GCM |

---

## 数据库

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `MYSQL_HOST` | 是 | `rm-xxx.mysql.rds.aliyuncs.com` | RDS 地址 |
| `MYSQL_PORT` | 否 | `3306` | |
| `MYSQL_USER` | 是 | `aibo` | |
| `MYSQL_PASSWORD` | 是 | `***` | |
| `MYSQL_DATABASE` | 是 | `aibo` | |

---

## Redis

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `REDIS_HOST` | 是 | `r-xxx.redis.rds.aliyuncs.com` | |
| `REDIS_PORT` | 否 | `6379` | |
| `REDIS_PASSWORD` | 是 | `***` | |
| `REDIS_DB` | 否 | `0` | |

---

## 微信（小程序）

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `WECHAT_MODE` | 是 | `test` / `prod` | test 不调微信正式 API |
| `WECHAT_APP_ID` | prod 是 | `wx...` | |
| `WECHAT_APP_SECRET` | prod 是 | `***` | 仅服务端 |

---

## 阿里云短信

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `SMS_MODE` | 是 | `test` / `prod` | test 不发真短信 |
| `ALIYUN_ACCESS_KEY_ID` | prod 是 | `LT...` | 可与 OSS 共用或分账号 |
| `ALIYUN_ACCESS_KEY_SECRET` | prod 是 | `***` | |
| `SMS_SIGN_NAME` | prod 是 | `矮萝卜` | 已审核签名 |
| `SMS_TEMPLATE_CODE` | prod 是 | `SMS_xxx` | 验证码模板 |
| `SMS_CODE_TTL` | 否 | `300` | 秒 |
| `SMS_CODE_LENGTH` | 否 | `6` | |

---

## 阿里云 OSS

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `OSS_MODE` | 是 | `test` / `prod` | test=本地盘模拟 |
| `OSS_LOCAL_ROOT` | test 否 | `.data/oss` | 相对 `server/` 的落盘目录 |
| `PUBLIC_API_BASE` | test 否 | `http://127.0.0.1:7001` | 本地签名下载 URL 前缀；生产用 `https://api.gzxzzn.com` |
| `WEB_ASSETS_ROOT` | 生产建议 | （空则尝试默认路径） | 官网静态图目录，小程序封面用。客户机填 `D:/aibo/web/assets` |
| `OSS_REGION` | prod 是 | `oss-cn-hangzhou` | 与 ECS 同地域 |
| `OSS_BUCKET` | prod 是 | `aibo-prod` | 私有读写 |
| `OSS_ACCESS_KEY_ID` | prod 是 | `LT...` | |
| `OSS_ACCESS_KEY_SECRET` | prod 是 | `***` | |
| `OSS_UPLOAD_MAX_MB` | 否 | `10` | 图片/PDF 上传大小限制（MB） |
| `OSS_UPLOAD_VIDEO_MAX_MB` | 否 | `100` | 视频上传大小限制（MB）；中间件取二者较大值 |

---

## 人机验证

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `CAPTCHA_MODE` | 是 | `test` / `prod` | |
| `CAPTCHA_TEST_TOKEN` | test 是 | `test-captcha-ok` | 仅 local/test |

---

## 限流（可选覆盖默认值）

| 变量 | 必填 | 示例 | 说明 |
|------|------|------|------|
| `SMS_LIMIT_PER_PHONE_SEC` | 否 | `60` | 同手机发码间隔 |
| `SMS_LIMIT_PER_IP_HOUR` | 否 | `20` | 同 IP 每小时 |
| `LOGIN_FAIL_LOCK_COUNT` | 否 | `5` | 登录失败锁定次数 |

---

## 环境差异速查

| 变量 | local | test | prod |
|------|-------|------|------|
| `SMS_MODE` | test | test | **prod** |
| `WECHAT_MODE` | test | test | **prod** |
| `OSS_MODE` | test | test | **prod** |
| `CAPTCHA_MODE` | test | test | **prod** |
| `JWT_SECRET` | 本地 | 独立 | **独立** |
| 数据库 | 可本地 Docker | test 库 | **prod 库** |
