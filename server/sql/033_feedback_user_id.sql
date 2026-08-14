-- 意见反馈关联小程序用户，便于查看历史与处理结果
-- ALTER 已存在时会失败，属预期

ALTER TABLE user_feedback
  ADD COLUMN user_id VARCHAR(32) NULL COMMENT '小程序用户 id，未登录提交为空'
  AFTER source;

ALTER TABLE user_feedback
  ADD KEY idx_fb_user (user_id);
