# @aibo/mp

矮萝卜微信小程序 · 原生（登录 / 设备 / 清单 / 留资 / 订单 / 方案 / 帮助 / 站内信 / 反馈）

全站 `navigationStyle: custom`，标题与微信胶囊垂直对齐（`components/navbar`；首页为品牌顶栏）。

各页已配置分享（`onShareAppMessage` / `onShareTimeline`，json 含 `enableShareAppMessage` / `enableShareTimeline`）：内容页分享当前页；清单/订单/消息/登录等隐私页分享到首页。工具见 `utils/share.js`。

### 视觉与交互

- **视觉**：纯白页底 `#fff`、橙强调、奶油次级面；列表用描边圆角组 / 行卡（勿白底叠厚重阴影）；Token 见 `app.wxss`
- **交互**：对齐 `prototypes/mp-h5/`；规则见 `.cursor/rules/mp-visual-style.mdc`
- **城市**：`GET /v1/mp/regions` + 本地持久化；设备列表 `?city=` 按可租区域过滤
- **设备参数**：详情 `specs` 有数据才展示；需执行 `server/sql/025_device_specs.sql`
- **云端清单**：登录后 `GET/POST /v1/mp/cart*`；需执行 `server/sql/026_mp_cart.sql`

### 新增页面约定

1. 在页面 `.json` 注册 `"navbar": "/components/navbar/navbar"`
2. Tab 页：`<navbar title="标题" />`；非 Tab：加 `show-back="{{true}}"`
3. 动态标题用 `setData`，勿用 `wx.setNavigationBarTitle`
4. 度量复用 `utils/nav.js`（勿再抄胶囊计算）

## 打开方式

1. 启动 API：`pnpm dev:api`
2. 微信开发者工具 → 导入项目 → 目录选 `apps/mp`
3. AppID：测试可用 `touristappid`；正式请在公众平台创建小程序后，写入 `project.config.json` 的 `appid` 或本地 `project.private.config.json`
4. 详情 → 本地设置 → **不校验合法域名**（local 联调）
5. 站内信需执行 SQL：`server/sql/020_inbox_message_user.sql`
6. 设备参数需执行 SQL：`server/sql/025_device_specs.sql`
7. 云端清单需执行 SQL：`server/sql/026_mp_cart.sql`

默认 `apiBase`：`https://api.gzxzzn.com`（开发者工具 / 体验版 / 正式版均走线上）。

- **微信公众平台** → 开发管理 → 开发设置 → **服务器域名**：
  - request：`https://api.gzxzzn.com`
  - uploadFile：`https://api.gzxzzn.com`
  - downloadFile：`https://api.gzxzzn.com`（封面图等网络图）
- **本地联调**：`app.js` 顶部 `USE_LOCAL_API = true`，并勾选「不校验合法域名」；首页轮播读 **小程序 · 首页轮播**（`mp_home_banner`），启动页读 **小程序 · 启动页**（`mp_splash`，无图时用本地兜底）。
- 服务器 `.env` 建议：`PUBLIC_API_BASE=https://api.gzxzzn.com`。


## 页面

| 路径 | 说明 |
|------|------|
| `pages/index` | 首页 |
| `pages/devices` / `device-detail` | 设备列表 / 详情 |
| `pages/solutions` / `solution-detail` | 方案列表 / 详情 |
| `pages/cart` / `lead-form` | 清单 / 留资 |
| `pages/submissions` | 我的提交 |
| `pages/orders` / `order-detail` | 我的订单（只读） |
| `pages/help` / `article-detail` | 帮助中心 / 文章 |
| `pages/about` / `cms-page` | 关于 / 协议隐私 |
| `pages/feedback` | 意见反馈 |
| `pages/messages` / `message-detail` | 站内信 |
| `pages/service` / `mine` / `login` | 客服 / 我的 / 登录 |

## 接口依赖

- 认证：`/v1/mp/auth/*` · `/v1/mp/user/profile`
- 设备：`/v1/mp/devices*` · `/v1/mp/device-categories` · `/v1/mp/regions`
- 留资/提交：`POST/GET /v1/mp/leads`
- 清单：`GET/POST/PUT /v1/mp/cart*`（需登录）
- 订单：`GET /v1/mp/orders*`
- 反馈：`POST /v1/mp/feedback`
- 站内信：`GET/POST /v1/mp/messages*`
- 内容：`/v1/web/solutions*` · `/v1/web/articles*` · `/v1/web/pages` · `/v1/web/ads` · `/v1/web/site-config`
