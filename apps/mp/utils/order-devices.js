const { absUrl } = require('./url');

/** 从 device_summary 解析多设备（兜底，优先用 API devices） */
function parseDevicesFromSummary(text) {
  const raw = String(text || '').trim();
  if (!raw) return [{ name: '租赁设备', qty: 1 }];
  return raw
    .split(/[、,]/)
    .map((part) => {
      const seg = part.trim();
      if (!seg) return null;
      const m = seg.match(/^(.+?)\s*[×x]\s*(\d+)$/i);
      if (m) {
        return { name: m[1].trim(), qty: Math.max(1, Number(m[2]) || 1) };
      }
      return { name: seg, qty: 1 };
    })
    .filter(Boolean);
}

function normalizeDevices(item) {
  const raw =
    Array.isArray(item.devices) && item.devices.length
      ? item.devices
      : parseDevicesFromSummary(item.deviceSummary);
  return raw.map((d) => ({
    name: d.name || '租赁设备',
    qty: Math.max(1, Number(d.qty) || 1),
    monthlyRent: d.monthlyRent == null ? null : Number(d.monthlyRent),
    coverUrl: absUrl(d.coverUrl || ''),
  }));
}

function mapOrderDevices(item) {
  const devices = normalizeDevices(item);
  const deviceCount = devices.length;
  const primary = devices[0];
  return {
    devices,
    deviceCount,
    isMultiDevice: deviceCount > 1,
    coverUrl: primary?.coverUrl || '',
    deviceName:
      deviceCount > 1
        ? `${primary.name} 等${deviceCount}件设备`
        : primary?.name || '租赁设备',
    deviceQty: devices.reduce((sum, d) => sum + (Number(d.qty) || 1), 0),
  };
}

module.exports = {
  parseDevicesFromSummary,
  mapOrderDevices,
};
