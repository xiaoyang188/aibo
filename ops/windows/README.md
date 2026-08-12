# Windows 旁路部署（不碰 phpEnv / 快普）

**日常打包更新与线上配置请看：[DEPLOY.md](./DEPLOY.md)**（域名、HTTPS、PM2、web/admin/server/SQL 更新步骤）。

| 进程                 | 端口     | 静态目录        | API 反代                            |
| -------------------- | -------- | --------------- | ----------------------------------- |
| `aibo-api` (PM2)     | 7001     | —               | Midway                              |
| `aibo-gateway-admin` | **8092** | `D:\aibo\admin` | `/v1/*` → 7001                      |
| `aibo-gateway-web`   | 8091     | `D:\aibo\web`   | `/api/*` → 7001（去掉 `/api` 前缀） |

## 启动

```powershell
cd D:\aibo
pm2 start server\bootstrap.js --name aibo-api --cwd D:\aibo\server
pm2 start ops\windows\gateway-admin.mjs --name aibo-gateway-admin
pm2 start ops\windows\gateway-web.mjs --name aibo-gateway-web
pm2 save
```

## 正式访问

- 官网：https://aibo.gzxzzn.com
- 后台：https://admin.gzxzzn.com
- API：https://api.gzxzzn.com/v1/common/health

Apache conf 模板：本目录 `apache-aibo-*.conf` / `*-ssl.conf` → 服务器 `D:\phpEnv\server\apache\conf\vhosts\`。
