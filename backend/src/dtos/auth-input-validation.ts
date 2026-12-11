export const MAX_EMAIL_LENGTH = 255;
export const MAX_BCRYPT_PASSWORD_BYTES = 72;

export function normalizeEmail(email: string): string {
  return email.trim();
}

export function isValidEmailFormat(email: string): boolean {
  const domain = email.split('@')[1];
  return (
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    domain.split('.').every((label) => label.length > 0)
  );
}

export function passwordFitsBcrypt(password: string): boolean {
  return Buffer.byteLength(password, 'utf8') <= MAX_BCRYPT_PASSWORD_BYTES;
}
