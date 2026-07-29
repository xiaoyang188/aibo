UPDATE app_setting
SET setting_json = CAST('{
  "bizHotline":"400-888-6688",
  "supportHotline":"400-888-6689",
  "serviceHours":"工作日 9:00 – 18:00",
  "welcomeText":"您好，欢迎来到矮萝卜 · 企业 IT 设备租赁",
  "qrcodeUrl":"",
  "qrcodeKey":"",
  "qrcodeHint":"微信扫码添加企业客服"
}' AS JSON)
WHERE setting_key = 'site_config';
