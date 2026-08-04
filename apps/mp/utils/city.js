const STORAGE_KEY = 'aibo_city';
const STORAGE_LOC = 'aibo_location';
const TIP_KEY = 'aibo_city_tip_dismissed';
const DEFAULT_CITY = '全国';

function isNationwide(city) {
  const name = String(city || '').trim();
  return !name || name === '全国';
}

function cityLabel(city) {
  const name = String(city || '').trim() || DEFAULT_CITY;
  if (isNationwide(name)) return '全国';
  if (/[市州盟]$/.test(name) || name.endsWith('地区')) return name;
  return `${name}市`;
}

/** 列表筛选用：全国不传 city */
function cityQueryValue(city) {
  const name = String(city || '').trim() || DEFAULT_CITY;
  return isNationwide(name) ? '' : name;
}

function getStoredCity() {
  try {
    const v = wx.getStorageSync(STORAGE_KEY);
    return (v && String(v).trim()) || DEFAULT_CITY;
  } catch (e) {
    return DEFAULT_CITY;
  }
}

function setStoredCity(city) {
  const name = String(city || '').trim() || DEFAULT_CITY;
  try {
    wx.setStorageSync(STORAGE_KEY, name);
  } catch (e) {
    /* ignore */
  }
  return name;
}

function getStoredLocation() {
  try {
    return wx.getStorageSync(STORAGE_LOC) || null;
  } catch (e) {
    return null;
  }
}

function setStoredLocation(loc) {
  try {
    wx.setStorageSync(STORAGE_LOC, loc || null);
  } catch (e) {
    /* ignore */
  }
}

function shouldShowCityTip() {
  try {
    return !wx.getStorageSync(TIP_KEY);
  } catch (e) {
    return true;
  }
}

function dismissCityTip() {
  try {
    wx.setStorageSync(TIP_KEY, 1);
  } catch (e) {
    /* ignore */
  }
}

/** 从微信返回的地址文案里解析城市名 */
function parseCityFromAddress(address) {
  const s = String(address || '').trim();
  if (!s) return '';

  const direct = s.match(/^(北京|上海|天津|重庆)市?/);
  if (direct) return direct[1];

  const withProv = s.match(
    /(?:省|自治区|特别行政区)([\u4e00-\u9fa5]{2,12}?)(?:市|州|盟|地区)/
  );
  if (withProv) return withProv[1];

  const cityOnly = s.match(/([\u4e00-\u9fa5]{2,12}?)(?:市|州|盟|地区)/);
  if (cityOnly) {
    const name = cityOnly[1]
      .replace(/^(?:内蒙古|广西|西藏|宁夏|新疆)/, '')
      .replace(/.+(?:省|自治区)$/, '');
    return name || cityOnly[1];
  }
  return '';
}

function requireLocationAuth() {
  return new Promise((resolve, reject) => {
    wx.getSetting({
      success(setting) {
        const ok = setting.authSetting && setting.authSetting['scope.userLocation'];
        if (ok) {
          resolve(true);
          return;
        }
        wx.authorize({
          scope: 'scope.userLocation',
          success: () => resolve(true),
          fail: () => {
            wx.showModal({
              title: '需要位置权限',
              content: '用于匹配您所在城市的可租设备，请在设置中开启位置权限。',
              confirmText: '去设置',
              success(res) {
                if (!res.confirm) {
                  reject(new Error('未授权位置'));
                  return;
                }
                wx.openSetting({
                  success(s) {
                    if (s.authSetting && s.authSetting['scope.userLocation']) {
                      resolve(true);
                    } else {
                      reject(new Error('未授权位置'));
                    }
                  },
                  fail: () => reject(new Error('未授权位置')),
                });
              },
            });
          },
        });
      },
      fail: () => reject(new Error('无法读取权限')),
    });
  });
}

/** 自动定位：wx.getLocation（仅坐标；城市名沿用已选或默认） */
function locateByGetLocation() {
  return requireLocationAuth()
    .then(
      () =>
        new Promise((resolve, reject) => {
          wx.getLocation({
            type: 'gcj02',
            isHighAccuracy: true,
            success(res) {
              setStoredLocation({
                latitude: res.latitude,
                longitude: res.longitude,
                updatedAt: Date.now(),
              });
              resolve({
                city: getStoredCity(),
                latitude: res.latitude,
                longitude: res.longitude,
              });
            },
            fail: (err) => reject(err || new Error('定位失败')),
          });
        })
    )
    .catch((err) => {
      return {
        city: getStoredCity(),
        error: err,
      };
    });
}

/**
 * 地图选点：wx.chooseLocation（内置地图）
 * 从 address 解析城市并持久化，供设备列表 city 筛选
 */
function chooseCityByMap() {
  return requireLocationAuth().then(
    () =>
      new Promise((resolve, reject) => {
        const last = getStoredLocation();
        const opts = {
          success(res) {
            const city =
              parseCityFromAddress(res.address) ||
              parseCityFromAddress(res.name) ||
              getStoredCity();
            setStoredCity(city);
            dismissCityTip();
            setStoredLocation({
              latitude: res.latitude,
              longitude: res.longitude,
              name: res.name || '',
              address: res.address || '',
              updatedAt: Date.now(),
            });
            resolve(city);
          },
          fail(err) {
            if (err && /cancel|取消/i.test(err.errMsg || '')) {
              reject(err);
              return;
            }
            wx.showToast({
              title: (err && err.errMsg) || '选点失败',
              icon: 'none',
            });
            reject(err || new Error('选点失败'));
          },
        };
        if (last && last.latitude != null && last.longitude != null) {
          opts.latitude = last.latitude;
          opts.longitude = last.longitude;
        }
        wx.chooseLocation(opts);
      })
  );
}

module.exports = {
  DEFAULT_CITY,
  isNationwide,
  cityLabel,
  cityQueryValue,
  getStoredCity,
  setStoredCity,
  getStoredLocation,
  parseCityFromAddress,
  shouldShowCityTip,
  dismissCityTip,
  locateByGetLocation,
  chooseCityByMap,
};
