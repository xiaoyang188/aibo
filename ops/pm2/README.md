# PM2

| 文件 | 说明 |
|------|------|
| `ecosystem.config.cjs` | API 进程模板，奠基期单实例 |

```bash
pm2 start ops/pm2/ecosystem.config.cjs --env production
pm2 reload aibo-api
pm2 logs aibo-api
```
