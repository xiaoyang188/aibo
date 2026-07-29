-- 关于页四宫格数据（写入 site_config.aboutStats）
-- Windows 下若 mysql 客户端编码报错，可改跑：node scripts/seed-about-stats.cjs
UPDATE app_setting
SET setting_json = JSON_SET(
  COALESCE(setting_json, CAST('{}' AS JSON)),
  '$.aboutStats',
  CAST('[
    {"value":"3,000+","label":"服务企业"},
    {"value":"50,000+","label":"在租设备"},
    {"value":"99.2%","label":"客户满意度"},
    {"value":"4h","label":"上门响应"}
  ]' AS JSON)
)
WHERE setting_key = 'site_config'
  AND (
    JSON_EXTRACT(setting_json, '$.aboutStats') IS NULL
    OR JSON_LENGTH(JSON_EXTRACT(setting_json, '$.aboutStats')) = 0
  );
