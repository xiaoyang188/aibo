# 生产代码（apps）

三端正式工程，与 `prototypes/` 分离。

| 包名 | 目录 | 技术栈 | 状态 |
|------|------|--------|------|
| `@aibo/web` | `web/` | Vue 3 + Vite（MPA） | 待脚手架 |
| `@aibo/admin` | `admin/` | Vue Vben Admin | 待脚手架 |
| `@aibo/mp` | `mp/` | 微信小程序原生 | 待脚手架 |

API：`@aibo/server` → 仓库根 `server/`（Midway）

共享包：`packages/` · 规范：`docs/platform-foundation/`

```bash
pnpm dev:web      # 官网
pnpm dev:admin    # 后台
pnpm dev:api      # API
pnpm build        # 全仓构建（turbo）
```
