# 运维与基础资料（ops）

部署备忘、三方账号台账、Nginx/PM2 模板等。

| 路径 | 说明 |
|------|------|
| `windows/DEPLOY.md` | **客户 Windows 机：打包更新 + 线上配置（主文档）** |
| `windows/` | Apache conf 模板、gateway 脚本、旁路部署说明 |
| `accounts/` | 三方账号台账与核对清单 |
| `accounts/local/` | **本地私密台账**（已 `.gitignore`） |
| `nginx/` | `api` / `admin` / `www` 站点配置模板（宝塔/Linux 用） |
| `pm2/` | API 进程 `ecosystem.config.cjs` |
| `sql-checklist.md` | 上线前 SQL 按序核对 |
| `web-content-checklist.md` | 官网 CMS / 广告位配齐清单 |
| `internal-test-guide.md` | **内部验收测试说明**（给非开发同学） |

架构规范：[`docs/platform-foundation/`](../docs/platform-foundation/README.md)
