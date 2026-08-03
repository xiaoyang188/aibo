const { request } = require('./api');

const STORAGE_KEY = 'aibo_city';
const FALLBACK_CITIES = ['深圳', '广州', '上海', '北京'];

function cityLabel(city) {
  const name = String(city || '').trim() || '深圳';
  if (/[市州盟]$/.test(name) || name.endsWith('地区')) return name;
  return `${name}市`;
}

function getStoredCity() {
  try {
    const v = wx.getStorageSync(STORAGE_KEY);
    return (v && String(v).trim()) || '深圳';
  } catch (e) {
    return '深圳';
  }
}

function setStoredCity(city) {
  const name = String(city || '').trim() || '深圳';
  try {
    wx.setStorageSync(STORAGE_KEY, name);
  } catch (e) {
    /* ignore */
  }
  return name;
}

/** 拉取启用服务区域下的城市列表；失败时回退本地默认 */
function fetchCities() {
  return request({ path: '/v1/mp/regions' })
    .then((data) => {
      const list = (data && data.cities) || [];
      const cities = list.map((c) => String(c || '').trim()).filter(Boolean);
      return cities.length ? cities : FALLBACK_CITIES.slice();
    })
    .catch(() => FALLBACK_CITIES.slice());
}

function pickCity(cities) {
  return new Promise((resolve, reject) => {
    const list = cities && cities.length ? cities : FALLBACK_CITIES;
    wx.showActionSheet({
      itemList: list,
      success: (res) => {
        const city = list[res.tapIndex] || list[0];
        resolve(setStoredCity(city));
      },
      fail: (err) => reject(err),
    });
  });
}

module.exports = {
  FALLBACK_CITIES,
  cityLabel,
  getStoredCity,
  setStoredCity,
  fetchCities,
  pickCity,
};
