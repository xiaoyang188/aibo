-- 方案封面图
ALTER TABLE solution
  ADD COLUMN cover_url VARCHAR(512) NULL AFTER content,
  ADD COLUMN cover_key VARCHAR(256) NULL AFTER cover_url;
