-- 设备头图轮播：图片 + 视频（JSON 数组）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/032_device_gallery.sql

ALTER TABLE device
  ADD COLUMN gallery_json JSON NULL COMMENT '头图轮播 [{type, key, url, posterKey?, posterUrl?}]' AFTER cover_url;

UPDATE device
SET gallery_json = JSON_ARRAY(
  JSON_OBJECT(
    'type', 'image',
    'key', cover_key,
    'url', cover_url
  )
)
WHERE (gallery_json IS NULL OR JSON_LENGTH(gallery_json) = 0)
  AND cover_url IS NOT NULL AND cover_url != '';
