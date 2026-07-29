-- 业务期：内容运营 + 系统设置
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/005_content_system_tables.sql

CREATE TABLE IF NOT EXISTS app_setting (
  setting_key   VARCHAR(64)  NOT NULL PRIMARY KEY,
  setting_json  JSON         NOT NULL,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS solution_category (
  id         VARCHAR(32)  NOT NULL PRIMARY KEY,
  name       VARCHAR(64)  NOT NULL,
  sort       INT          NOT NULL DEFAULT 0,
  status     TINYINT      NOT NULL DEFAULT 1,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_sol_cat_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS solution (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  title       VARCHAR(128) NOT NULL,
  category_id VARCHAR(32)  NOT NULL,
  summary     VARCHAR(512) NULL,
  content     MEDIUMTEXT   NULL,
  cover_url   VARCHAR(512) NULL,
  cover_key   VARCHAR(256) NULL,
  status      TINYINT      NOT NULL DEFAULT 1 COMMENT '1已发布 0草稿',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_sol_cat (category_id),
  KEY idx_sol_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ad_item (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  title       VARCHAR(128) NOT NULL,
  slot        VARCHAR(64)  NOT NULL COMMENT 'home_banner|promo_banner',
  image_url   VARCHAR(512) NULL,
  image_key   VARCHAR(255) NULL,
  link_url    VARCHAR(512) NULL,
  video_url   VARCHAR(1024) NULL,
  start_at    DATE         NULL,
  end_at      DATE         NULL,
  status      TINYINT      NOT NULL DEFAULT 1 COMMENT '1投放中 0停用',
  sort        INT          NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_ad_slot (slot),
  KEY idx_ad_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  title       VARCHAR(128) NOT NULL,
  category    VARCHAR(64)  NOT NULL DEFAULT 'help' COMMENT 'help|about',
  content     MEDIUMTEXT   NULL,
  status      TINYINT      NOT NULL DEFAULT 1,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_article_cat (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cms_page (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  title       VARCHAR(128) NOT NULL,
  path        VARCHAR(128) NOT NULL,
  content     MEDIUMTEXT   NULL,
  status      TINYINT      NOT NULL DEFAULT 1,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_cms_path (path)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS inbox_message (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  title       VARCHAR(128) NOT NULL,
  audience    VARCHAR(64)  NOT NULL DEFAULT 'all' COMMENT 'all|order_users',
  content     TEXT         NULL,
  status      VARCHAR(16)  NOT NULL DEFAULT 'draft' COMMENT 'draft|sent',
  sent_at     DATETIME     NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_msg_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_feedback (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  source      VARCHAR(32)  NOT NULL COMMENT 'mp|web',
  content     TEXT         NOT NULL,
  contact     VARCHAR(64)  NULL,
  status      VARCHAR(16)  NOT NULL DEFAULT 'pending' COMMENT 'pending|done',
  reply_note  TEXT         NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_fb_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO app_setting (setting_key, setting_json) VALUES
('site_config', CAST('{
  "bizHotline":"400-888-6688",
  "supportHotline":"400-888-6689",
  "serviceHours":"工作日 9:00 – 18:00",
  "welcomeText":"您好，欢迎来到矮萝卜 · 企业 IT 设备租赁",
  "qrcodeUrl":"",
  "qrcodeKey":"",
  "qrcodeHint":"扫码添加企业客服",
  "aboutStats":[
    {"value":"3,000+","label":"服务企业"},
    {"value":"50,000+","label":"在租设备"},
    {"value":"99.2%","label":"客户满意度"},
    {"value":"4h","label":"上门响应"}
  ],
  "footerColumns":[
    {
      "title":"关于我们",
      "showServiceHours":false,
      "links":[
        {"label":"公司介绍","type":"url","value":"/about.html"},
        {"label":"用户协议","type":"url","value":"/page.html?path=/agreement"},
        {"label":"隐私政策","type":"url","value":"/page.html?path=/privacy"}
      ]
    },
    {
      "title":"行业方案",
      "showServiceHours":false,
      "links":[
        {"label":"全部方案","type":"url","value":"/solutions.html"},
        {"label":"智慧教育","type":"url","value":"/solutions.html?categoryId=scat_edu"},
        {"label":"企业办公","type":"url","value":"/solutions.html?categoryId=scat_office"}
      ]
    },
    {
      "title":"服务中心",
      "showServiceHours":true,
      "links":[
        {"label":"在线咨询","type":"url","value":"/consult.html"},
        {"label":"帮助中心","type":"url","value":"/help.html"},
        {"label":"常见问题","type":"url","value":"/help.html"}
      ]
    }
  ]
}' AS JSON)),
('home_config', CAST('{
  "deviceIds":["","","",""],
  "advantages":[
    {"title":"免押租赁","desc":"企业认证后可申请免押金"},
    {"title":"一台起租","desc":"灵活配置，按需增减"},
    {"title":"租期灵活","desc":"按月续租，随时退租换机"},
    {"title":"无忧保修","desc":"4 小时上门，专业技术支持"}
  ]
}' AS JSON))
ON DUPLICATE KEY UPDATE setting_key = setting_key;

INSERT IGNORE INTO solution_category (id, name, sort, status) VALUES
  ('scat_edu', '智慧教育', 1, 1),
  ('scat_office', '企业办公', 2, 1);

INSERT IGNORE INTO solution (id, title, category_id, summary, content, status) VALUES
  ('sol_demo_1', '校园打印一体方案', 'scat_edu', '覆盖校园文印场景', '适合智慧校园部署。', 1),
  ('sol_demo_2', '中小企业租赁组合', 'scat_office', '灵活起租组合', '适合成长型企业。', 1);

INSERT IGNORE INTO ad_item (id, title, slot, image_url, link_url, start_at, end_at, status, sort) VALUES
  ('ad_demo_1', '暑期租赁季', 'home_banner', NULL, '/devices', '2026-07-01', '2026-08-31', 1, 1),
  ('ad_demo_2', '新客首月优惠', 'promo_banner', NULL, '/promo', NULL, NULL, 1, 2);

INSERT IGNORE INTO article (id, title, category, content, status) VALUES
  ('art_demo_1', '如何提交租机意向', 'help', '通过小程序或官网提交留资即可。', 1),
  ('art_demo_2', '关于矮萝卜', 'about', '矮萝卜专注企业 IT 设备租赁。', 1);

INSERT IGNORE INTO cms_page (id, title, path, content, status) VALUES
  ('page_demo_1', '用户协议', '/agreement', '<h2>一、总则</h2><p>1.1 欢迎您使用矮萝卜（以下简称"本平台"）提供的企业 IT 设备租赁服务。本《用户协议》（以下简称"本协议"）是您与深圳市矮萝卜科技有限公司（以下简称"我们"）之间关于使用本平台各项服务所订立的协议。</p><p>1.2 请您在使用本平台服务前仔细阅读并充分理解本协议各条款内容。当您在注册页面勾选"已阅读并同意《用户协议》"时，即表示您已充分阅读、理解并接受本协议的全部内容。</p><p>1.3 我们有权根据业务发展需要不时修订本协议，修订后的协议将在平台公布。如您在协议修订后继续使用本平台服务，则视为您已接受修订后的协议。</p><h2>二、账户注册与管理</h2><p>2.1 您在使用本平台部分功能前须注册账户。注册时应提供真实、准确、完整的企业或个人信息，并在信息变更后及时更新。</p><p>2.2 账户名称及密码由您自行设定并妥善保管，因账户密码泄露导致的一切损失由您自行承担。</p><p>2.3 如发现有人未经授权使用您的账户，您应立即通知我们。</p><h2>三、服务内容</h2><p>3.1 本平台提供的核心服务包括但不限于：IT 设备展示与筛选、在线租赁意向提交、订单管理、设备配送与安装预约、售后服务支持等。</p><h2>四、用户行为规范</h2><p>4.1 您在使用本平台服务时，应遵守中华人民共和国相关法律法规，不得利用平台从事任何违法违规活动。</p><h2>五、租赁规则</h2><p>5.1 您通过本平台提交租赁意向后，我们的客服团队将在 2 个工作小时内与您联系确认需求。</p><p>5.2 租赁合同由双方另行签署，租赁期间的设备使用、维护、退还等事项以租赁合同约定为准。</p><h2>六、知识产权</h2><p>7.1 本平台上的所有内容的知识产权归我们所有，受中华人民共和国法律保护。</p><h2>七、争议解决</h2><p>本协议适用中华人民共和国法律。双方因本协议发生争议的，应首先友好协商解决；协商不成的，任何一方可向我们所在地有管辖权的人民法院提起诉讼。</p><p style="color:#666;margin-top:2em;">更新日期：2026 年 7 月 1 日</p>', 1),
  ('page_demo_2', '隐私政策', '/privacy', '<h2>一、引言</h2><p>深圳市矮萝卜科技有限公司非常重视用户的隐私和个人信息保护。本《隐私政策》旨在向您说明我们如何收集、使用、存储、共享及保护您的个人信息。</p><h2>二、我们收集的信息</h2><h3>2.1 您主动提供的信息</h3><ul><li><strong>注册信息：</strong>手机号码、企业名称、联系人姓名、电子邮箱等。</li><li><strong>租赁意向信息：</strong>设备需求类型、租赁数量、租赁期限等。</li><li><strong>企业资质信息：</strong>营业执照、统一社会信用代码等。</li></ul><h3>2.2 自动收集的信息</h3><ul><li>设备型号、操作系统、浏览器类型、IP 地址、访问日志等。</li></ul><h2>三、信息的使用</h2><p>我们收集的信息用于提供服务、处理租赁意向、企业资质审核、发送通知、数据分析及保障平台安全。</p><h2>四、信息的共享</h2><p>我们不会将您的个人信息出售给第三方。仅在服务履行、法律要求或安全保障等必要情况下共享。</p><h2>五、信息安全</h2><p>我们采取 SSL/TLS 加密传输、访问权限控制、安全审计等措施保护您的信息。</p><h2>六、您的权利</h2><p>您享有访问、更正、删除个人信息及注销账户的权利。如需行使，请拨打 400-888-6688。</p><h2>七、联系我们</h2><p>客服热线：400-888-6688 · 服务时间：工作日 9:00–18:00</p><p style="color:#666;margin-top:2em;">更新日期：2026 年 7 月 1 日</p>', 1);

INSERT IGNORE INTO inbox_message (id, title, audience, content, status, sent_at) VALUES
  ('msg_demo_1', '装机预约提醒', 'order_users', '请留意装机时间。', 'sent', '2026-07-18 10:00:00'),
  ('msg_demo_2', '活动通知', 'all', '暑期活动进行中。', 'draft', NULL);

INSERT IGNORE INTO user_feedback (id, source, content, contact, status, reply_note) VALUES
  ('fb_demo_1', 'mp', '希望增加发票抬头管理', '138****8000', 'pending', NULL),
  ('fb_demo_2', 'web', '咨询覆盖城市', NULL, 'done', '已回复覆盖大湾区');
