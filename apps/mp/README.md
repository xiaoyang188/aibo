# @aibo/mp

矮萝卜微信小程序 · **原生**（奠基期空壳）

## 打开方式

1. 启动 API：`pnpm dev:api`
2. 微信开发者工具 → 导入项目 → 目录选 `apps/mp`
3. AppID 可用测试号 / `touristappid`
4. 详情 → 本地设置 → **不校验合法域名**（local 联调）

默认 `apiBase`：`http://127.0.0.1:7001`（见 `app.js`）。真机调试请改为电脑局域网 IP。

## 页面

| 路径 | 说明 |
|------|------|
| `pages/index` | 首页 + health / 资料 |
| `pages/login` | wx-login → bind-phone 联调 |

## 说明

- `WECHAT_MODE=test` 时后端不调微信正式 API
- 共享 TS 包无法被原生小程序直接引用，契约以 `utils/api.js` 对齐 `{ code, msg, data, requestId }`
- 业务页（设备/订单等）业务期再加；原型见 `prototypes/mp-h5/`
