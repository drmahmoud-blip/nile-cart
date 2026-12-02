import crypto from 'node:crypto';
import {
  TWO_FACTOR_CODE_LENGTH,
  TWO_FACTOR_DIGITS,
  TWO_FACTOR_SPECIALS,
  maskEmailAddress,
} from '../src/lib/twoFactor.ts';

const CHALLENGE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 20 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

const TWO_FACTOR_HMAC_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

type StoredChallenge = {
  id: string;
  userId: string;
  email: string;
  codeHash: string;
  encodedEnvelope: string;
  expiresAt: number;
  attemptsRemaining: number;
  createdAt: number;
};

export type TwoFactorPreviewEmail = {
  to: string;
  subject: string;
  code: string;
  encodedEnvelope: string;
  expiresInMinutes: number;
  sentAt: string;
};

export type SendTwoFactorResult = {
  challengeId: string;
  maskedEmail: string;
  expiresAt: string;
  cooldownSeconds: number;
  deliveryChannel: 'email' | 'preview_inbox';
  previewEmail?: TwoFactorPreviewEmail;
};

export type VerifyTwoFactorResult =
  | {
      ok: true;
      userId: string;
      email: string;
    }
  | {
      ok: false;
      status: number;
      error: string;
      attemptsRemaining?: number;
    };

const challenges = new Map<string, StoredChallenge>();
const lastSentByEmail = new Map<string, number>();

export function generateEncodedTwoFactorCode(): string {
  // Always produce an 8-character code containing 5 digits and 3 special characters,
  // cryptographically shuffled with crypto.randomInt.
  const chars: string[] = [];
  for (let i = 0; i < 5; i++) {
    chars.push(TWO_FACTOR_DIGITS[crypto.randomInt(TWO_FACTOR_DIGITS.length)]);
  }
  for (let i = 0; i < TWO_FACTOR_CODE_LENGTH - 5; i++) {
    chars.push(TWO_FACTOR_SPECIALS[crypto.randomInt(TWO_FACTOR_SPECIALS.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function hashChallengeCode(challengeId: string, code: string): string {
  return crypto
    .createHmac('sha256', TWO_FACTOR_HMAC_SECRET)
    .update(`${challengeId}:${code}`)
    .digest('hex');
}

export function buildEncodedEnvelope(challengeId: string, email: string, expiresAt: number): string {
  const payload = Buffer.from(
    JSON.stringify({
      v: 1,
      alg: 'HS256',
      ch: challengeId,
      to: maskEmailAddress(email),
      exp: expiresAt,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TWO_FACTOR_HMAC_SECRET)
    .update(payload)
    .digest('base64url')
    .slice(0, 16);
  return `NC2FA.${payload}.${sig}`;
}

function purgeExpiredChallenges(now = Date.now()) {
  for (const [id, item] of challenges.entries()) {
    if (item.expiresAt <= now) {
      challenges.delete(id);
    }
  }
}

async function trySendViaResend(params: {
  to: string;
  code: string;
  encodedEnvelope: string;
}): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return false;
  const from = (process.env.RESEND_FROM_EMAIL || 'NileCart Security <onboarding@resend.dev>').trim();
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: 'NileCart Electronics — Your 8-Character 2FA Verification Code',
      text: [
        'NileCart Electronics — Email 2FA Verification',
        '',
        `Your 8-character security code (digits & special characters): ${params.code}`,
        `Encoded challenge reference: ${params.encodedEnvelope}`,
        '',
        'This code expires in 10 minutes. Do not share it with anyone.',
      ].join('\n'),
    }),
  });
  return res.ok;
}

export async function createAndSendTwoFactorChallenge(params: {
  userId: string;
  email: string;
  bypassCooldownForTest?: boolean;
}): Promise<{ ok: true; data: SendTwoFactorResult } | { ok: false; status: number; error: string }> {
  const now = Date.now();
  purgeExpiredChallenges(now);

  const normalizedEmail = params.email.trim().toLowerCase();
  const lastSent = lastSentByEmail.get(normalizedEmail) || 0;
  const elapsed = now - lastSent;
  if (!params.bypassCooldownForTest && elapsed < RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
    return {
      ok: false,
      status: 429,
      error: `Please wait ${waitSec}s before requesting another 2FA code.`,
    };
  }

  // Invalidate any prior active challenge for the same email
  for (const [id, existing] of challenges.entries()) {
    if (existing.email === normalizedEmail) {
      challenges.delete(id);
    }
  }

  const challengeId = `2fa_${crypto.randomUUID().slice(0, 12)}`;
  const code = generateEncodedTwoFactorCode();
  const expiresAt = now + CHALLENGE_TTL_MS;
  const encodedEnvelope = buildEncodedEnvelope(challengeId, normalizedEmail, expiresAt);
  const codeHash = hashChallengeCode(challengeId, code);

  challenges.set(challengeId, {
    id: challengeId,
    userId: params.userId,
    email: normalizedEmail,
    codeHash,
    encodedEnvelope,
    expiresAt,
    attemptsRemaining: MAX_VERIFY_ATTEMPTS,
    createdAt: now,
  });
  lastSentByEmail.set(normalizedEmail, now);

  let sentViaProvider = false;
  try {
    sentViaProvider = await trySendViaResend({
      to: normalizedEmail,
      code,
      encodedEnvelope,
    });
  } catch {
    sentViaProvider = false;
  }

  if (sentViaProvider) {
    return {
      ok: true,
      data: {
        challengeId,
        maskedEmail: maskEmailAddress(normalizedEmail),
        expiresAt: new Date(expiresAt).toISOString(),
        cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
        deliveryChannel: 'email',
      },
    };
  }

  return {
    ok: true,
    data: {
      challengeId,
      maskedEmail: maskEmailAddress(normalizedEmail),
      expiresAt: new Date(expiresAt).toISOString(),
      cooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
      deliveryChannel: 'preview_inbox',
      previewEmail: {
        to: normalizedEmail,
        subject: 'NileCart Electronics — Your 8-Character 2FA Verification Code',
        code,
        encodedEnvelope,
        expiresInMinutes: 10,
        sentAt: new Date(now).toISOString(),
      },
    },
  };
}

export function verifyTwoFactorChallenge(challengeId: string, submittedCode: string): VerifyTwoFactorResult {
  const now = Date.now();
  purgeExpiredChallenges(now);

  const entry = challenges.get(challengeId);
  if (!entry) {
    return {
      ok: false,
      status: 410,
      error: 'This 2FA challenge has expired or was already used. Request a new code.',
    };
  }

  if (entry.attemptsRemaining <= 0) {
    challenges.delete(challengeId);
    return {
      ok: false,
      status: 429,
      error: 'Too many failed verification attempts. Please request a new 2FA code.',
      attemptsRemaining: 0,
    };
  }

  const candidateHash = hashChallengeCode(entry.id, submittedCode.trim());
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(entry.codeHash, 'hex');
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!match) {
    entry.attemptsRemaining -= 1;
    if (entry.attemptsRemaining <= 0) {
      challenges.delete(challengeId);
      return {
        ok: false,
        status: 429,
        error: 'Incorrect code. Maximum attempts reached — please request a new code.',
        attemptsRemaining: 0,
      };
    }
    return {
      ok: false,
      status: 400,
      error: `Incorrect 2FA code. ${entry.attemptsRemaining} attempt(s) remaining.`,
      attemptsRemaining: entry.attemptsRemaining,
    };
  }

  challenges.delete(challengeId);
  return {
    ok: true,
    userId: entry.userId,
    email: entry.email,
  };
}
