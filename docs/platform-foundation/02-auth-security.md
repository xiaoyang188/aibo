# 02 · 鉴权与安全（Auth & Security）

> **步骤 3 定稿** · 决策日期：2026-07-22  
> Token、加密、登录、限流、人机验证；奠基期后台仅短信登录。

---

## 1. 总原则

1. **JWT 是签名，不是加密** — 传输靠 HTTPS；payload 禁止放敏感明文。
2. **四套信任域不混用** — `mp` / `admin` token 不得跨前缀访问。
3. **密钥不进 Git** — 全走环境变量，三套环境隔离。
4. **失败不明确提示** — 登录失败统一文案，不暴露「用户是否存在」。

---

## 2. JWT 规范

### 2.1 算法与密钥

| 项 | 约定 |
|----|------|
| 算法 | **HS256**（仅此，防算法降级攻击） |
| 密钥 | 环境变量 `JWT_SECRET`，长度 ≥ 32 字符随机 |
| 签发 | 仅 AuthService / 等价模块 |
| 校验 | 中间件：验签 + `exp`（若存在）+ `type` 与路由匹配 |

### 2.2 Access Token 载荷（极简）

```json
{
  "sub": "用户ID",
  "type": "mp | admin",
  "role": "operator",
  "iat": 1730000000,
  "exp": 1730086400
}
```

**禁止放入 payload**：手机号明文、密码、微信 `session_key`、OSS 密钥。

### 2.3 有效期策略（可配置 · 默认长期有效）

通过环境变量配置，**单位：天**。

| 环境变量 | 适用 | 默认值 | 说明 |
|----------|------|--------|------|
| `JWT_MP_ACCESS_DAYS` | 小程序 access | **`0` = 长期有效** | `0` 表示不设 `exp` 或设极远未来；>0 则按天过期 |
| `JWT_ADMIN_ACCESS_DAYS` | 后台 access | **`0` = 长期有效** | 同上 |

> **说明**：`0` = 长期有效指 access token 不因时间自动失效；**登出、改密、黑名单仍可使 token 失效**（见 refresh / Redis 黑名单）。  
> 生产环境若需强制过期，将对应变量设为具体天数（如 `7`）。

### 2.4 Refresh Token

| 项 | 约定 |
|----|------|
| 是否使用 | **是** |
| 存储 | **Redis**，key：`refresh:{token}` → `{ userId, type, role }` |
| 有效期 | 环境变量 `JWT_REFRESH_DAYS`，默认 **7**（天） |
| 传递 | 响应 body 返回；刷新接口 body 提交 |
| 登出 | 删除 Redis 中 refresh；可选将 access 加入黑名单 |

**刷新接口（奠基期可预留）**：

```http
POST /v1/common/auth/refresh
Body: { "refreshToken": "..." }
```

### 2.5 传递方式

```http
Authorization: Bearer <access_token>
```

### 2.6 校验中间件流程

```text
1. 解析 Authorization: Bearer
2. verify JWT（HS256）
3. 若 payload 含 exp → 校验未过期
4. 可选：Redis 黑名单检查 jti / sub
5. 校验 type 与路径：
   - /v1/mp/*    → type === 'mp'
   - /v1/admin/* → type === 'admin'
6. 注入 ctx.user = { userId, type, role }
```

### 2.7 越权防护

- 访问 `/v1/admin/*` 资源：必须 `type === 'admin'` + RBAC（奠基期可仅校验 type）。
- 访问用户自有资源：Service 层 `where userId = ctx.user.userId`。
- mp token 访问 admin → **HTTP 403** + `code: 40301`。

---

## 3. 登录方式（奠基期）

### 3.1 小程序

| 步骤 | 说明 |
|------|------|
| 1 | `wx.login()` 获取 `code` |
| 2 | `POST /v1/mp/auth/wx-login` `{ code }` |
| 3 | 服务端 `code2Session`（AppSecret 仅服务端） |
| 4 | 查/建用户，签发 access + refresh |
| 5 | 可选：绑定手机号（微信解密，服务端完成） |

### 3.2 后台（奠基期仅短信）

| 步骤 | 说明 |
|------|------|
| 1 | Vben 滑块验证通过，获得 `captchaToken` |
| 2 | `POST /v1/common/sms/send` `{ phone, captchaToken, scene: 'admin_login' }` |
| 3 | `POST /v1/admin/auth/sms-login` `{ phone, code }` |
| 4 | 签发 `type: admin` 的 access + refresh |

**奠基期不做**：账号密码登录（业务期可加 bcrypt）。

---

## 4. 人机验证与短信验证码（分环境）

### 4.1 滑块验证码（Vben）

