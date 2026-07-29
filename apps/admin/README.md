# @aibo/admin

矮萝卜运营后台 · **Vue Vben Admin 5（web-antd）**

菜单与页面信息架构对齐 `prototypes/admin/`（工作台 / 租赁业务 / 商品配置 / 内容运营 / 系统设置）。  
列表页为**原型演示骨架**，业务 CRUD 奠基期不接。

## 环境

- Node **≥ 22.18.0**
- pnpm ≥ 9.12

## 开发

```bash
pnpm dev:api
pnpm --dir apps/admin install   # 首次
pnpm dev:admin                  # http://localhost:5173
```

登录：`/auth/code-login`（短信；test 返回 debugCode）

主题：使用 Vben 自带主题（右上角切换明暗 / 主题色），**不覆盖原型主色**。  
若本地仍是旧橙色主题，清空 localStorage 中 `aibo-admin` 相关项后硬刷新。

