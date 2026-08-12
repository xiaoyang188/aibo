-- 站内信：按用户定向推送（订单签约/装机等系统通知）
-- mysql -h 127.0.0.1 -u aibo -p12345678 --default-character-set=utf8mb4 aibo < server/sql/031_inbox_message_order_target.sql

ALTER TABLE inbox_message
  ADD COLUMN target_user_id VARCHAR(32) NULL COMMENT 'audience=user 时指定接收人' AFTER category,
  ADD COLUMN ref_type VARCHAR(32) NULL COMMENT 'order 等关联类型' AFTER target_user_id,
  ADD COLUMN ref_id VARCHAR(32) NULL COMMENT '关联业务 id' AFTER ref_type,
  ADD KEY idx_msg_target_user (target_user_id, category, sent_at);
