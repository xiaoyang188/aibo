-- 小程序启动页广告位（mp_splash）
-- 正式服曾手工创建 mp_qi（名称「启动页qi」生成的编码），广告迁到内置位；槽位列表由 DEFAULT_AD_SLOTS / RETIRED_AD_SLOTS 处理

UPDATE ad_item
SET slot = 'mp_splash', updated_at = NOW()
WHERE slot = 'mp_qi';
