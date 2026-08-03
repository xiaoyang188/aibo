App({
  globalData: {
    apiBase: 'http://127.0.0.1:7001',
    /** 首页搜索 → 设备 Tab（switchTab 不能带 query） */
    deviceQuery: null,
    /** 清单/详情 → 留资表单草稿 */
    leadDraft: null,
    /** 登录成功后回跳（非 Tab 页路径） */
    loginRedirect: null,
  },
  onLaunch() {
    // 本地：详情 → 本地设置 → 勾选「不校验合法域名」
  },
});
