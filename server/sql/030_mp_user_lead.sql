-- 小程序留资/订单：按登录账号关联，留资手机号仅作联系字段
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/030_mp_user_lead.sql

ALTER TABLE lead_intent
  ADD COLUMN mp_user_id VARCHAR(32) NULL COMMENT '提交时登录的小程序用户 id' AFTER read_only,
  ADD KEY idx_lead_mp_user (mp_user_id);
