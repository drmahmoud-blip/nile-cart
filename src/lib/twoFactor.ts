export const TWO_FACTOR_CODE_LENGTH = 8;
export const TWO_FACTOR_DIGITS = '0123456789';
export const TWO_FACTOR_SPECIALS = '!@#$%&*?+-=';

export type CodeValidationResult = {
  valid: boolean;
  lengthOk: boolean;
  hasDigit: boolean;
  hasSpecial: boolean;
  noWhitespace: boolean;
  error?: string;
};

export function validateTwoFactorCodeFormat(rawCode: string): CodeValidationResult {
  const code = rawCode.trim();
  const lengthOk = code.length === TWO_FACTOR_CODE_LENGTH;
  const hasDigit = /[0-9]/.test(code);
  const hasSpecial = /[!@#$%&*?+\-=^~]/.test(code);
  const noWhitespace = !/\s/.test(code);
  const allowedCharsOnly = /^[0-9!@#$%&*?+\-=^~]+$/.test(code);

  const valid = lengthOk && hasDigit && hasSpecial && noWhitespace && allowedCharsOnly;
  let error: string | undefined;
  if (!lengthOk) {
    error = `Verification code must be exactly ${TWO_FACTOR_CODE_LENGTH} characters.`;
  } else if (!noWhitespace) {
    error = 'Verification code cannot contain spaces.';
  } else if (!hasDigit || !hasSpecial) {
    error = 'Verification code must contain both numeric digits and special characters.';
  } else if (!allowedCharsOnly) {
    error = 'Verification code contains unsupported characters.';
  }

  return { valid, lengthOk, hasDigit, hasSpecial, noWhitespace, error };
}

export function maskEmailAddress(email: string): string {
  const clean = email.trim().toLowerCase();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 1) return clean;
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}
