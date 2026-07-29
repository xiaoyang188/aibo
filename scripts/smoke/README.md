# 冒烟脚本（奠基期）

见 [`docs/platform-foundation/05-ops-observability.md`](../../docs/platform-foundation/05-ops-observability.md) §6。

## 1. 功能联调冒烟（推荐先跑）

覆盖：health、短信登录、401/403、OSS 上传/下载/签名、小程序登录。

```bash
# 先启动 API
pnpm dev:api

# 另开终端
pnpm smoke:api
# 或
node scripts/smoke/foundation.mjs --base http://127.0.0.1:7001
```

要求：`SMS_MODE=test` / `WECHAT_MODE=test` / `OSS_MODE=test`，本机 MySQL + Redis 可用。

## 1c. 官网公开 API

```bash
node scripts/smoke/web-public.mjs --base http://127.0.0.1:7001
```

覆盖：site/home/ads/solutions/articles/pages + 合作留资 `POST /v1/web/coop-leads`（无需登录）。

## 2. 性能冒烟（k6）

- **100 并发 × 5 分钟**
- 主要压 `GET /v1/common/health`
- 错误率 < 1%，P95 < 500ms

```bash
k6 run scripts/smoke/health.k6.js -e BASE_URL=http://127.0.0.1:7001
```

## 3. curl 快速探测

```bash
curl -s http://127.0.0.1:7001/v1/common/health
```
