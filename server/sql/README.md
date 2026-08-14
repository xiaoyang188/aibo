# 数据库 SQL 执行清单

> 本仓库**无自动迁移**。上线 / 新环境按编号顺序执行。重复执行可能因 `ALTER` 已存在而失败，属预期。

## 执行示例

```bash
# 在仓库根目录
mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/001_auth_tables.sql
# … 依次到 027
```

### Windows / HeidiSQL 乱码（???）一键修复

若在 HeidiSQL 或 Windows 命令行导入后出现中文变 `???`，**不要逐条手修**，在服务器 `server` 目录执行：

```bash
node scripts/fix-all-utf8.mjs
```

脚本以 `utf8mb4` 重灌全部中文种子（配置、广告、方案、文章、设备、线索等），可重复执行。完成后刷新官网 **Ctrl+F5**。


或一次性（注意失败会中断；已执行过的 ALTER 需跳过）：

```bash
for f in server/sql/*.sql; do
  echo "=== $f ==="
  mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < "$f" || true
done
```

上线前可用检查脚本验缺表/缺列（不执行 DDL）：

```bash
node scripts/check-sql-tables.mjs
# 需环境变量 MYSQL_HOST / MYSQL_USER / MYSQL_PASSWORD / MYSQL_DATABASE
```

## 文件一览（001 → 027）

| 文件 | 作用 | 幂等提示 |
|------|------|----------|
| `001_auth_tables.sql` | 鉴权 / 管理员 / 小程序用户等 | `CREATE TABLE IF NOT EXISTS` |
| `002_device_tables.sql` | 设备分类、设备 | 同上 |
| `003_lead_tables.sql` | 留资线索 | 同上 |
| `004_lease_core_tables.sql` | 订单 / 客户 / 商务 / 区域 | 同上 |
| `005_content_system_tables.sql` | 方案 / 广告 / 文章 / 配置 | 同上 |
| `006_lead_contract.sql` | 线索合同字段 | `ALTER` 可能已存在 |
| `007_admin_password.sql` | 管理员密码哈希 | `ALTER` |
| `008_order_install.sql` | 装机凭证字段 | `ALTER` |
| `009_web_about_page.sql` | 关于页内容种子 | 种子数据 |
| `010_fix_site_welcome.sql` | 站点欢迎文案 | 更新 |
| `011_web_home_mock_assets.sql` | 首页 mock 资源种子 | 种子 |
| `012_site_about_stats.sql` | 关于页四宫格 | `ALTER` / 配置 |
| `013_site_footer_columns.sql` | 页脚栏目 | 配置 |
| `014_solution_cover.sql` | 方案封面 | `ALTER` |
| `015_ad_video_url.sql` | 广告视频地址 | `ALTER` |
| `016_cms_page_content.sql` | CMS 单页 | 种子 |
| `017_cms_about_content.sql` | 关于内容 | 种子 |
| `017_help_faq_articles.sql` | 帮助 FAQ | 种子（同号两文件，均需执行） |
| `018_fix_about_video.sql` | 关于页视频字段调整 | `ALTER` |
| `019_remove_about_video.sql` | 移除关于视频 | `ALTER` |
| `020_inbox_message_user.sql` | **站内信**用户消息 | **关键** |
| `020_solution_content.sql` | 方案正文 | `ALTER`（同号两文件，均需执行） |
| `021_batch_solutions.sql` | 方案批量种子 | 种子 |
| `022_device_covers.sql` | 设备封面 | `ALTER` / 更新 |
| `023_batch_devices.sql` | 设备批量种子 | 种子 |
| `024_admin_notice.sql` | **后台通知** | **关键** |
| `024_device_specs.sql` | （已废弃）见 `025` | 勿再执行 ALTER |
| `025_device_specs.sql` | **设备参数 specs_json** | **关键**；`ALTER` 可能已存在 |
| `026_mp_cart.sql` | **小程序云端清单** | **关键** |
| `027_merge_media_into_strength.sql` | 媒体背书广告并入企业视频介绍 | `UPDATE` 幂等 |
| `028_mp_user_profile.sql` | **小程序用户资料**（头像 / 性别 / 生日） | `ALTER` 可能已存在 |
| `029_monthly_volume_options.sql` | **月打印量选项**默认种子 | `INSERT` 幂等 |
| `030_mp_user_lead.sql` | **小程序留资按账号关联**（`mp_user_id`） | `ALTER` 可能已存在 |
| `031_inbox_message_order_target.sql` | 站内信订单定向字段 | `ALTER` 可能已存在 |
| `032_device_gallery.sql` | **设备头图轮播**（`gallery_json` 图片+视频） | `ALTER` 可能已存在 |
| `033_feedback_user_id.sql` | **意见反馈关联小程序用户**（`user_id`） | `ALTER` 可能已存在 |

## 上线必查（漏了会直接 500）

1. `020_inbox_message_user.sql` — 小程序站内信  
2. `024_admin_notice.sql` — 后台顶栏通知  
3. `025_device_specs.sql` — 设备详情参数  
4. `026_mp_cart.sql` — 登录用户云端清单  

## 编号冲突说明

- `017_*`、`020_*`、`024_*` 各有两个不同职责文件，**都要执行**（除废弃的 `024_device_specs.sql`）。  
- 设备参数**只执行** `025_device_specs.sql`。`024_device_specs.sql` 仅为兼容旧文档的说明占位。
