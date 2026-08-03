-- 小程序待租清单（按登录用户持久化）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/026_mp_cart.sql

CREATE TABLE IF NOT EXISTS mp_cart_item (
  id            VARCHAR(32)  NOT NULL PRIMARY KEY,
  user_id       VARCHAR(32)  NOT NULL COMMENT 'mp_user.id',
  device_id     VARCHAR(32)  NOT NULL,
  qty           INT          NOT NULL DEFAULT 1,
  checked       TINYINT      NOT NULL DEFAULT 1 COMMENT '1勾选 0未勾选',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_mp_cart_user_device (user_id, device_id),
  KEY idx_mp_cart_user (user_id),
  CONSTRAINT fk_mp_cart_user FOREIGN KEY (user_id) REFERENCES mp_user (id),
  CONSTRAINT fk_mp_cart_device FOREIGN KEY (device_id) REFERENCES device (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
