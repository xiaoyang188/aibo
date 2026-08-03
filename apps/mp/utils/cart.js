const CART_KEY = 'aibo_mp_cart';

function readRaw() {
  try {
    const raw = wx.getStorageSync(CART_KEY);
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function writeRaw(list) {
  wx.setStorageSync(CART_KEY, list);
}

function list() {
  return readRaw().map((item) => ({
    ...item,
    qty: Math.max(1, Number(item.qty) || 1),
    checked: item.checked !== false,
  }));
}

function add(device) {
  if (!device || !device.id) return list();
  const items = readRaw();
  const idx = items.findIndex((x) => x.id === device.id);
  if (idx >= 0) {
    items[idx].qty = Math.max(1, Number(items[idx].qty) || 1) + 1;
    items[idx].name = device.name || items[idx].name;
    items[idx].categoryName = device.categoryName || items[idx].categoryName;
    items[idx].monthlyRent =
      device.monthlyRent != null ? device.monthlyRent : items[idx].monthlyRent;
    items[idx].coverUrl = device.coverUrl || items[idx].coverUrl;
    items[idx].checked = true;
  } else {
    items.push({
      id: device.id,
      name: device.name || '',
      categoryName: device.categoryName || '',
      monthlyRent: Number(device.monthlyRent) || 0,
      coverUrl: device.coverUrl || '',
      qty: 1,
      checked: true,
    });
  }
  writeRaw(items);
  return list();
}

function remove(id) {
  writeRaw(readRaw().filter((x) => x.id !== id));
  return list();
}

function updateQty(id, qty) {
  const n = Math.max(1, Math.min(999, Number(qty) || 1));
  const items = readRaw().map((x) => (x.id === id ? { ...x, qty: n } : x));
  writeRaw(items);
  return list();
}

function setChecked(id, checked) {
  const items = readRaw().map((x) =>
    x.id === id ? { ...x, checked: !!checked } : x
  );
  writeRaw(items);
  return list();
}

function setAllChecked(checked) {
  const items = readRaw().map((x) => ({ ...x, checked: !!checked }));
  writeRaw(items);
  return list();
}

function clearByIds(ids) {
  const set = new Set(ids || []);
  writeRaw(readRaw().filter((x) => !set.has(x.id)));
  return list();
}

function selected() {
  return list().filter((x) => x.checked);
}

function sumSelected() {
  return selected().reduce(
    (sum, x) => sum + (Number(x.monthlyRent) || 0) * (Number(x.qty) || 1),
    0
  );
}

function count() {
  return list().reduce((n, x) => n + (Number(x.qty) || 1), 0);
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
};
