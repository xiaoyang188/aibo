/** 本地联调时改为 true，并勾选「不校验合法域名」 */
const USE_LOCAL_API = false;

App({
  globalData: {
    /** API 根地址（正式/体验版/开发者工具默认均走线上） */
    apiBase: 'https://api.gzxzzn.com',
    /** 首页搜索 → 设备 Tab（switchTab 不能带 query） */
    deviceQuery: null,
    /** 清单/详情 → 留资表单草稿 */
    leadDraft: null,
    /** 登录成功后回跳（非 Tab 页路径） */
    loginRedirect: null,
  },
  onLaunch() {
    if (!USE_LOCAL_API) return;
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
