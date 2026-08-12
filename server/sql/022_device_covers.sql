-- 设备封面图（本地 mock 素材，经 /assets 对外提供）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/022_device_covers.sql

UPDATE device SET cover_url = '/assets/mock/devices/kyocera-taskalfa-2554.jpg', cover_key = NULL, updated_at = NOW()
WHERE id = 'dev_kyocera_2554';

UPDATE device SET cover_url = '/assets/mock/devices/ricoh-imc3004.jpg', cover_key = NULL, updated_at = NOW()
WHERE id = 'dev_ricoh_c3004';

UPDATE device SET cover_url = '/assets/mock/devices/canon-ir-2425.jpg', cover_key = NULL, updated_at = NOW()
WHERE id = 'dev_903777fcf1bc4f2e';

UPDATE device SET cover_url = '/assets/mock/devices/canon-ir-2625.jpg', cover_key = NULL, updated_at = NOW()
WHERE id = 'dev_canon_2625i';

UPDATE device SET cover_url = '/assets/mock/devices/hp-m404dn.jpg', cover_key = NULL, updated_at = NOW()
WHERE id = 'dev_hp_m404dn';

UPDATE device SET cover_url = '/assets/mock/devices/epson-l15158.jpg', cover_key = NULL, updated_at = NOW()
WHERE id = 'dev_epson_l15158';

-- 兜底：仍无封面的设备轮询分配素材
-- 兼容 MySQL 5.7（无窗口函数）：用用户变量代替 ROW_NUMBER()
SET @cover_i := 0;
UPDATE device d
JOIN (
  SELECT id,
    ELT(
      1 + ((@cover_i := @cover_i + 1) - 1) % 6,
      '/assets/mock/devices/kyocera-taskalfa-2554.jpg',
      '/assets/mock/devices/ricoh-imc3004.jpg',
      '/assets/mock/devices/canon-ir-2425.jpg',
      '/assets/mock/devices/canon-ir-2625.jpg',
      '/assets/mock/devices/hp-m404dn.jpg',
      '/assets/mock/devices/epson-l15158.jpg'
    ) AS cover_url
  FROM device
  WHERE cover_url IS NULL OR cover_url = ''
  ORDER BY id
) x ON x.id = d.id
SET d.cover_url = x.cover_url, d.updated_at = NOW();

SELECT id, name, cover_url FROM device;
