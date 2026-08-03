const { request } = require('./api');
const { getAccessToken } = require('./auth');
const { absUrl } = require('./url');

const LOCAL_KEY = 'aibo_mp_cart';

function readLocal() {
  try {
    const raw = wx.getStorageSync(LOCAL_KEY);
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function clearLocal() {
  try {
    wx.removeStorageSync(LOCAL_KEY);
  } catch (e) {
    /* ignore */
  }
}

function needLoginError() {
  const err = new Error('请先登录');
  err.code = 'NEED_LOGIN';
  return err;
}

function ensureAuth() {
  if (!getAccessToken()) {
    throw needLoginError();
  }
}

function normalizeItem(item) {
  return {
    id: item.id,
    name: item.name || '',
    categoryName: item.categoryName || '',
    monthlyRent: Number(item.monthlyRent) || 0,
    coverUrl: absUrl(item.coverUrl || ''),
    qty: Math.max(1, Number(item.qty) || 1),
    checked: item.checked !== false,
  };
}

async function migrateLocalIfNeeded() {
  const local = readLocal();
  if (!local.length) return;
  try {
    await request({
      path: '/v1/mp/cart/merge',
      method: 'POST',
      auth: true,
      data: {
        items: local.map((x) => ({
          deviceId: x.id,
          qty: x.qty,
          checked: x.checked !== false,
        })),
      },
    });
    clearLocal();
  } catch (e) {
    // 迁移失败不阻断；下次再试
  }
}

async function list() {
  ensureAuth();
  await migrateLocalIfNeeded();
  const data = await request({ path: '/v1/mp/cart', auth: true });
  return (data && data.list ? data.list : []).map(normalizeItem);
}

async function add(device) {
  if (!device || !device.id) {
    throw new Error('设备无效');
  }
  ensureAuth();
  await migrateLocalIfNeeded();
  await request({
    path: '/v1/mp/cart',
    method: 'POST',
    auth: true,
    data: { deviceId: device.id },
  });
  return list();
}

async function remove(id) {
  ensureAuth();
  await request({
    path: `/v1/mp/cart/${encodeURIComponent(id)}/remove`,
    method: 'POST',
    auth: true,
  });
  return list();
}

async function updateQty(id, qty) {
  ensureAuth();
  const n = Math.max(1, Math.min(999, Number(qty) || 1));
  await request({
    path: `/v1/mp/cart/${encodeURIComponent(id)}`,
    method: 'PUT',
    auth: true,
    data: { qty: n },
  });
  return list();
}

async function setChecked(id, checked) {
  ensureAuth();
  await request({
    path: `/v1/mp/cart/${encodeURIComponent(id)}`,
    method: 'PUT',
    auth: true,
    data: { checked: !!checked },
  });
  return list();
}

async function setAllChecked(checked) {
  ensureAuth();
  await request({
    path: '/v1/mp/cart/check-all',
    method: 'POST',
    auth: true,
    data: { checked: !!checked },
  });
  return list();
}

async function clearByIds(ids) {
  ensureAuth();
  await request({
    path: '/v1/mp/cart/clear',
    method: 'POST',
    auth: true,
    data: { deviceIds: ids || [] },
  });
  return list();
}

async function selected() {
  const items = await list();
  return items.filter((x) => x.checked);
}

async function sumSelected() {
  const items = await selected();
  return items.reduce(
    (sum, x) => sum + (Number(x.monthlyRent) || 0) * (Number(x.qty) || 1),
    0
  );
}

async function count() {
  const items = await list();
  return items.reduce((n, x) => n + (Number(x.qty) || 1), 0);
}

function goLogin(redirect) {
  const app = getApp();
  if (app.globalData) {
    app.globalData.loginRedirect = redirect || '';
  }
  wx.navigateTo({ url: '/pages/login/login' });
}

module.exports = {
  list,
  add,
  remove,
  updateQty,
  setChecked,
  setAllChecked,
  clearByIds,
  selected,
  sumSelected,
  count,
  goLogin,
  needLoginError,
};
