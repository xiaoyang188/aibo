# @aibo/admin

矮萝卜运营后台 · **Vue Vben Admin 5（web-antd）**

菜单与页面信息架构对齐 `prototypes/admin/`（工作台 / 租赁业务 / 商品配置 / 内容运营 / 系统设置）。

## 能力摘要（首发）

- 线索跟进与 CSV 导出、订单、设备与规格、方案 / 文章 CMS
- 广告位（官网 / 小程序分端）、站点配置、反馈与站内信、后台通知
- 登录：短信 / 手机号密码；权限为**单运营账号**（前端固定 `admin` codes，**暂不接 RBAC**）
- 忘记密码：**未开放自助找回**，请联系超级管理员重置

## 环境

- Node **≥ 22.18.0**
- pnpm ≥ 9.12

## 开发

```bash
pnpm dev:api
pnpm --dir apps/admin install   # 首次
pnpm dev:admin                  # http://localhost:5173
```

登录：`/auth/login`（密码；可切验证码）。忘记密码：`/auth/forget-password`（手机号 + 验证码重置）。

主题：使用 Vben 自带主题（右上角切换明暗 / 主题色）。  
若本地仍是旧橙色主题，清空 localStorage 中 `aibo-admin` 相关项后硬刷新。
