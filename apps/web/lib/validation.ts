export const isKenyanPhone = (value: string) => /^\+254[17]\d{8}$/.test(value);
export const isKenyanNationalId = (value: string) => /^\d{8}$/.test(value);
export const isKraPin = (value: string) => /^[A-Z]\d{9}[A-Z]$/.test(value);
