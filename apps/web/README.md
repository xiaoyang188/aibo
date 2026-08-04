# @aibo/web

矮萝卜官网 · **Vue 3 + Vite MPA**

## 能力范围（首发）

- 首页（Banner / 方案推荐 / 站点配置驱动区块）
- 方案列表与详情、帮助中心、关于、合作咨询、CMS 单页
- **不做**短租设备目录（设备在小程序）

开发与内容配置见仓库 [`ops/web-content-checklist.md`](../../ops/web-content-checklist.md)。

## 开发

```bash
pnpm install
pnpm dev:api    # :7001
pnpm dev:web    # :5174，/api 代理到 API
```

| 路径 | 说明 |
|------|------|
| `/` | 首页 |
| `/solutions.html` | 方案列表 |
| `/solution.html?id=` | 方案详情 |
| `/help.html` | 帮助 |
| `/about.html` | 关于 |
| `/consult.html` | 合作咨询 |
| `/page.html?slug=` | CMS 单页 |

## 构建

```bash
pnpm --filter @aibo/web build
```

产物在 `apps/web/dist/`，可静态托管。

原型参考：`prototypes/web-pc/`（仅视觉参考，不直接上生产）。
