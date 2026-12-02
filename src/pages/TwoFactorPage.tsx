import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../app/providers/StoreProvider';
import { apiRequest } from '../lib/apiClient';
import { TWO_FACTOR_CODE_LENGTH, validateTwoFactorCodeFormat } from '../lib/twoFactor';

type PreviewEmail = {
  to: string;
  subject: string;
  code: string;
  encodedEnvelope: string;
  expiresInMinutes: number;
  sentAt: string;
};

type SendChallengeResponse = {
  ok: boolean;
  challengeId: string;
  maskedEmail: string;
  expiresAt: string;
  cooldownSeconds: number;
  deliveryChannel: 'email' | 'preview_inbox';
  previewEmail?: PreviewEmail;
};

type VerifyChallengeResponse = {
  verified: boolean;
  email: string;
  emailVerified2fa: boolean;
  requiresSignIn: boolean;
  user?: Parameters<ReturnType<typeof useStore>['setVerifiedUser']>[0];
};

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TwoFactorPage: React.FC = () => {
  const { user, authToken, setVerifiedUser, showToast } = useStore();
  const [searchParams] = useSearchParams();

  const initialEmail = searchParams.get('email') || user?.email || '';
  const fromRegister = searchParams.get('from') === 'register';

  const [email, setEmail] = useState(initialEmail);
  const [challenge, setChallenge] = useState<SendChallengeResponse | null>(null);
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [unregisteredError, setUnregisteredError] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [expiryLeftMs, setExpiryLeftMs] = useState(0);

  useEffect(() => {
    if (!email && user?.email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const id = window.setInterval(() => {
      setCooldownLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownLeft]);

  useEffect(() => {
    if (!challenge?.expiresAt) {
      setExpiryLeftMs(0);
      return;
    }
    const updateExpiry = () => {
      setExpiryLeftMs(Math.max(0, new Date(challenge.expiresAt).getTime() - Date.now()));
    };
    updateExpiry();
    const id = window.setInterval(updateExpiry, 1000);
    return () => window.clearInterval(id);
  }, [challenge?.expiresAt]);

  const codeValidation = useMemo(() => validateTwoFactorCodeFormat(code), [code]);

  const handleSendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setUnregisteredError(false);
    setVerifiedEmail(null);
    setSending(true);
    try {
      const res = await apiRequest<SendChallengeResponse>('/api/auth/2fa/send', {
        method: 'POST',
        body: { email },
      });
      setChallenge(res);
      setCode('');
      setCooldownLeft(res.cooldownSeconds);
      showToast(`8-character 2FA code dispatched to ${res.maskedEmail}`, 'info');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not send 2FA verification code.';
      setError(message);
      if (message.toLowerCase().includes('no registered account')) {
        setUnregisteredError(true);
      }
    } finally {
      setSending(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError('');
    if (!codeValidation.valid) {
      setError(codeValidation.error || 'Enter a valid 8-character code with digits and special characters.');
      return;
    }

    setVerifying(true);
    try {
      const res = await apiRequest<VerifyChallengeResponse>('/api/auth/2fa/verify', {
        method: 'POST',
        token: authToken,
        body: {
          challengeId: challenge.challengeId,
          code,
        },
      });
      if (res.user) {
        setVerifiedUser(res.user);
      } else if (user && user.email.toLowerCase() === res.email.toLowerCase()) {
        setVerifiedUser({ ...user, emailVerified2fa: true });
      }
      setVerifiedEmail(res.email);
      setChallenge(null);
      setCode('');
      showToast('Registered email verified via 2FA.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '2FA verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyPreviewCode = async () => {
    const raw = challenge?.previewEmail?.code;
    if (!raw) return;
    try {
      await navigator.clipboard.writeText(raw);
    } catch {
      // Fallback to direct fill if clipboard API is restricted
    }
    setCode(raw);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const resetFlow = () => {
    setVerifiedEmail(null);
    setChallenge(null);
    setCode('');
    setError('');
    setUnregisteredError(false);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-10 space-y-4">
      <div className="flex items-center justify-between text-xs">
        <Link
          to={user ? '/account' : '/auth'}
          className="inline-flex items-center gap-1.5 text-[#007185] hover:underline font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{user ? 'Back to Account' : 'Back to Sign In / Register'}</span>
        </Link>
        {fromRegister && user && (
          <Link to="/account" className="text-[#565959] hover:text-[#17212B] underline">
            Skip to Account Dashboard
          </Link>
        )}
      </div>

      <div className="bg-white border border-[#D5D9D9] rounded-md overflow-hidden">
        <div className="bg-[#131F2A] text-white px-6 py-5 space-y-1.5">
          <div className="flex items-center gap-2 text-[#F7C948] text-xs font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Two-Factor Email Verification</span>
          </div>
          <h1 className="font-display font-bold text-xl">
            Verify Registered Email (8-Char Encoded 2FA)
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Confirm any registered NileCart email address by sending an 8-character encoded code containing numeric digits and special characters.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3 rounded bg-red-50 border border-[#B12704] text-xs text-[#B12704] space-y-1.5"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
              {unregisteredError && (
                <div className="pl-6">
                  <Link
                    to="/auth?tab=register"
                    className="font-semibold underline text-[#17212B] hover:text-[#007185]"
                  >
                    Create a customer account with this email →
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Verified Success State */}
          {verifiedEmail ? (
            <div className="p-5 rounded-md border border-[#067D62] bg-emerald-50/70 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#067D62] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <h2 className="font-display font-bold text-base text-[#17212B]">
                    Email Verified via 2FA
                  </h2>
                  <p className="text-xs text-[#565959]">
                    The registered email <strong className="text-[#17212B]">{verifiedEmail}</strong> passed the 8-character encoded 2FA verification check.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {user ? (
                  <Link
                    to="/account"
                    className="px-4 py-2 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] text-xs font-bold rounded-md"
                  >
                    Continue to My Account
                  </Link>
                ) : (
                  <Link
                    to="/auth"
                    className="px-4 py-2 bg-[#F7C948] hover:bg-[#E8B72E] text-[#17212B] text-xs font-bold rounded-md"
                  >
                    Sign In with Password
                  </Link>
                )}
                <button
                  type="button"
                  onClick={resetFlow}
                  className="px-4 py-2 border border-[#D5D9D9] bg-white hover:bg-slate-50 text-xs font-semibold text-[#17212B] rounded-md"
                >
                  Check Another Email
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Step 1: Enter Registered Email */}
              <form onSubmit={handleSendCode} className="space-y-3">
                <div>
                  <label htmlFor="twofa-email" className="block text-xs font-semibold text-[#17212B] mb-1">
                    Registered Email Address *
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Mail
                        className="w-4 h-4 text-[#565959] absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="twofa-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="registered-user@example.com"
                        className="w-full pl-9 pr-3 py-2 text-sm border border-[#D5D9D9] rounded-md"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={sending || (Boolean(challenge) && cooldownLeft > 0)}
                      className="px-4 py-2 bg-[#F7C948] hover:bg-[#E8B72E] disabled:opacity-50 text-[#17212B] font-bold text-xs rounded-md whitespace-nowrap transition-colors"
                    >
                      {sending
                        ? 'Sending Code...'
                        : challenge
                          ? cooldownLeft > 0
                            ? `Resend (${cooldownLeft}s)`
                            : 'Resend 2FA Code'
                          : 'Send 2FA Code'}
                    </button>
                  </div>
                  <p className="text-[11px] text-[#565959] mt-1">
                    Only registered accounts receive an 8-character encoded code (digits + special characters).
                  </p>
                </div>
              </form>

              {/* Preview Email Dispatch Box (only when external email key is not configured) */}
              {challenge?.deliveryChannel === 'preview_inbox' && challenge.previewEmail && (
                <div
                  aria-label="Preview email inbox"
                  className="bg-[#F8FAFC] border border-[#D5D9D9] rounded-md p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#EAEDED] pb-2">
                    <span className="text-xs font-bold text-[#17212B]">
                      Dispatched Email Preview (Demo Inbox)
                    </span>
                    <span className="text-[11px] font-mono text-[#067D62]">
                      Expires in {formatCountdown(expiryLeftMs)}
                    </span>
                  </div>
                  <div className="text-xs text-[#565959] space-y-1">
                    <div>
                      <span className="font-semibold text-[#17212B]">To:</span> {challenge.previewEmail.to}
                    </div>
                    <div>
                      <span className="font-semibold text-[#17212B]">Subject:</span> {challenge.previewEmail.subject}
                    </div>
                    <div className="break-all">
                      <span className="font-semibold text-[#17212B]">Encoded Challenge:</span>{' '}
                      <span className="font-mono text-[11px]">{challenge.previewEmail.encodedEnvelope}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#D5D9D9] rounded px-3 py-2.5">
                    <div>
                      <div className="text-[11px] text-[#565959]">8-Character 2FA Code</div>
                      <div
                        data-testid="preview-2fa-code"
                        className="font-mono text-lg font-bold tracking-[0.18em] text-[#17212B] select-all"
                      >
                        {challenge.previewEmail.code}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPreviewCode}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D5D9D9] hover:bg-slate-50 text-xs font-semibold text-[#17212B] rounded"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#067D62]" aria-hidden="true" />
                          <span>Copied &amp; Filled</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Use Code</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {challenge?.deliveryChannel === 'email' && (
                <div className="p-3 rounded bg-emerald-50 border border-[#067D62] text-xs text-[#17212B] flex items-center justify-between gap-2">
                  <span>
                    8-character encoded verification email sent to <strong>{challenge.maskedEmail}</strong>.
                  </span>
                  <span className="font-mono text-[#067D62]">{formatCountdown(expiryLeftMs)}</span>
                </div>
              )}

              {/* Step 2: Verify 8-Character Encoded Code */}
              {challenge && (
                <form onSubmit={handleVerifyCode} className="pt-3 border-t border-[#EAEDED] space-y-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="twofa-code" className="text-xs font-semibold text-[#17212B]">
                      Enter 8-Character Encoded Code *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCode((s) => !s)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#007185] hover:underline font-medium"
                    >
                      {showCode ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hide characters</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Show characters</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* 8-slot visualizer */}
                  <div className="grid grid-cols-8 gap-1.5" aria-hidden="true">
                    {Array.from({ length: TWO_FACTOR_CODE_LENGTH }).map((_, idx) => {
                      const ch = code[idx] || '';
                      return (
                        <div
                          key={idx}
                          className={`h-10 rounded border flex items-center justify-center font-mono text-base font-bold ${
                            ch
                              ? 'border-[#131F2A] bg-slate-50 text-[#17212B]'
                              : 'border-[#D5D9D9] bg-white text-slate-300'
                          }`}
                        >
                          {ch ? (showCode ? ch : '•') : '·'}
                        </div>
                      );
                    })}
                  </div>

                  <input
                    id="twofa-code"
                    type={showCode ? 'text' : 'password'}
                    required
                    maxLength={TWO_FACTOR_CODE_LENGTH}
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))}
                    placeholder="e.g. 4@9#7!2$"
                    className="w-full px-3 py-2 text-sm font-mono tracking-[0.2em] border border-[#D5D9D9] rounded-md"
                  />

                  {/* Live Format Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div
                      className={`px-2.5 py-1.5 rounded border ${
                        codeValidation.lengthOk
                          ? 'border-[#067D62] bg-emerald-50 text-[#067D62] font-semibold'
                          : 'border-[#EAEDED] bg-[#F8FAFC] text-[#565959]'
                      }`}
                    >
                      {codeValidation.lengthOk ? '✓' : '○'} 8 characters ({code.length}/8)
                    </div>
                    <div
                      className={`px-2.5 py-1.5 rounded border ${
                        codeValidation.hasDigit
                          ? 'border-[#067D62] bg-emerald-50 text-[#067D62] font-semibold'
                          : 'border-[#EAEDED] bg-[#F8FAFC] text-[#565959]'
                      }`}
                    >
                      {codeValidation.hasDigit ? '✓' : '○'} Numeric digits (0-9)
                    </div>
                    <div
                      className={`px-2.5 py-1.5 rounded border ${
                        codeValidation.hasSpecial
                          ? 'border-[#067D62] bg-emerald-50 text-[#067D62] font-semibold'
                          : 'border-[#EAEDED] bg-[#F8FAFC] text-[#565959]'
                      }`}
                    >
                      {codeValidation.hasSpecial ? '✓' : '○'} Special chars (!@#$%...)
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={verifying || !codeValidation.valid}
                      className="flex-1 py-2.5 px-4 bg-[#F7C948] hover:bg-[#E8B72E] disabled:opacity-50 text-[#17212B] font-bold text-sm rounded-md flex items-center justify-center gap-2 transition-colors"
                    >
                      <KeyRound className="w-4 h-4" aria-hidden="true" />
                      <span>{verifying ? 'Verifying...' : 'Verify 2FA Code'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendCode()}
                      disabled={sending || cooldownLeft > 0}
                      className="px-3.5 py-2.5 border border-[#D5D9D9] hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-[#17212B] rounded-md inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{cooldownLeft > 0 ? `${cooldownLeft}s` : 'New Code'}</span>
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
