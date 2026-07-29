-- 官网公开页种子（幂等）
INSERT IGNORE INTO cms_page (id, title, path, content, status) VALUES
  ('page_about', '关于矮萝卜', '/about',
   '矮萝卜（Aibo）专注企业 IT / 打印设备租赁与配套运维服务，面向成长型企业提供免押租赁、灵活租期与上门维保，助力轻资产办公。',
   1);
