-- 奠基期鉴权相关表（在 aibo 库执行）
-- mysql -h 127.0.0.1 -u aibo -p aibo < server/sql/001_auth_tables.sql

CREATE TABLE IF NOT EXISTS admin_user (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  phone_cipher  VARCHAR(255) NOT NULL COMMENT 'AES-GCM 密文',
  phone_hash    CHAR(64)     NOT NULL COMMENT 'SHA256 索引',
  role          VARCHAR(32)  NOT NULL DEFAULT 'operator',
  status        TINYINT      NOT NULL DEFAULT 1 COMMENT '1正常 0禁用',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_admin_phone_hash (phone_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS mp_user (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  openid        VARCHAR(64)  NOT NULL,
  phone_cipher  VARCHAR(255) NULL COMMENT 'AES-GCM 密文，未绑定时为空',
  phone_hash    CHAR(64)     NULL COMMENT 'SHA256 索引',
  nickname      VARCHAR(64)  NULL,
  status        TINYINT      NOT NULL DEFAULT 1,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_mp_openid (openid),
  UNIQUE KEY uk_mp_phone_hash (phone_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_log (
  id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  request_id    VARCHAR(64)  NULL,
  actor_id      VARCHAR(64)  NULL,
  actor_type    VARCHAR(16)  NOT NULL DEFAULT 'system',
  action        VARCHAR(64)  NOT NULL,
  resource      VARCHAR(128) NULL,
  resource_id   VARCHAR(64)  NULL,
  detail        JSON         NULL,
  ip            VARCHAR(45)  NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_actor (actor_id, created_at),
  KEY idx_audit_action (action, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
