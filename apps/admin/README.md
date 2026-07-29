# @aibo/admin

矮萝卜（aibo）运营后台 — **奠基期精简壳**（Vue 3 + Vite + TypeScript + Ant Design Vue）。

完整 [Vben Admin 5](https://github.com/vbenjs/vue-vben-admin) 方案需 **Node ≥ 22**，后续可在业务稳定后整体替换；当前壳已对接登录与基础布局，便于先行联调 API。

## 开发

在 monorepo 根目录：

```bash
pnpm install
pnpm --filter @aibo/admin dev
```

或使用根脚本：

```bash
pnpm dev:admin
```

默认端口 **5173**。API 经 Vite 代理：`/api` → `http://127.0.0.1:7001`。

## 构建

```bash
pnpm --filter @aibo/admin build
```

## 登录（本地测试）

1. 确保后端 `@aibo/server` 已启动（`:7001`）
2. 打开 `/login`，输入手机号并获取验证码
3. 本地 captcha 已固定为 `test-captcha-ok`；若接口返回 `debugCode`，页面会展示测试验证码

## 技术栈

- Vue 3 + Vite 6 + TypeScript
- Ant Design Vue 4（主题色 `#C94C1A`）
- Vue Router + axios（统一 `{ code, msg, data, requestId }` 响应）
