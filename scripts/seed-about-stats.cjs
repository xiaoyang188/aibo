const mysql = require('../server/node_modules/mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'aibo',
    password: '12345678',
    database: 'aibo',
  });

  const aboutStats = [
    { value: '3,000+', label: '服务企业' },
    { value: '50,000+', label: '在租设备' },
    { value: '99.2%', label: '客户满意度' },
    { value: '4h', label: '上门响应' },
  ];

  const faqLink = { label: '常见问题', type: 'url', value: '/help.html' };
  const [arts] = await conn.query(
    `SELECT id FROM article WHERE id = 'art_demo_1' AND status = 1 LIMIT 1`
  );
  if (arts.length) {
    faqLink.type = 'article';
    faqLink.value = 'art_demo_1';
  }

  const footerColumns = [
    {
      title: '关于我们',
      showServiceHours: false,
      links: [
        { label: '公司介绍', type: 'url', value: '/about.html' },
        {
          label: '用户协议',
          type: 'url',
          value: '/page.html?path=/agreement',
        },
        {
          label: '隐私政策',
          type: 'url',
          value: '/page.html?path=/privacy',
        },
      ],
    },
    {
      title: '行业方案',
      showServiceHours: false,
      links: [
        { label: '全部方案', type: 'url', value: '/solutions.html' },
        {
          label: '智慧教育',
          type: 'url',
          value: '/solutions.html?categoryId=scat_edu',
        },
        {
          label: '企业办公',
          type: 'url',
          value: '/solutions.html?categoryId=scat_office',
        },
      ],
    },
    {
      title: '服务中心',
      showServiceHours: true,
      links: [
        { label: '在线咨询', type: 'url', value: '/consult.html' },
        { label: '帮助中心', type: 'url', value: '/help.html' },
        faqLink,
      ],
    },
  ];

  await conn.execute(
    `UPDATE app_setting
     SET setting_json = JSON_SET(
       COALESCE(setting_json, CAST('{}' AS JSON)),
       '$.aboutStats', CAST(? AS JSON),
       '$.footerColumns', CAST(? AS JSON)
     )
     WHERE setting_key = 'site_config'`,
    [JSON.stringify(aboutStats), JSON.stringify(footerColumns)]
  );

  const [rows] = await conn.query(
    `SELECT
       JSON_EXTRACT(setting_json, '$.footerColumns') AS footerColumns
     FROM app_setting WHERE setting_key = 'site_config'`
  );
  console.log(JSON.stringify(rows, null, 2));
  await conn.end();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
