export const MAX_EMAIL_LENGTH = 255;
export const MAX_BCRYPT_PASSWORD_BYTES = 72;

export function normalizeEmail(email: string): string {
  return email.trim();
}

export function isValidEmailFormat(email: string): boolean {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return false;
  }

  const [localPart, domain] = email.split('@');
  return (
    !localPart.includes('..') &&
    domain.split('.').every((label) =>
      label.length > 0 && !label.startsWith('-') && !label.endsWith('-'),
    )
  );
}

export function passwordFitsBcrypt(password: string): boolean {
  return Buffer.byteLength(password, 'utf8') <= MAX_BCRYPT_PASSWORD_BYTES;
}
