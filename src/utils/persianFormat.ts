const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: number | string): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

export function formatAngle(degrees: number): string {
  const normalized = Math.round(((degrees % 720) + 720) % 720);
  return `${toPersianDigits(normalized)}°`;
}

export function formatPercent(value: number): string {
  return `${toPersianDigits(Math.round(value))}٪`;
}