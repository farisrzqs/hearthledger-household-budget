// Money, date and number formatting for Hearthledger.
// Amounts are stored as integer cents everywhere; formatting happens here.

const CURRENCIES = {
  USD: { locale: 'en-US', label: 'US dollar ($)' },
  EUR: { locale: 'de-DE', label: 'Euro (€)' },
  GBP: { locale: 'en-GB', label: 'British pound (£)' },
  IDR: { locale: 'id-ID', label: 'Indonesian rupiah (Rp)' },
  JPY: { locale: 'ja-JP', label: 'Japanese yen (¥)' },
};

export function currencyOptions() {
  return Object.entries(CURRENCIES).map(([code, c]) => ({ code, label: c.label }));
}

export function fmtMoney(cents, currency = 'USD', { sign = false } = {}) {
  const c = CURRENCIES[currency] ?? CURRENCIES.USD;
  const value = cents / 100;
  const text = new Intl.NumberFormat(c.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'IDR' || currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: currency === 'IDR' || currency === 'JPY' ? 0 : 2,
  }).format(Math.abs(value));
  if (value < 0) return `−${text}`;
  return sign && value > 0 ? `+${text}` : text;
}

export function fmtMoneyShort(cents, currency = 'USD') {
  const c = CURRENCIES[currency] ?? CURRENCIES.USD;
  const value = cents / 100;
  const text = new Intl.NumberFormat(c.locale, {
    style: 'currency',
    currency,
    notation: Math.abs(value) >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(value) >= 10000 ? 1 : 0,
  }).format(Math.abs(value));
  return value < 0 ? `−${text}` : text;
}

export function parseMoneyToCents(text) {
  if (typeof text !== 'string') return null;
  const cleaned = text.replace(/[^0-9.,-]/g, '').trim();
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(/,/g, '');
  } else if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    normalized = parts.length === 2 && parts[1].length <= 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, '');
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

export function monthKeyOf(dateStr) {
  return dateStr.slice(0, 7);
}

export function todayStr(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonths(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const total = y * 12 + (m - 1) + delta;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, '0')}`;
}

export function monthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
}

export function monthShort(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(y, m - 1, 1));
}

export function fmtDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d));
}

export function fmtDayHeading(dateStr, today) {
  if (dateStr === today) return 'Today';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateStr === todayStr(yesterday)) return 'Yesterday';
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

export function pct(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function uid() {
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
