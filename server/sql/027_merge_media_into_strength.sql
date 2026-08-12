-- 媒体背书并入企业视频介绍（strength_banner）
-- 展示名「企业视频介绍」、剔除 media_banner 由服务端 DEFAULT_AD_SLOTS / RETIRED_AD_SLOTS 处理

UPDATE ad_item
SET slot = 'strength_banner', updated_at = NOW()
WHERE slot = 'media_banner';
