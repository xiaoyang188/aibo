-- 广告视频地址
ALTER TABLE ad_item
  ADD COLUMN video_url VARCHAR(1024) NULL AFTER link_url;
