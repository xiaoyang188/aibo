-- 设备结构化参数（小程序详情参数表）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/025_device_specs.sql

ALTER TABLE device
  ADD COLUMN specs_json JSON NULL COMMENT '参数 [{label,value}]' AFTER detail_html;
