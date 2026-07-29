-- 业务期：设备分类 + 设备
-- 导入时务必指定 utf8mb4，避免中文种子乱码：
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/002_device_tables.sql

CREATE TABLE IF NOT EXISTS device_category (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(64)  NOT NULL,
  sort          INT          NOT NULL DEFAULT 0,
  status        TINYINT      NOT NULL DEFAULT 1 COMMENT '1启用 0停用',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_device_category_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS device (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  name          VARCHAR(128) NOT NULL COMMENT '型号名称',
  category_id   VARCHAR(32)  NOT NULL,
  monthly_rent  DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT '月租（元）',
  status        TINYINT      NOT NULL DEFAULT 1 COMMENT '1上架 0下架',
  regions_json  JSON         NOT NULL COMMENT '可租区域字符串数组',
  cover_key     VARCHAR(255) NULL COMMENT 'OSS object key',
  cover_url     VARCHAR(512) NULL COMMENT '展示用签名/公开 URL（可过期需重签）',
  detail_html   MEDIUMTEXT   NULL COMMENT '详情富文本',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_device_category (category_id),
  KEY idx_device_status (status),
  KEY idx_device_name (name),
  CONSTRAINT fk_device_category FOREIGN KEY (category_id) REFERENCES device_category (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 默认分类（可重复执行：已存在则跳过）
INSERT IGNORE INTO device_category (id, name, sort, status) VALUES
  ('dcat_laser_mono', '激光黑白', 1, 1),
  ('dcat_laser_color', '激光彩色', 2, 1),
  ('dcat_inkjet_mfp', '喷墨多功能', 3, 1),
  ('dcat_mfp_a3', '复合机', 4, 1),
  ('dcat_high_speed', '高速文印', 5, 1);
