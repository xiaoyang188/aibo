# 性能冒烟（奠基期验收）

见 [`docs/platform-foundation/05-ops-observability.md`](../../docs/platform-foundation/05-ops-observability.md) §6。

## 目标

- **100 并发 × 5 分钟**
- 主要压 `GET /v1/common/health`
- 错误率 < 1%，P95 < 500ms

## 示例（k6）

```bash
# 安装 k6 后
k6 run scripts/smoke/health.k6.js -e BASE_URL=https://api.example.com
```

## 示例（curl 快速探测）

```bash
curl -s https://api.example.com/v1/common/health | jq .
```
