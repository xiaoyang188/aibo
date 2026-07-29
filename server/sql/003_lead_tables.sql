-- 业务期：留资线索
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/003_lead_tables.sql

CREATE TABLE IF NOT EXISTS lead_intent (
  id              VARCHAR(32)  NOT NULL PRIMARY KEY,
  code            VARCHAR(32)  NOT NULL COMMENT '意向编号 LZ...',
  source          VARCHAR(32)  NOT NULL COMMENT 'mp_list|mp_device|mp_rent|web_coop',
  contact_name    VARCHAR(64)  NOT NULL,
  phone           VARCHAR(32)  NOT NULL,
  city            VARCHAR(64)  NULL,
  monthly_volume  VARCHAR(64)  NULL COMMENT '月打印量描述',
  industry_need   TEXT         NULL COMMENT '行业及需求',
  devices_json    JSON         NULL COMMENT '意向设备清单',
  sales_name      VARCHAR(64)  NULL COMMENT '关联商务（业务期可改为 sales_id）',
  follow_status   VARCHAR(16)  NOT NULL DEFAULT 'pending' COMMENT 'pending|following|contracted|invalid',
  follow_note     TEXT         NULL,
  read_only       TINYINT      NOT NULL DEFAULT 0 COMMENT '1=仅查看（如官网合作）',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_lead_code (code),
  KEY idx_lead_source (source),
  KEY idx_lead_status (follow_status),
  KEY idx_lead_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO lead_intent
  (id, code, source, contact_name, phone, city, monthly_volume, industry_need, devices_json, sales_name, follow_status, follow_note, read_only)
VALUES
  ('lead_demo_001', 'LZ202607200015', 'mp_list', '王经理', '13800138001', '深圳', '10-20包纸',
   '科技公司办公打印，清单含 M404dn ×2、Canon 2625i ×1',
   CAST('[{"name":"HP LaserJet Pro M404dn","qty":2,"monthlyRent":299},{"name":"Canon imageRUNNER 2625i","qty":1,"monthlyRent":580}]' AS JSON),
   NULL, 'pending', NULL, 0),
  ('lead_demo_002', 'LZ202607200012', 'web_coop', '黄敏', '13900133344', '广州', '20-30包纸',
   '希望成为区域合作伙伴', NULL, '王商务', 'following', '已电话沟通合作意向', 1),
  ('lead_demo_003', 'LZ202607190008', 'mp_list', '张伟', '13700132211', '东莞', '5-10包纸',
   '工厂文印需求',
   CAST('[{"name":"复合机 A3","qty":2,"monthlyRent":680}]' AS JSON),
   '张商务', 'contracted', '合同已签，待生成订单', 0),
  ('lead_demo_004', 'LZ202607190005', 'mp_device', '陈丽', '13600136677', '佛山', '10-20包纸',
   '单台激光机咨询',
   CAST('[{"name":"桌面激光打印机","qty":1,"monthlyRent":128}]' AS JSON),
   '陈商务', 'following', NULL, 0),
  ('lead_demo_005', 'LZ202607180004', 'web_coop', '赵鹏', '18600138877', '深圳', '5-10包纸',
   '无效咨询（广告投放）', NULL, NULL, 'invalid', '非意向客户', 1),
  ('lead_demo_006', 'LZ202607170007', 'mp_rent', '吴静', '13300138899', '广州', '10-20包纸',
   '租机表单提交',
   CAST('[{"name":"喷墨多功能","qty":3,"monthlyRent":199}]' AS JSON),
   '周商务', 'following', NULL, 0);
