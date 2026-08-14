/** 计算自定义顶栏：与微信胶囊垂直对齐 */
function computeNavMetrics() {
  const sys = wx.getSystemInfoSync();
  const menu = wx.getMenuButtonBoundingClientRect();
  const statusBarHeight = sys.statusBarHeight || 20;
  const menuTop = menu.top || statusBarHeight + 6;
  const menuHeight = menu.height || 32;
  const menuRightGap = (sys.windowWidth || 375) - (menu.right || sys.windowWidth - 10);
  const navBarHeight = (menuTop - statusBarHeight) * 2 + menuHeight;
  const navTotalHeight = statusBarHeight + navBarHeight;
  return {
    statusBarHeight,
    navBarHeight,
    navTotalHeight,
    menuHeight,
    menuTop,
    menuRightGap,
    /** 右侧为胶囊预留宽度（含边距） */
    capsulePadRight: Math.max(menuRightGap, 10) + (menu.width || 87) + 8,
  };
}

module.exports = { computeNavMetrics };
