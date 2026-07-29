-- 官网页脚三列导航（site_config.footerColumns）重新分类：
-- 关于我们=公司/协议；行业方案=方案；服务中心=咨询/帮助/FAQ
-- Windows 编码异常时可改跑：node scripts/seed-about-stats.cjs
UPDATE app_setting
SET setting_json = JSON_SET(
  COALESCE(setting_json, CAST('{}' AS JSON)),
  '$.footerColumns',
  CAST('[
    {
      "title":"关于我们",
      "showServiceHours":false,
      "links":[
        {"label":"公司介绍","type":"url","value":"/about.html"},
        {"label":"用户协议","type":"url","value":"/page.html?path=/agreement"},
        {"label":"隐私政策","type":"url","value":"/page.html?path=/privacy"}
      ]
    },
    {
      "title":"行业方案",
      "showServiceHours":false,
      "links":[
        {"label":"全部方案","type":"url","value":"/solutions.html"},
        {"label":"智慧教育","type":"url","value":"/solutions.html?categoryId=scat_edu"},
        {"label":"企业办公","type":"url","value":"/solutions.html?categoryId=scat_office"}
      ]
    },
    {
      "title":"服务中心",
      "showServiceHours":true,
      "links":[
        {"label":"在线咨询","type":"url","value":"/consult.html"},
        {"label":"帮助中心","type":"url","value":"/help.html"},
        {"label":"常见问题","type":"url","value":"/help.html"}
      ]
    }
  ]' AS JSON)
)
WHERE setting_key = 'site_config';
