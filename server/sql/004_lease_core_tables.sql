-- 业务期：商务 / 区域 / 客户 / 订单（最小可用）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/004_lease_core_tables.sql

CREATE TABLE IF NOT EXISTS sales_person (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(64)  NOT NULL,
  phone         VARCHAR(32)  NOT NULL,
  regions_json  JSON         NOT NULL COMMENT '负责区域',
  status        TINYINT      NOT NULL DEFAULT 1 COMMENT '1在职 0停用',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_sales_phone (phone),
  KEY idx_sales_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS service_region (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(64)  NOT NULL,
  cities_json   JSON         NOT NULL COMMENT '覆盖城市',
  status        TINYINT      NOT NULL DEFAULT 1 COMMENT '1启用 0停用',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_region_name (name),
  KEY idx_region_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS customer (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(128) NOT NULL,
  type          VARCHAR(16)  NOT NULL COMMENT 'contract|mp_user',
  contact_name  VARCHAR(64)  NULL,
  phone         VARCHAR(32)  NULL,
  city          VARCHAR(64)  NULL,
  last_active_at DATETIME    NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_customer_type (type),
  KEY idx_customer_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lease_order (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  code          VARCHAR(32)  NOT NULL COMMENT '订单号',
  customer_id   VARCHAR(32)  NULL,
  customer_name VARCHAR(128) NOT NULL,
  device_summary VARCHAR(255) NOT NULL COMMENT '设备摘要',
  sales_name    VARCHAR(64)  NULL,
  signed_at     DATE         NULL,
  status        VARCHAR(16)  NOT NULL DEFAULT 'pending_install' COMMENT 'pending_install|fulfilling|done|cancelled',
  lead_id       VARCHAR(32)  NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_order_code (code),
  KEY idx_order_status (status),
  KEY idx_order_customer (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO sales_person (id, name, phone, regions_json, status) VALUES
  ('sales_chen', '陈商务', '13700132201', CAST('["深圳","东莞"]' AS JSON), 1),
  ('sales_zhou', '周商务', '13600138802', CAST('["广州"]' AS JSON), 1);

INSERT IGNORE INTO service_region (id, name, cities_json, status) VALUES
  ('region_gba', '粤港澳大湾区', CAST('["深圳","广州","东莞","佛山","惠州","珠海"]' AS JSON), 1),
  ('region_ysd', '长三角', CAST('["上海","杭州","苏州","南京"]' AS JSON), 1);

INSERT IGNORE INTO customer (id, name, type, contact_name, phone, city, last_active_at) VALUES
  ('cust_shenke', '深科智造', 'contract', '王总', '13800138000', '深圳', '2026-07-18 10:00:00'),
  ('cust_mp_6778', '微信用户*6778', 'mp_user', NULL, NULL, NULL, '2026-07-20 09:00:00');

INSERT IGNORE INTO lease_order (id, code, customer_id, customer_name, device_summary, sales_name, signed_at, status, lead_id) VALUES
  ('ord_demo_001', 'AO-20260718-008', 'cust_shenke', '深科智造', '复合机 ×2', '陈商务', '2026-07-18', 'pending_install', 'lead_demo_003'),
  ('ord_demo_002', 'AO-20260710-003', 'cust_shenke', '南湾教育', '打印机 ×5', '周商务', '2026-07-10', 'fulfilling', NULL);
