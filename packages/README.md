# 共享包（packages）

Monorepo 内跨应用复用的代码，**禁止**引用 `prototypes/`。

| 包 | 用途 | 消费者 |
|----|------|--------|
| `@aibo/shared-types` | API 响应、分页、通用 TS 类型 | 全仓 |
| `@aibo/constants` | 错误码、路由前缀、枚举 | 全仓 |
| `@aibo/api-client` | HTTP 封装（requestId、Bearer） | web、admin |
| `@aibo/ui-tokens` | 设计令牌（颜色、字体） | web、admin |

规范来源：[`docs/platform-foundation/`](../docs/platform-foundation/README.md)
