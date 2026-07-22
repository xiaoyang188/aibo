# 05 · 运维与可观测（Ops & Observability）

> **步骤 6 定稿** · 决策日期：2026-07-22  
> 日志、健康检查、限流、发布回滚、压测冒烟、审计表规范。

---

## 1. 总原则

| 原则 | 说明 |
|------|------|
| 可定位 | 任意请求可通过 `requestId` 串联全链路 |
| 可验收 | health 暴露依赖状态，奠基期验收必须全绿 |
| 可回滚 | 手动发版 + PM2 保留上一版本 |
| 奠基期克制 | 审计只建表不写业务；APM/链路追踪业务期再说 |

---

## 2. 日志

### 2.1 格式：JSON 结构化

奠基期统一 **JSON 单行** 输出到 stdout，由 PM2 / 宝塔收集。

**必填字段**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `time` | ISO8601 | 日志时间 |
| `level` | string | `debug` / `info` / `warn` / `error` |
| `msg` | string | 人类可读摘要 |
| `requestId` | string | 与 API 响应一致；非 HTTP 场景可空 |
| `env` | string | `local` / `test` / `prod` |

**HTTP 请求日志（info）**：

```json
{
  "time": "2026-07-22T10:00:00.000Z",
  "level": "info",
  "msg": "request completed",
  "requestId": "req_abc123",
  "env": "test",
  "method": "POST",
  "path": "/v1/admin/auth/sms-login",
  "status": 200,
  "durationMs": 45,
  "userId": "u_xxx",
  "clientIp": "10.0.0.1"
}
```

**错误日志（error）**：

```json
{
  "time": "2026-07-22T10:00:01.000Z",
  "level": "error",
  "msg": "sms adapter failed",
  "requestId": "req_abc123",
  "env": "prod",
  "code": 50301,
  "err": "AliyunSmsError",
  "stack": "..."
}
```

### 2.2 禁止项

- ❌ 日志输出手机号明文、验证码、JWT、OSS 密钥
- ❌ `console.log` 散落（统一 logger）
- ❌ prod 开启 `debug` 级别

### 2.3 日志保留（奠基期）

| 环境 | 策略 |
|------|------|
| local | 终端即可 |
| test / prod | PM2 日志文件轮转，保留 **7 天**（宝塔或 `pm2-logrotate`） |

业务期再接入 SLS / ELK。

---

## 3. 健康检查

### 3.1 端点

```text
GET /v1/common/health
```

**无需鉴权**，供 Nginx / 运维 / 监控探测。

### 3.2 响应（完整依赖状态）

成功示例（HTTP 200）：

```json
{
  "code": 0,
  "msg": "ok",
  "data": {
    "status": "ok",
    "uptime": 86400,
    "version": "0.1.0-foundation",
    "checks": {
      "mysql": { "status": "ok", "latencyMs": 3 },
      "redis": { "status": "ok", "latencyMs": 1 }
    }
  },
  "requestId": "req_health"
}
```

任一依赖失败（HTTP **503**）：

```json
{
  "code": 50300,
  "msg": "service unavailable",
  "data": {
    "status": "degraded",
    "checks": {
      "mysql": { "status": "ok", "latencyMs": 3 },
      "redis": { "status": "fail", "error": "ECONNREFUSED" }
    }
  },
  "requestId": "req_health"
}
```

### 3.3 检查项

| 依赖 | 方式 | 超时 |
|------|------|------|
| MySQL | `SELECT 1` | 3s |
| Redis | `PING` | 2s |

奠基期**不检查** OSS / 微信 / 短信（避免外部依赖拖垮 health）；三方连通性在集成测试中验证。

### 3.4 Nginx 配合

可将 `api.` 的 `/v1/common/health` 配置为 upstream 探活（可选）。

---

## 4. 限流

奠基期在网关或中间件实现，与 02-auth-security 一致：

