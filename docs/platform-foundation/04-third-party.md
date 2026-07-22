# 04 · 三方集成（Third-Party Integration）

> **步骤 5 定稿** · 决策日期：2026-07-22  
> 微信、短信、OSS 的 Adapter 边界；奠基期不接支付与物流。

---

## 1. 架构原则

```text
Controller → Service → Port(接口) → Adapter(实现)
                              ↓
                    WechatAdapter / SmsAdapter / OssAdapter
```

| 原则 | 说明 |
|------|------|
| 业务不知三方 | Service 只调 Port，禁止 `import ali-oss` |
| 失败可映射 | 三方异常 → `5030x` + 结构化日志 |
| 配置外置 | 密钥仅环境变量 |
| 分环境行为 | 短信/滑块见 02-auth-security §4 |

---

## 2. 微信小程序

### 2.1 奠基期能力范围

| 能力 | 奠基期 | 说明 |
|------|--------|------|
| `wx.login` → code2Session | ✅ | 获取 openid |
| 绑定手机号 | ✅ **必须** | 登录流程内完成，不允许多久仅 openid |
| 订阅消息 | ❌ | 业务期 |
| 微信支付 | ❌ | 不做 |
| 物流 | ❌ | 不做 |

### 2.2 登录流程（强制绑手机）

```text
1. 小程序 wx.login() → code
2. POST /v1/mp/auth/wx-login { code }
   → 若新用户：返回 needPhone: true + 临时会话或 partial token
3. 用户授权 getPhoneNumber → 服务端解密绑定
4. 返回完整 access + refresh + user
```

> 实现可合并为一步接口，但**业务结果**必须是：无手机号不能进入需登录态业务接口。

### 2.3 WechatAdapter 接口（Port）

```typescript
// 示意，非实现代码
interface WechatAuthPort {
  code2Session(code: string): Promise<{ openid: string; sessionKey: string }>;
  decryptPhone(sessionKey: string, encryptedData: string, iv: string): Promise<{ phone: string }>;
}
```

### 2.4 配置

见 [env-variables.md](./references/env-variables.md)：`WECHAT_APP_ID`、`WECHAT_APP_SECRET`

### 2.5 错误映射

| 场景 | code |
|------|------|
| code 无效/过期 | `40103` |
| 微信 API 不可用 | `50302` |
| 解密手机号失败 | `40001` |

### 2.6 禁止项

- ❌ AppSecret 下发前端
- ❌ session_key 返回客户端或写入 JWT
- ❌ 未绑手机号签发完整 mp token（若业务要求必须绑）

---

## 3. 阿里云短信

### 3.1 奠基期策略

| 项 | 选择 |
|----|------|
| 模板 | **单模板**：验证码 |
| test 环境 | `SMS_MODE=test`，随机码，不调阿里云 |
| prod 环境 | `SMS_MODE=prod`，调阿里云 API |

### 3.2 SmsAdapter 接口（Port）

```typescript
interface SmsPort {
  sendVerificationCode(phone: string, scene: string): Promise<void>;
  // scene 奠基期仅 'admin_login'，业务期扩展
}
```

### 3.3 发码前置条件

1. `captchaToken` 校验通过（见 02-auth-security）
2. 手机号格式合法
3. 限流通过

### 3.4 错误映射

| 场景 | code |
|------|------|
| 阿里云失败 | `50301` |
| 限流 | `40003` |

---

## 4. 阿里云 OSS

### 4.1 奠基期策略

| 项 | 选择 |
|----|------|
| 桶权限 | **私有** |
| 上传方式 | **后端中转**（`POST /v1/common/upload`） |
| 下载/预览 | **签名 URL**，有效期建议 15 分钟 |
| 文件类型 | **奠基期宽松**，业务期收紧为白名单 |

### 4.2 奠基期宽松类型（后续收紧）

允许常见类型，服务端仍须校验 MIME + 扩展名：

- 图片：`image/jpeg`、`image/png`、`image/webp`、`image/gif`
- 文档：`application/pdf`
- 其他：记录日志，奠基期可放行；**业务期改为拒绝**

### 4.3 存储路径规范

```text
{env}/{category}/{yyyy}/{mm}/{uuid}.{ext}

category 奠基期：
  upload/     通用上传测试
  contract/   合同（业务期）
  proof/      装机凭证（业务期）
  asset/      运营素材（业务期）
```

禁止用户自定义路径；禁止 `..` 路径穿越。

### 4.4 OssAdapter 接口（Port）

```typescript
interface OssPort {
  upload(buffer: Buffer, options: { category: string; mime: string; ext: string }): Promise<{ key: string; url: string }>;
  getSignedUrl(key: string, expiresSec?: number): Promise<string>;
}
```

奠基期 `upload` 返回的 `url` 应为**签名 URL** 或仅返回 `key` 由专用下载接口换签。

### 4.5 上传接口要求

| 项 | 约定 |
|----|------|
| 鉴权 | 需登录（mp 或 admin，按场景） |
| 大小 | `OSS_UPLOAD_MAX_MB`，默认 10MB |
| 响应 | `{ key, url }` 符合 01-api-contract |

### 4.6 错误映射

| 场景 | code |
|------|------|
| OSS 失败 | `50303` |
| 类型/大小不允许 | `40004` / `40005` |

---

## 5. 三方与环境的矩阵

| 能力 | local | test | prod |
|------|-------|------|------|
| 微信 code2Session | 真调或 mock 配置 | 真调 | 真调 |
| 手机号解密 | 真调 | 真调 | 真调 |
| 短信 | test 模式 | test 模式 | **阿里云** |
| OSS | 可用 test 桶 | test 桶 | **prod 私有桶** |

---

## 6. 奠基期三方验收

- [ ] 微信登录 + **绑手机号** 全流程跑通
- [ ] test 环境短信不发阿里云，验证码可校验
- [ ] prod 配置下短信真发（模板审核通过后）
- [ ] 上传文件至私有桶，签名 URL 可访问
- [ ] 业务 Service 无直接 SDK 引用（仅 Adapter）

---

## 7. 禁止项

- ❌ 前端持有 OSS AccessKey
- ❌ 合同/凭证桶公共读
- ❌ 奠基期接微信支付、物流 API
- ❌ 在 Controller 内直接 `axios` 调微信 API

---

## 修订记录

| 日期 | 说明 |
|------|------|
| 2026-07-22 | 步骤 5 定稿：私有 OSS、后端上传、必绑手机、单短信模板、宽松文件类型 |