| 环境 | 行为 |
|------|------|
| **local / test** | **测试验证码模式**：后端可接受约定测试 `captchaToken`（如配置 `CAPTCHA_TEST_TOKEN`），或简化校验；**短信码可随机生成并写日志/Redis，不真发阿里云** |
| **prod** | **正式模式**：校验 Vben 滑块产生的 `captchaToken`（一次性、短期、Redis 存） |

环境变量：

| 变量 | 说明 |
|------|------|
| `CAPTCHA_MODE` | `test` \| `prod` |
| `CAPTCHA_TEST_TOKEN` | test 模式下允许的固定 token（仅 local/test） |

### 4.2 短信验证码

| 环境 | 行为 |
|------|------|
| **local / test** | `SMS_MODE=test`：验证码**随机生成**，存 Redis，**不调用阿里云**；可在响应或日志中输出（仅 test） |
| **prod** | `SMS_MODE=prod`：调用阿里云短信；验证码存 Redis，校验后删除 |

环境变量：

| 变量 | 说明 |
|------|------|
| `SMS_MODE` | `test` \| `prod` |
| `SMS_CODE_TTL` | 秒，默认 **300** |
| `SMS_CODE_LENGTH` | 默认 **6** |

### 4.3 限流（全环境生效）

| 维度 | 规则 |
|------|------|
| 同手机号 | 60 秒内 1 次 |
| 同 IP | 每小时上限（可配置，默认 20） |
| 验证码错误 | 同手机 5 次错误，作废当前码 |
| 后台登录失败 | 同 IP 5 次 / 15 分钟锁定 |

Redis key 命名见 §6。

---

## 5. 敏感数据加密

### 5.1 手机号

| 项 | 约定 |
|----|------|
| 存库 | **AES-256-GCM** 加密，环境变量 `AES_KEY`（32 字节） |
| 展示 | 脱敏：`138****8000` |
| 日志 | **禁止**完整手机号 |
| 搜索 | 手机号 hash 索引或加密后精确匹配（实现期二选一，须文档化） |

### 5.2 密码（业务期预留）

| 项 | 约定 |
|----|------|
| 算法 | **bcrypt**，cost = 10 |
| 奠基期 | 不使用 |

### 5.3 微信 session_key

- 仅服务端短期使用，用于解密手机号。
- **不得**返回前端，**不得**写入 JWT，**不得**打日志。

---

## 6. Redis Key 命名规范

| Key 模式 | 用途 | TTL |
|----------|------|-----|
| `sms:code:{phone}` | 短信验证码 | 300s |
| `sms:limit:phone:{phone}` | 发码频率 | 60s |
| `sms:limit:ip:{ip}` | IP 限流 | 1h |
| `sms:fail:{phone}` | 验证失败计数 | 15min |
| `captcha:token:{id}` | 滑块验证结果 | 300s |
| `refresh:{token}` | refresh token | 按 JWT_REFRESH_DAYS |
| `auth:blacklist:{jti}` | access 黑名单（可选） | 至 access 原过期 |
| `login:lock:ip:{ip}` | 登录锁定 | 15min |

---

## 7. 日志安全

**禁止写入日志**：

- access / refresh token 全文
- 短信验证码
- `session_key`、AppSecret、OSS AK/SK
- 完整手机号

**必须记录**（脱敏后）：

- `requestId`、`userId`、`path`、耗时、`code`
- 安全事件：登录失败、限流触发、越权尝试

---

## 8. 奠基期鉴权相关接口

| 方法 | 路径 | 鉴权 |
|------|------|------|
| POST | `/v1/common/sms/send` | 匿名 + captchaToken + 限流 |
| POST | `/v1/mp/auth/wx-login` | 匿名 |
| GET | `/v1/mp/user/profile` | mp token |
| POST | `/v1/admin/auth/sms-login` | 匿名 + 限流 |
| GET | `/v1/admin/auth/me` | admin token |
| POST | `/v1/admin/auth/logout` | admin token |
| POST | `/v1/common/auth/refresh` | refresh token（可奠基期预留） |

---

## 9. 风险与建议（架构师备注）

| 风险 | 建议 |
|------|------|
| access 默认长期有效 | 依赖 refresh 吊销与登出；敏感操作建议二次验证（业务期） |
| test 模式短信泄露 | **禁止** `SMS_MODE=test` 用于 prod |
| test captcha token 固定 | prod 部署检查清单必须验证 `CAPTCHA_MODE=prod` |

---

## 10. 禁止项

- ❌ AppSecret / OSS AK 出现在前端或 Git
- ❌ mp 与 admin 共用同一 token 类型
- ❌ 验证码校验成功后不删除 Redis
- ❌ prod 环境使用测试短信或测试滑块
- ❌ JWT payload 存手机号明文

---

## 修订记录

| 日期 | 说明 |
|------|------|
| 2026-07-22 | 步骤 3 定稿：可配置天数默认长期、refresh、AES 手机号、仅短信后台登录、分环境验证码 |
