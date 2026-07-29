import { defineOverridesPreferences } from '@vben/preferences';

/**
 * 仅覆盖业务相关偏好；主题色 / 明暗模式交给 Vben 主题面板，不套原型主色。
 * 若本地仍显示旧 Logo / 主题，请清空 localStorage 中 aibo-admin 相关项后刷新。
 */
export const overridesPreferences = defineOverridesPreferences({
  app: {
    name: '矮萝卜运营后台',
    accessMode: 'frontend',
    defaultHomePath: '/workbench/dashboard',
    enableRefreshToken: true,
    locale: 'zh-CN',
  },
  copyright: {
    companyName: '矮萝卜',
    companySiteLink: '',
    date: '2026',
    enable: true,
  },
  logo: {
    enable: true,
    fit: 'contain',
    source: '/logo.png',
  },
  widget: {
    languageToggle: false,
  },
});
