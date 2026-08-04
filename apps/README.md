# 生产代码（apps）

三端正式工程，与 `prototypes/` 分离。

| 包名 | 目录 | 技术栈 | 状态 |
|------|------|--------|------|
| `@aibo/web` | `web/` | Vue 3 + Vite（MPA） | 品牌 / 方案 / 咨询；设备短租在小程序 |
| `@aibo/admin` | `admin/` | **Vue Vben Admin 5（web-antd）** · 独立子仓 | 线索订单 CMS / 广告位等已对接 |
| `@aibo/mp` | `mp/` | 微信小程序原生 | 登录 / 设备 / 清单 / 留资 / 订单 / 方案 / 帮助 / 站内信 |

API：`@aibo/server` → 仓库根 `server/`（Midway）

> `apps/admin` 自带 `packages/` / `internal/`，**不在**根 `pnpm-workspace` 内；用 `pnpm --dir apps/admin install` / `pnpm dev:admin`。

共享包：`packages/` · 规范：`docs/platform-foundation/`

```bash
pnpm dev:web      # 官网 :5174
pnpm dev:admin    # 后台 :5173（Vben）
pnpm dev:api      # API  :7001
# 小程序：微信开发者工具打开 apps/mp
pnpm build        # 根仓构建（不含 admin）
pnpm build:admin  # Vben 后台构建
```
