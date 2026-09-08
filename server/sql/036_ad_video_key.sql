-- 广告视频改为可上传：用 video_key 重新签名，避免入库的临时 URL 过期

ALTER TABLE ad_item
  ADD COLUMN video_key VARCHAR(255) NULL AFTER video_url;
