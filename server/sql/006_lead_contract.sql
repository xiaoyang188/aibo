-- 履约链路：线索签合同 → 自动生成订单
-- 由 scripts 幂等执行；也可手工逐条 ALTER（已存在列会报错可忽略）

ALTER TABLE lead_intent
  ADD COLUMN order_id VARCHAR(32) NULL COMMENT '转化后的订单 id' AFTER follow_note,
  ADD COLUMN contract_no VARCHAR(64) NULL AFTER order_id,
  ADD COLUMN contract_url VARCHAR(512) NULL AFTER contract_no,
  ADD COLUMN contract_key VARCHAR(255) NULL AFTER contract_url,
  ADD COLUMN monthly_rent DECIMAL(10,2) NULL COMMENT '确认月租合计' AFTER contract_key,
  ADD COLUMN lease_months INT NULL COMMENT '租期月数' AFTER monthly_rent,
  ADD COLUMN signed_at DATE NULL AFTER lease_months;

ALTER TABLE lease_order
  ADD COLUMN contract_no VARCHAR(64) NULL AFTER lead_id,
  ADD COLUMN monthly_rent DECIMAL(10,2) NULL AFTER contract_no,
  ADD COLUMN lease_months INT NULL AFTER monthly_rent,
  ADD COLUMN contract_url VARCHAR(512) NULL AFTER lease_months,
  ADD COLUMN contract_key VARCHAR(255) NULL AFTER contract_url;
