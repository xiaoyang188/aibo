/**
 * 统一时间展示：兼容
 * - MySQL DATETIME 字符串 "2026-08-12 11:46:50"
 * - ISO UTC "2026-08-12T03:46:50.000Z"（需转本地）
 */
function pad(n) {
  return n < 10 ? `0${n}` : String(n);
}

function formatLocalParts(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const h = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${y}-${m}-${day} ${h}:${min}`;
}

function formatTime(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date) return formatLocalParts(v);

  const raw = String(v).trim();
  if (!raw) return '';

  // ISO / 带时区 → 用本地时区格式化
  if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw) || raw.includes('T')) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) return formatLocalParts(d);
  }

  // 纯 DATETIME 字符串，按库内本地时间原样展示
  const s = raw.replace('T', ' ');
  return s.length >= 16 ? s.slice(0, 16) : s;
}

module.exports = {
  formatTime,
};
