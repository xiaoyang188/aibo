# 矮萝卜租赁业务后台 — 效果图

## 入口

请先打开 **`login.html`** 登录，再进入数据看板。

侧栏「退出登录」或头像可回到登录页。

## 页面清单

### 账号

| 文件 | 说明 |
|------|------|
| `login.html` | **登录页** |

### 业务管理（按履约流程排序）

| 文件 | 说明 |
|------|------|
| `index.html` | 数据看板 |
| `leads.html` / `lead-follow.html` / `lead-detail.html` | ① 留资线索 / 跟进·上传合同 / 官网合作咨询详情（只读） |
| `sales.html` / `sales-edit.html` | ② 商务列表（线索关联、订单指派） |
| `orders.html` / `order-detail.html` | ③ 订单管理 / 装机凭证 |
| `customers.html` / `customer-detail.html` | 客户列表（签约客户 + 小程序用户，按「客户类型」区分） |

### 商品配置

| 文件 | 说明 |
|------|------|
| `device-categories.html` / `device-edit.html` | 设备分类 / 设备管理 |
| `regions.html` / `region-edit.html` | 区域配置 |

### 内容运营（按前台展示优先级）

| 文件 | 说明 |
|------|------|
| `home-config.html` | 首页推荐（设备、服务优势） |
| `solution-categories.html` / `solution-category-edit.html` | **行业分类**（智慧教育、企业办公等） |
| `solutions.html` / `solution-edit.html` / `solution-detail.html` | **方案列表 / 编辑 / 详情** |
| `ads.html` / `ad-edit.html` | 广告位 |
| `articles.html` / `article-edit.html` | 帮助中心 / 关于我们文章 |
| `pages.html` / `page-edit.html` | 单页管理 |
| `messages.html` / `message-edit.html` | 站内信 |

### 系统设置

| 文件 | 说明 |
|------|------|
| `site-config.html` | 客服与站点 |
| `feedback.html` | 意见反馈 |
| `api-docs.html` | 接口文档 |

### 脚本

| 文件 | 说明 |
|------|------|
| `nav.js` | 统一侧栏 |
| `layout.js` | 布局交互 |
| `ops.js` | Toast / 确认操作 |
| `styles.css` | 样式 |

## 三端对照（后台需维护的前台能力）

| 前台能力 | 后台模块 |
|----------|----------|
| 小程序登录 / 我的 | 客户列表（客户类型 = 小程序） |
| 清单提交 / 官网咨询表单 | 留资线索 |
| 我的订单 / 合同履约 | 订单管理 |
| 设备列表 / 官网产品展示 | 设备管理 + 区域配置 |
| 首页推荐设备 / 行业方案 | 首页推荐 + 文章管理 |
| 广告位 / 轮播 / 视频 | 广告管理 |
| 站内信 | 站内信管理 |
| 客服热线 / 关于我们 | 客服与站点 + 单页管理 |
| 意见反馈 | 意见反馈 |
