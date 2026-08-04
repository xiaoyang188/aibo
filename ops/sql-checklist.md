# SQL 上线核对

完整清单与执行说明见：**[server/sql/README.md](../server/sql/README.md)**

## 最短路径

1. 按 `001` → `026` 执行（注意同号多文件都要跑，废弃的 `024_device_specs.sql` 除外）。
2. 重点确认：站内信 `020_inbox_message_user`、通知 `024_admin_notice`、设备参数 `025_device_specs`、清单 `026_mp_cart`。
3. 验库：

```bash
node scripts/check-sql-tables.mjs
```
