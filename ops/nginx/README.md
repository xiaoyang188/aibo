# Nginx 配置模板

复制到宝塔对应站点，将 `{主域名}`、`{端口}` 替换为实际值。

| 文件 | 用途 |
|------|------|
| `api.conf` | `api.{域名}` → Midway |
| `admin.conf` | `admin.{域名}` → Vben 静态 |
| `www.conf` | `www.{域名}` → 官网静态 |

详见 [`docs/platform-foundation/03-deployment-env.md`](../../docs/platform-foundation/03-deployment-env.md)
