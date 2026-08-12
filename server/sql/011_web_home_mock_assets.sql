-- 官网首页效果图素材种子（静态资源路径 + 方案样例）
-- 配合 apps/web/public/assets/mock/ 使用

INSERT INTO ad_item (id, title, slot, image_url, image_key, link_url, start_at, end_at, status, sort) VALUES
  ('ad_demo_1', '免押金租赁·即租即用', 'home_banner', '/assets/mock/hero-banner-01.png', NULL, '/consult.html', NULL, NULL, 1, 1),
  ('ad_home_2', '企业 IT 租赁服务', 'home_banner', '/assets/mock/hero-banner-01.png', NULL, '/consult.html', NULL, NULL, 1, 2),
  ('ad_demo_2', '办公 · 耗材租赁', 'promo_banner', '/assets/mock/dual-office.jpg', NULL, '/consult.html', NULL, NULL, 1, 1),
  ('ad_promo_2', '标签云打印', 'promo_banner', '/assets/mock/dual-label.jpg', NULL, '/consult.html', NULL, NULL, 1, 2),
  ('ad_media_1', '仓配服务网络', 'strength_banner', '/assets/mock/warehouse.jpg', NULL, '/about.html', NULL, NULL, 1, 1),
  ('ad_strength_1', '企业视频介绍', 'strength_banner', '/assets/mock/building.jpg', NULL, '/about.html', NULL, NULL, 1, 2),
  ('ad_map_1', '全球服务与支持网点', 'map_banner', '/assets/mock/map-dark.jpg', NULL, '/about.html', NULL, NULL, 1, 1)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  slot = VALUES(slot),
  image_url = VALUES(image_url),
  link_url = VALUES(link_url),
  status = 1,
  sort = VALUES(sort),
  updated_at = NOW();

UPDATE app_setting
SET setting_json = CAST('{
  "deviceIds":["","","",""],
  "advantages":[
    {"title":"品牌租机","desc":"主流品牌设备可选\\n灵活配置，一台起租"},
    {"title":"0 元试用","desc":"新客可申请试用体验\\n满意后再签约续租"},
    {"title":"一站式服务","desc":"配送 · 安装 · 耗材\\n运维托管一体化"},
    {"title":"售后保障","desc":"4 小时上门响应\\n专业技术支持无忧"}
  ]
}' AS JSON)
WHERE setting_key = 'home_config';

INSERT INTO solution (id, title, category_id, summary, content, cover_url, status) VALUES
  ('sol_demo_1', '校园打印一体方案', 'scat_edu', '覆盖校园文印场景，自助打印与机房托管', '适合智慧校园部署。', '/assets/mock/product-printer-1.jpg', 1),
  ('sol_demo_2', '中小企业租赁组合', 'scat_office', '笔记本 + 打印机灵活起租组合', '适合成长型企业。', '/assets/mock/product-laptop.jpg', 1),
  ('sol_demo_3', '政务文印结算方案', 'scat_office', '按印量结算，含耗材配送与上门维护', '面向政务与大型办公场景。', '/assets/mock/product-printer-2.jpg', 1),
  ('sol_demo_4', '零售门店标签方案', 'scat_office', '标签机 + 云打印，门店即打即用', '覆盖零售、仓储物流标签打印。', '/assets/mock/product-scanner.jpg', 1),
  ('sol_demo_5', '智慧教室打印方案', 'scat_edu', '教室 / 图书馆自助文印一体部署', '适合智慧校园多点部署。', '/assets/mock/printer-desktop.jpg', 1),
  ('sol_demo_6', '财务票据安全方案', 'scat_office', '票据专打 + 碎纸回收闭环', '满足财务与合规场景。', '/assets/mock/pos-terminal.jpg', 1),
  ('sol_demo_7', '连锁门店 IT 组合', 'scat_office', '笔记本 + 打印机按店配置起租', '适合成长型连锁企业。', '/assets/mock/product-laptop.jpg', 1),
  ('sol_demo_8', '考试机房短期租赁', 'scat_edu', '短期批量设备，考后即还', '覆盖考试 / 会展短期项目。', '/assets/mock/product-printer-1.jpg', 1)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  summary = VALUES(summary),
  content = VALUES(content),
  cover_url = VALUES(cover_url),
  status = 1,
  updated_at = NOW();
