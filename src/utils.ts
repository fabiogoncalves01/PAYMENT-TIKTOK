export const uid = () => crypto.randomUUID();

export const sanitize = (str: string) => String(str).replace(/<[^>]*>/g, '').trim();

export const parseDecimal = (v: any) => {
  if (typeof v !== 'string') return v || 0;
  return parseFloat(v.replace(',', '.')) || 0;
};

export const getMonthStr = (d: Date) => 
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export const exportToCSV = (data: any[], filename: string) => {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row => headers.map(f => JSON.stringify(row[f] || '')).join(','))
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// PASSPHRASE SECURITY
export const PASSPHRASE_HASH = '9ecaaf6bed2607765a772ee52236f415b84597deee8516ab034d7653d9c3c1e5';
export const PP_TOKEN_KEY = 'ttkpay_pp_token';
export const PP_ATTEMPTS_KEY = 'ttkpay_pp_att';
export const PP_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
export const PP_LOCKOUT_MS = 5 * 60 * 1000;
export const PP_MAX_ATTEMPTS = 3;

export const hashStr = async (str: string) => {
  const data = new TextEncoder().encode(str);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
};

export const isTokenValid = () => {
  try {
    const t = JSON.parse(sessionStorage.getItem(PP_TOKEN_KEY) || 'null');
    return t && (Date.now() - t.ts < PP_EXPIRY_MS);
  } catch {
    return false;
  }
};

export const setToken = () => sessionStorage.setItem(PP_TOKEN_KEY, JSON.stringify({ ts: Date.now() }));
export const clearToken = () => sessionStorage.removeItem(PP_TOKEN_KEY);

export const getAttempts = () => {
  try {
    return JSON.parse(localStorage.getItem(PP_ATTEMPTS_KEY) || 'null') || { count: 0, lockUntil: 0 };
  } catch {
    return { count: 0, lockUntil: 0 };
  }
};

export const setAttempts = (d: any) => localStorage.setItem(PP_ATTEMPTS_KEY, JSON.stringify(d));

// LOCAL STORAGE
export function ls(key: string, fallback: any) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

export function lsSet(key: string, val: any) {
  localStorage.setItem(key, JSON.stringify(val));
}

export const copyWithTimeout = (text: string, timeout = 30000) => {
  navigator.clipboard.writeText(text);
  setTimeout(() => {
    navigator.clipboard.writeText('');
  }, timeout);
};
