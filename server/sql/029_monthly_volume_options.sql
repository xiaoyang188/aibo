-- 月打印量选项默认种子（可重复执行，ON DUPLICATE KEY 更新）
INSERT INTO app_setting (setting_key, setting_json) VALUES
  ('monthly_volume_options', JSON_OBJECT(
    'options', JSON_ARRAY(
      JSON_OBJECT('label', '5-10包纸', 'enabled', true, 'sort', 1),
      JSON_OBJECT('label', '10-20包纸', 'enabled', true, 'sort', 2),
      JSON_OBJECT('label', '20-30包纸', 'enabled', true, 'sort', 3),
      JSON_OBJECT('label', '30包纸以上', 'enabled', true, 'sort', 4)
    )
  ))
ON DUPLICATE KEY UPDATE setting_json = VALUES(setting_json);
