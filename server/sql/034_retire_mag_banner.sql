-- 下线未使用的杂志横幅（mag_banner）
-- 槽位从后台列表剔除由服务端 DEFAULT_AD_SLOTS / RETIRED_AD_SLOTS 处理

DELETE FROM ad_item
WHERE slot = 'mag_banner';
