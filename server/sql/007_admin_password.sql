-- 后台账号密码登录：admin_user 增加密码哈希
-- 推荐：node server/scripts/seed-admin.mjs（会自动加列并注册账号）
-- 或手动执行本文件（若列已存在会报错，可忽略）

ALTER TABLE admin_user
  ADD COLUMN password_hash VARCHAR(255) NULL COMMENT '密码哈希 salt:hash' AFTER phone_hash;
