import type { FieldValidationOpts } from '../types';

export const isEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim());
export const isPhone10 = (v: string) => /^\d{10}$/.test(v.replace(/\s/g, ''));
export const isPin6 = (v: string) => /^\d{6}$/.test(v);
export const isOtp4 = (v: string) => /^\d{4}$/.test(v);
export const isAadhaar12 = (v: string) => /^\d{12}$/.test(v.replace(/\s/g, ''));
export const isPan = (v: string) => /^[A-Z]{5}\d{4}[A-Z]$/.test(v.toUpperCase());

/** Mirrors Component.computeErr() from the source HTML. */
export function computeFieldError(val: string | undefined, opts: FieldValidationOpts): string {
  const v = String(val ?? '').trim();
  if (opts.req && !v) return 'This field is required';
  if (!v) return '';
  if (opts.phone && !isPhone10(v)) return 'Enter a valid 10-digit number';
  if (opts.pin && !isPin6(v)) return 'Enter a 6-digit pincode';
  if (opts.email && !isEmail(v)) return 'Enter a valid email address';
  if (opts.aadhaar && !isAadhaar12(v)) return 'Enter a 12-digit Aadhaar number';
  if (opts.pan && !isPan(v)) return 'Enter a valid PAN (ABCDE1234F)';
  return '';
}

export const digitsOnly = (v: string, max?: number) => {
  const d = v.replace(/\D/g, '');
  return max ? d.slice(0, max) : d;
};
