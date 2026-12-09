'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from '../utils/navigation';
import { ArrowLeft, Palette, LogIn, UserPlus, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const CreatorLogin: React.FC = () => {
  const navigate = useNavigate();
  const {
    login,
    register,
    lookupForgotPasswordHint,
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPassword,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [forgotStep, setForgotStep] = useState<null | 'request' | 'verify' | 'reset'>(null);

  // Sign In Form States
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Sign Up Form States
  const [signupName, setSignupName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  // Forgot Password Form States
  const [resetUsername, setResetUsername] = useState('');
  const [maskedEmailHint, setMaskedEmailHint] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const clearOtpDigits = () => setOtpDigits(['', '', '', '', '', '']);

  const handleOtpDigitChange = (index: number, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, '');
    if (digits.length === 0) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (digits.length === 1) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = digits;
        return next;
      });
      if (index < 5) {
        otpInputRefs.current[index + 1]?.focus();
      }
      return;
    }

    if (digits.length === 2 && otpDigits[index].length === 1) {
      const nextDigit = digits[0] === otpDigits[index] ? digits[1] : digits[0];
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = nextDigit;
        return next;
      });
      if (index < 5) {
        otpInputRefs.current[index + 1]?.focus();
      }
      return;
    }

    const startIdx = digits.length === 6 ? 0 : index;
    const spread = digits.slice(0, 6 - startIdx).split('');
    setOtpDigits((prev) => {
      const next = [...prev];
      spread.forEach((d, offset) => {
        next[startIdx + offset] = d;
      });
      return next;
    });
    const focusIdx = Math.min(5, startIdx + spread.length - 1);
    otpInputRefs.current[focusIdx]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      e.preventDefault();
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index - 1] = '';
        return next;
      });
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const startIdx = pasted.length === 6 ? 0 : index;
    const chars = pasted.slice(0, 6 - startIdx).split('');
    setOtpDigits((prev) => {
      const next = [...prev];
      chars.forEach((ch, offset) => {
        next[startIdx + offset] = ch;
      });
      return next;
    });
    const focusIdx = pasted.length === 6 ? 5 : Math.min(5, startIdx + chars.length);
    otpInputRefs.current[focusIdx]?.focus();
  };

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await login(identifier, password);
      if (res.success) {
        setSuccessMessage('Authentication successful!');
        setTimeout(() => {
          if (res.role === 'Admin') {
            navigate('/admin-dashboard');
          } else {
            navigate('/creator-dashboard');
          }
        }, 500);
      } else {
        setErrorMessage(res.error || 'Invalid username or password.');
      }
    } catch {
      setErrorMessage('An error occurred while contacting the authentication server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await register(
        signupEmail,
        signupPassword,
        signupName,
        signupUsername || undefined
      );
      if (res.success) {
        setSuccessMessage('Registration successful! Please sign in with your newly created account.');
        const registeredIdentifier = signupUsername.trim() || signupEmail.trim();
        setTimeout(() => {
          setIdentifier(registeredIdentifier);
          setPassword('');
          setActiveTab('signin');
          setSignupPassword('');
        }, 1000);
      } else {
        setErrorMessage(res.error || 'Registration failed.');
      }
    } catch {
      setErrorMessage('An error occurred during registration.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPasswordClick = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmed = identifier.trim();
    if (!trimmed) {
      setResetUsername('');
      setMaskedEmailHint(null);
      setResetEmail('');
      setForgotStep('request');
      return;
    }

    if (trimmed.includes('@')) {
      setResetUsername('');
      setMaskedEmailHint(null);
      setResetEmail(trimmed);
      setIsLoading(true);
      try {
        const res = await requestPasswordReset(trimmed);
        if (res.success) {
          clearOtpDigits();
          setResetToken('');
          setForgotStep('verify');
          setResendCooldown(60);
          setSuccessMessage(
            res.message ||
              `OTP code has been sent to ${trimmed}. Please kindly check your inbox or spam mail to receive the OTP code.`
          );
        } else {
          setErrorMessage(res.error || 'Failed to send OTP code.');
          setForgotStep('request');
        }
      } catch {
        setErrorMessage('An error occurred while requesting an OTP code.');
        setForgotStep('request');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);
    try {
      const res = await lookupForgotPasswordHint(trimmed);
      if (res.success && res.maskedEmail) {
        setResetUsername(trimmed.toLowerCase());
        setMaskedEmailHint(res.maskedEmail);
        setResetEmail('');
        setForgotStep('request');
      } else {
        setErrorMessage(res.error || 'Username not found.');
      }
    } catch {
      setErrorMessage('An error occurred while looking up your username.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      const res = await requestPasswordReset(resetEmail, resetUsername || undefined);
      if (res.success) {
        clearOtpDigits();
        setResetToken('');
        setForgotStep('verify');
        setResendCooldown(60);
        setSuccessMessage(
          res.message ||
            `OTP code has been sent to ${resetEmail.trim()}. Please kindly check your inbox or spam mail to receive the OTP code.`
        );
      } else {
        setErrorMessage(res.error || 'Failed to send OTP code.');
      }
    } catch {
      setErrorMessage('An error occurred while requesting an OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6 || otpDigits.some((d) => !/^\d$/.test(d))) {
      setErrorMessage('Please enter the complete 6-digit OTP code.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyPasswordResetOtp(resetEmail, otpCode);
      if (res.success && res.resetToken) {
        setResetToken(res.resetToken);
        setForgotStep('reset');
        setSuccessMessage(res.message || 'OTP code verified! Please enter your new password.');
      } else {
        setErrorMessage(res.error || 'The OTP code is wrong. Please try again.');
        clearOtpDigits();
        setTimeout(() => otpInputRefs.current[0]?.focus(), 0);
      }
    } catch {
      setErrorMessage('An error occurred while verifying the OTP code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!resetToken) {
      setErrorMessage('Reset session is invalid or expired. Please verify your OTP again.');
      setForgotStep('verify');
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await resetPassword(resetEmail, resetToken, resetNewPassword);
      if (res.success) {
        const cleanEmail = resetEmail.trim();
        setForgotStep(null);
        setActiveTab('signin');
        setIdentifier(cleanEmail);
        setPassword('');
        setResetUsername('');
        setMaskedEmailHint(null);
        setResetToken('');
        clearOtpDigits();
        setResetNewPassword('');
        setResetConfirmPassword('');
        setResendCooldown(0);
        setSuccessMessage(
          res.message || 'Password reset successful! Please sign in with your new password.'
        );
      } else {
        setErrorMessage(res.error || 'Failed to reset password.');
      }
    } catch {
      setErrorMessage('An error occurred while resetting your password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFFEB] text-[#4B2E1F] font-sans flex flex-col justify-between py-6 sm:py-10 px-4 sm:px-6">
      {/* Top Bar */}
      <div className="mx-auto w-full max-w-md flex items-center justify-between mb-4 sm:mb-6">
        <button
          onClick={() => navigate('/')}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DEE6BD] bg-[#FDFFEB] text-[#4B2E1F] transition-colors hover:bg-[#DEE6BD] cursor-pointer shadow-xs"
          aria-label="Back to Home"
          title="Back"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>

        <div className="text-2xl font-['Instrument_Serif',serif] font-normal tracking-tight text-[#4B2E1F]">
          Pop<span className="text-[#F4B8A5]">@</span><span className="text-[#4B2E1F] italic">Pic!</span>
        </div>
      </div>

      {/* Main Card */}
      <div className="mx-auto w-full max-w-md rounded-xl bg-white p-5 sm:p-7 md:p-8 shadow-xs border border-[#DEE6BD]">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#4B2E1F] text-[#FDFFEB] mb-3 shadow-xs">
            <Palette className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-serif font-normal text-[#4B2E1F]">
            {forgotStep !== null
              ? 'Reset Password'
              : activeTab === 'signin'
                ? 'Creator Sign In'
                : 'Creator Sign Up'}
          </h1>
          <p className="text-xs text-[#4B2E1F]/70 mt-0.5">
            {forgotStep !== null
              ? 'Recover your account using an email OTP code'
              : activeTab === 'signin'
                ? 'Manage and upload your frame creations'
                : 'Join to design and publish aesthetic frames'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-lg bg-[#FDFFEB] border border-[#DEE6BD] p-0.5 mb-5">
          <button
            type="button"
            onClick={() => {
              setForgotStep(null);
              setResetUsername('');
              setMaskedEmailHint(null);
              setResetToken('');
              setActiveTab('signin');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${forgotStep === null && activeTab === 'signin'
                ? 'bg-[#4B2E1F] text-[#FDFFEB] shadow-xs'
                : 'text-[#4B2E1F]/70 hover:text-[#4B2E1F]'
              }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setForgotStep(null);
              setResetUsername('');
              setMaskedEmailHint(null);
              setResetToken('');
              setActiveTab('signup');
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold transition-all cursor-pointer ${forgotStep === null && activeTab === 'signup'
                ? 'bg-[#4B2E1F] text-[#FDFFEB] shadow-xs'
                : 'text-[#4B2E1F]/70 hover:text-[#4B2E1F]'
              }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Sign Up</span>
          </button>
        </div>

        {/* Alerts */}
        {errorMessage && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700 border border-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-xs font-medium text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* FORM CONTENT */}
        {forgotStep === 'request' ? (
          <form onSubmit={handleRequestOtp} className="space-y-3.5">
            {resetUsername && maskedEmailHint && (
              <div className="rounded-lg bg-[#FDFFEB] px-3.5 py-2.5 text-xs text-[#4B2E1F]/80 border border-[#DEE6BD]">
                <p>
                  Verify the registered email <strong className="text-[#4B2E1F]">{maskedEmailHint}</strong>
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                Registered Email
              </label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#4B2E1F] hover:bg-[#3D2418] py-2.5 text-xs font-semibold text-[#FDFFEB] shadow-xs disabled:opacity-50 transition-colors cursor-pointer mt-2"
            >
              <span>
                {resetUsername
                  ? isLoading
                    ? 'Verifying & Sending OTP...'
                    : 'Verify Email & Send OTP'
                  : isLoading
                    ? 'Sending OTP...'
                    : 'Send OTP Code'}
              </span>
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setForgotStep(null);
                  setResetUsername('');
                  setMaskedEmailHint(null);
                  setResetToken('');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="text-[11px] font-semibold text-[#4B2E1F]/70 hover:text-[#4B2E1F] underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : forgotStep === 'verify' ? (
          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1.5">
                OTP Code
              </label>
              <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={6}
                    aria-label={`OTP digit ${idx + 1}`}
                    value={digit}
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={(e) => handleOtpPaste(idx, e)}
                    className="h-11 sm:h-12 w-full rounded-lg border border-[#DEE6BD] bg-white text-center text-base sm:text-lg font-semibold text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#4B2E1F] hover:bg-[#3D2418] py-2.5 text-xs font-semibold text-[#FDFFEB] shadow-xs disabled:opacity-50 transition-colors cursor-pointer mt-2"
            >
              <span>{isLoading ? 'Verifying OTP...' : 'Verify OTP'}</span>
            </button>

            <div className="pt-2 flex items-center justify-between text-[11px]">
              <button
                type="button"
                disabled={isLoading || resendCooldown > 0}
                onClick={() => void handleRequestOtp()}
                className="font-semibold text-[#4B2E1F] hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
              >
                {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : 'Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgotStep(null);
                  setResetUsername('');
                  setMaskedEmailHint(null);
                  setResetToken('');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="font-semibold text-[#4B2E1F]/70 hover:text-[#4B2E1F] underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : forgotStep === 'reset' ? (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                value={resetNewPassword}
                onChange={(e) => setResetNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={resetConfirmPassword}
                onChange={(e) => setResetConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#4B2E1F] hover:bg-[#3D2418] py-2.5 text-xs font-semibold text-[#FDFFEB] shadow-xs disabled:opacity-50 transition-colors cursor-pointer mt-2"
            >
              <span>{isLoading ? 'Resetting Password...' : 'Reset Password'}</span>
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setForgotStep(null);
                  setResetUsername('');
                  setMaskedEmailHint(null);
                  setResetToken('');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className="text-[11px] font-semibold text-[#4B2E1F]/70 hover:text-[#4B2E1F] underline cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : activeTab === 'signin' ? (
          <form onSubmit={handleSignIn} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter username or email"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-[#4B2E1F]">
                  Password
                </label>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleForgotPasswordClick()}
                  className="text-[11px] font-semibold text-[#4B2E1F]/80 hover:text-[#4B2E1F] underline cursor-pointer disabled:opacity-50"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#4B2E1F] hover:bg-[#3D2418] py-2.5 text-xs font-semibold text-[#FDFFEB] shadow-xs disabled:opacity-50 transition-colors cursor-pointer mt-2"
            >
              <LogIn className="h-4 w-4" />
              <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>
        ) : (
          /* SIGN UP FORM */
          <form onSubmit={handleSignUp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                Full Name / Studio Name
              </label>
              <input
                type="text"
                required
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                placeholder="e.g. Luna Art Studio"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                Username
              </label>
              <input
                type="text"
                required
                value={signupUsername}
                onChange={(e) => setSignupUsername(e.target.value)}
                placeholder="e.g. lunastudio"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B2E1F] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-[#DEE6BD] bg-white px-3.5 py-2.5 text-xs text-[#4B2E1F] focus:border-[#4B2E1F] focus:ring-1 focus:ring-[#4B2E1F] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#4B2E1F] hover:bg-[#3D2418] py-2.5 text-xs font-semibold text-[#FDFFEB] shadow-xs disabled:opacity-50 transition-colors cursor-pointer mt-2"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isLoading ? 'Registering...' : 'Create Creator Account'}</span>
            </button>
          </form>
        )}
      </div>

      {/* Footer copyright */}
      <div className="mx-auto text-center text-[11px] text-[#4B2E1F]/60 mt-6">
        © 2026 Pop@Pic! Photobooth
      </div>
    </div>
  );
};
