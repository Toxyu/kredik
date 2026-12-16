export function normalizeKenyanPhone(value: string): string | null {
  const digits = value.trim().replace(/[\s()-]/g, "");
  if (/^7\d{8}$/.test(digits)) return `+254${digits}`;
  if (/^0[17]\d{8}$/.test(digits)) return `+254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return `+${digits}`;
  if (/^\+254[17]\d{8}$/.test(digits)) return digits;
  return null;
}

export const isKenyanPhone = (value: string) => normalizeKenyanPhone(value) !== null;
export const isKenyanNationalId = (value: string) => /^\d{8}$/.test(value);
export const isKraPin = (value: string) => /^[A-Z]\d{9}[A-Z]$/.test(value);
