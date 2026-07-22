# 01 · API 契约（API Contract）

> **步骤 2 定稿** · 决策日期：2026-07-22  
> 全项目唯一响应格式；小程序、Vben 后台、官网共用。奠基期所有接口必须遵守。

---

## 1. 基础约定

| 项 | 约定 |
|----|------|
| 协议 | HTTPS only（local 可用 HTTP） |
| 编码 | UTF-8 |
| 内容类型 | `application/json` |
| 版本前缀 | **`/v1`**（路径版本） |
| 鉴权头 | `Authorization: Bearer <access_token>` |
| 示例基址 | `https://api.aibo.com/v1` |

### 1.1 路径前缀与信任域

| 前缀 | 用途 | 鉴权 |
|------|------|------|
| `/v1/mp/*` | 小程序 | `type: mp` |
| `/v1/admin/*` | 后台 | `type: admin` |
| `/v1/web/*` | 官网（业务期） | 多数匿名 |
| `/v1/common/*` | 公共 | 按接口：匿名 / 需登录 |
| `/v1/callback/*` | 微信回调 | 签名校验，非 Bearer |

---

## 2. 统一响应结构

### 2.1 字段定义

```json
{
  "code": 0,
  "msg": "ok",
  "data": {},
  "requestId": "req_8f3a2b1c"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `code` | number | 是 | `0` = 成功；非 `0` = 失败 |
| `msg` | string | 是 | 给人阅读的短句；成功默认 `"ok"` |
| `data` | any | 是 | 见 §2.2 类型约定 |
| `requestId` | string | 是 | 全链路追踪 ID，每条响应必有 |

**禁止**：同时使用 `message` 与 `msg`；禁止 `success: true` 混用。

### 2.2 `data` 类型约定（按接口语义）

| 接口返回语义 | 成功时 `data` | 无数据时 `data` |
|--------------|---------------|-----------------|
| **单个对象** | object | `{}` |
| **列表** | array | `[]` |
| **分页列表** | 见 §4 | `list: []`，`total: 0` |
| **纯动作**（如登出） | `{}` 或 `null` | 统一用 `{}` |
| **失败** | **`null`** | 错误时固定 `null`，不返回 `[]`/`{}` |

> 原则：**成功时 `data` 形状与接口文档一致；失败时 `data` 一律 `null`。**

### 2.3 成功示例

**对象：**

```json
{
  "code": 0,
  "msg": "ok",
  "data": { "userId": "u_001", "nickname": "微信用户" },
  "requestId": "req_a1b2c3d4"
}
```

**列表：**

```json
{
  "code": 0,
  "msg": "ok",
  "data": [],
  "requestId": "req_a1b2c3d4"
}
```

**失败：**

```json
{
  "code": 40101,
  "msg": "未登录或登录已过期",
  "data": null,
  "requestId": "req_a1b2c3d4"
}
```

---

## 3. HTTP 状态码策略（A+）

| HTTP | 使用场景 |
|------|----------|
| **200** | 请求已处理；业务成败看 `code` |
| **401** | 未带 token、token 无效或过期（中间件可直接返回） |
| **403** | 已登录但无权限（如 mp token 访问 admin） |
| **429** | 限流触发 |
| **500** | 未捕获的服务器异常 |

其余业务错误（参数错、验证码错、资源不存在等）：**HTTP 200 + 非 0 `code`**。

---

## 4. 分页结构

业务期列表接口统一使用：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "list": [],
    "total": 0,
    "page": 1,
    "pageSize": 20
  },
  "requestId": "req_xxx"
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `list` | array | 当前页数据；无数据为 `[]` |
| `total` | number | 总条数 |
| `page` | number | 当前页，从 1 开始 |
| `pageSize` | number | 每页条数，默认 20，最大 100 |

请求参数：`?page=1&pageSize=20`（GET）或 body 同名字段（POST，项目内统一一种）。

奠基期可不实现分页接口，但**新接口不得自造分页字段名**。

---

## 5. 错误码

采用**分区数字码**，全表见 [references/error-codes.md](./references/error-codes.md)。

| 区间 | 含义 |
|------|------|
| `0` | 成功 |
| `40001–40099` | 客户端 / 参数 / 业务校验 |
| `40101–40199` | 认证失败 |
| `40301–40399` | 授权失败 |
| `40401–40499` | 资源不存在 |
| `50001–50099` | 服务器内部错误 |
| `50301–50399` | 三方服务不可用 |

**规则**：

- 同一错误场景全项目共用一个 `code`
- `msg` 可本地化，但 `code` 不变
- 禁止把堆栈、SQL 写入 `msg`

---

## 6. 请求规范

### 6.1 公共请求头

| Header | 必填 | 说明 |
|--------|------|------|
| `Content-Type` | POST/PUT 是 | `application/json` |
| `Authorization` | 需登录接口是 | `Bearer <token>` |
| `X-Request-Id` | 否 | 客户端可传；未传则服务端生成 |

### 6.2 参数校验失败

```json
{
  "code": 40001,
  "msg": "参数校验失败：phone 格式不正确",
  "data": null,
  "requestId": "req_xxx"
}
```

可选扩展（业务期）：`data: { "fields": { "phone": "格式不正确" } }` — 奠基期用 `null` 即可。

### 6.3 幂等（业务期预埋）

写操作（提交意向、上传合同）须支持幂等键 `Idempotency-Key` header；奠基期写在规范中，实现可后置。

---

## 7. 奠基期接口白名单

以下接口奠基期**允许实现**；不在此列表的均为业务期：

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/v1/common/health` | 健康检查 |
| POST | `/v1/common/sms/send` | 发送短信验证码 |
| POST | `/v1/common/upload` | 文件上传 |
| POST | `/v1/mp/auth/wx-login` | 小程序微信登录 |
| GET | `/v1/mp/user/profile` | 当前用户（需 mp token） |
| POST | `/v1/admin/auth/sms-login` | 后台短信登录 |
| GET | `/v1/admin/auth/me` | 当前管理员 |
| POST | `/v1/admin/auth/logout` | 登出 |

---

## 8. 客户端（Vben / 小程序）对接要点

### Vben

```typescript
// 响应拦截：code !== 0 视为业务失败
if (res.code !== 0) {
  if (res.code >= 40101 && res.code <= 40199) redirectLogin();
  throw new BusinessError(res.code, res.msg, res.requestId);
}
return res.data;
```

### 小程序

- 401 HTTP 或 `code` 为 401xx → 跳登录
- 日志上报可带 `requestId`

---

## 9. 禁止项

- ❌ 接口返回 `{ success: true }` 或仅用 HTTP 状态无 body
- ❌ 有的接口用 `message`，有的用 `msg`
- ❌ 失败时 `data` 返回 `[]` 或 `{}`（必须 `null`）
- ❌ 成功列表返回 `null`（必须 `[]`）
- ❌ 错误码随手定义，不登记到 error-codes.md
- ❌ 破坏 `/v1` 前缀或信任域路径规则

---

## 修订记录

| 日期 | 说明 |
|------|------|
| 2026-07-22 | 步骤 2 定稿：msg、data 类型约定、requestId、分页、分区错误码、/v1 |
