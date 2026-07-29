# @aibo/web

矮萝卜官网 · **Vue 3 + Vite MPA**（奠基期空壳）

## 开发

```bash
pnpm install
pnpm dev:api    # :7001
pnpm dev:web    # :5174，/api 代理到 API
```

页面入口：

| 路径 | 说明 |
|------|------|
| `/` | 首页 |
| `/about.html` | 关于 |

## 构建

```bash
pnpm --filter @aibo/web build
```

产物在 `apps/web/dist/`，可静态托管。

原型参考：`prototypes/web-pc/`（不直接上生产）。
