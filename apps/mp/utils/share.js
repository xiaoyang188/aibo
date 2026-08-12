/** 小程序分享：好友 + 朋友圈 */

const DEFAULT_TITLE = '矮萝卜 · 企业 IT 设备租赁';
const HOME_PATH = '/pages/index/index';

/**
 * 转发给好友
 * @param {{ title?: string, path?: string, imageUrl?: string }} opts
 */
function shareAppMessage(opts) {
  const o = opts || {};
  return {
    title: o.title || DEFAULT_TITLE,
    path: o.path || HOME_PATH,
    imageUrl: o.imageUrl || '',
  };
}

/**
 * 分享到朋友圈（基础库 ≥ 2.11.3）
 * @param {{ title?: string, query?: string, imageUrl?: string }} opts
 */
function shareTimeline(opts) {
  const o = opts || {};
  return {
    title: o.title || DEFAULT_TITLE,
    query: o.query || '',
    imageUrl: o.imageUrl || '',
  };
}

/** 个人页/表单页：分享首页，避免泄露隐私 */
function shareHome(title) {
  return {
    appMessage: () =>
      shareAppMessage({
        title: title || DEFAULT_TITLE,
        path: HOME_PATH,
      }),
    timeline: () =>
      shareTimeline({
        title: title || DEFAULT_TITLE,
        query: '',
      }),
  };
}

module.exports = {
  DEFAULT_TITLE,
  HOME_PATH,
  shareAppMessage,
  shareTimeline,
  shareHome,
};
