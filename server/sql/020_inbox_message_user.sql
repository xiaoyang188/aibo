-- 站内信：用户已读/删除态 + 消息分类
-- mysql -h 127.0.0.1 -u aibo -p12345678 --default-character-set=utf8mb4 aibo < server/sql/020_inbox_message_user.sql

ALTER TABLE inbox_message
  ADD COLUMN category VARCHAR(32) NOT NULL DEFAULT 'platform'
    COMMENT 'platform|system|order' AFTER audience;

CREATE TABLE IF NOT EXISTS inbox_message_user (
  user_id     VARCHAR(32)  NOT NULL,
  message_id  VARCHAR(32)  NOT NULL,
  read_at     DATETIME     NULL,
  deleted_at  DATETIME     NULL,
  PRIMARY KEY (user_id, message_id),
  KEY idx_imu_user_del (user_id, deleted_at),
  KEY idx_imu_msg (message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
