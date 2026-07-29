-- 履约链路：订单装机凭证
-- 幂等执行：列已存在则跳过（手工执行时已存在列会报错可忽略）

ALTER TABLE lease_order
  ADD COLUMN install_proof_url VARCHAR(512) NULL COMMENT '装机凭证 URL' AFTER contract_key,
  ADD COLUMN install_proof_key VARCHAR(255) NULL AFTER install_proof_url,
  ADD COLUMN install_qty INT NULL COMMENT '装机数量' AFTER install_proof_key,
  ADD COLUMN installed_at DATE NULL COMMENT '装机日期' AFTER install_qty;
