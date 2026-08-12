App({
  globalData: {
    /**
     * API 根地址。
     * - 开发者工具（develop）：默认打本地，与后台联调同一库
     * - 体验版 / 正式版：打线上
     * 本地联调需勾选：详情 → 本地设置 → 不校验合法域名
     */
    apiBase: 'https://api.gzxzzn.com',
    /** 首页搜索 → 设备 Tab（switchTab 不能带 query） */
    deviceQuery: null,
    /** 清单/详情 → 留资表单草稿 */
    leadDraft: null,
    /** 登录成功后回跳（非 Tab 页路径） */
    loginRedirect: null,
  },
  onLaunch() {
    try {
      const env = wx.getAccountInfoSync().miniProgram.envVersion;
      if (env === 'develop') {
        this.globalData.apiBase = 'http://127.0.0.1:7001';
      }
    } catch (_) {
      /* 非微信环境忽略 */
    }
  },
});
