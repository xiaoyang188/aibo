-- 小程序用户资料扩展（头像 / 性别 / 生日）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/028_mp_user_profile.sql

ALTER TABLE mp_user
  ADD COLUMN avatar_url VARCHAR(512) NULL COMMENT '头像 OSS key 或 URL' AFTER nickname,
  ADD COLUMN gender TINYINT NOT NULL DEFAULT 0 COMMENT '0保密 1男 2女' AFTER avatar_url,
  ADD COLUMN birthday DATE NULL COMMENT '生日' AFTER gender;
