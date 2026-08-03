-- 后台运营消息提醒（新留资等）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/024_admin_notice.sql

CREATE TABLE IF NOT EXISTS admin_notice (
  id          VARCHAR(32)  NOT NULL PRIMARY KEY,
  type        VARCHAR(32)  NOT NULL DEFAULT 'lead' COMMENT 'lead|order|system',
  title       VARCHAR(128) NOT NULL,
  message     VARCHAR(512) NOT NULL,
  ref_type    VARCHAR(32)  NULL COMMENT 'lead|order',
  ref_id      VARCHAR(32)  NULL,
  is_read     TINYINT      NOT NULL DEFAULT 0 COMMENT '0未读 1已读',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_notice_read_created (is_read, created_at),
  KEY idx_notice_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