| 场景 | 规则 |
|------|------|
| 短信发送 | 同手机号 60s 1 次；同 IP 10 次/分钟 |
| 登录失败 | 同 IP 20 次/分钟 → 临时封禁 |
| 通用 API | 同 IP 120 次/分钟（可配置） |

超限返回 `40003`，日志 `warn` 级别记录。

存储：**Redis** 计数器，key 带 `env` 前缀。

---

## 5. 发布与回滚

### 5.1 奠基期流程（手动）

```text
1. git pull / 上传构建产物
2. npm ci && npm run build
3. pm2 reload aibo-api --update-env   # 零停机重载
4. curl https://api.xxx.com/v1/common/health
5. 冒烟脚本（见 §6）
```

### 5.2 回滚

```text
1. git checkout <上一 tag/commit>
2. npm ci && npm run build
3. pm2 reload aibo-api
4. health + 冒烟
```

PM2 配置建议保留 `max_memory_restart`；奠基期不做蓝绿。

### 5.3 发布检查清单

```text
□ 环境变量与 03-deployment-env 一致
□ prod 密钥未误用 test 值
□ health 全绿
□ 冒烟通过
□ 业务接口仍为 0（严格零业务）
```

---

## 6. 性能冒烟（奠基期验收）

| 项 | 约定 |
|----|------|
| 是否执行 | **是** |
| 工具 | k6 / autocannon / wrk 任选 |
| 场景 | 主要压 `GET /v1/common/health` + 少量 `POST /v1/common/sms/send`（test 模式） |
| 并发 | **100** |
| 时长 | **5 分钟** |
| 通过标准 | 错误率 < 1%；P95 < 500ms（health）；无 PM2 重启 |

> 奠基期目标：**验证单实例 + Nginx 无状态路径可扛基础流量**，非 1w 并发目标（见 00-charter）。

脚本建议放 `scripts/smoke/`（业务仓创建时），本规范目录不强制附带可执行脚本。

---

## 7. 操作审计（奠基期：仅 Schema）

奠基期**不写入业务审计**，但须**建表 + 字段规范**，业务期直接复用。

### 7.1 表：`audit_log`

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | BIGINT PK | 自增 |
| `request_id` | VARCHAR(64) | 关联请求 |
| `actor_id` | VARCHAR(64) | 操作人 ID |
| `actor_type` | ENUM | `admin` / `mp` / `system` |
| `action` | VARCHAR(64) | 如 `login` / `logout` / `order.update` |
| `resource` | VARCHAR(128) | 资源类型或路径 |
| `resource_id` | VARCHAR(64) | 资源 ID，可空 |
| `detail` | JSON | 变更摘要（脱敏） |
| `ip` | VARCHAR(45) | 客户端 IP |
| `created_at` | DATETIME | 创建时间 |

索引：`(actor_id, created_at)`、`(action, created_at)`。

### 7.2 奠基期要求

- [ ] Migration 创建 `audit_log` 表
- [ ] 提供 `AuditService.log()` 空实现或 no-op
- [ ] **不**在登录等业务流程中调用（业务期再接）

---

## 8. 监控告警（奠基期最小集）

| 项 | 方式 |
|----|------|
| 进程存活 | PM2 `pm2 status` / 宝塔进程监控 |
| health | 人工或 cron `curl`；失败钉钉/短信**业务期** |
| 磁盘 / CPU | 宝塔自带 |
| APM / 链路追踪 | **业务期** |

---

## 9. 奠基期运维验收

- [ ] 全链路 JSON 日志含 `requestId`
- [ ] health 返回 mysql + redis 状态
- [ ] 依赖故障时 health 返回 503 + degraded
- [ ] 限流触发可观测（日志 + 40003）
- [ ] 100 并发 5 分钟冒烟通过
- [ ] `audit_log` 表已建，业务未写入
- [ ] 手动发布 + 回滚流程文档化（本文 §5）

---

## 修订记录

| 日期 | 说明 |
|------|------|
| 2026-07-22 | 步骤 6 定稿：JSON 日志、完整 health、100 并发冒烟、审计仅 Schema |
