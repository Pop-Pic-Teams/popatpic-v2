import { describe, expect, it } from 'vitest';
import {
  maskEmail,
  validateForgotPasswordInput,
  validateForgotPasswordLookupInput,
  validateVerifyOtpInput,
  validateResetPasswordInput,
} from '../src/features/auth/server/validation';
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  verifyPasswordResetToken,
} from '../src/features/auth/server/reset-token';

describe('Forgot Password Validation & Reset Ticket', () => {
  describe('validateForgotPasswordInput', () => {
    it('normalizes and accepts a valid email', () => {
      const res = validateForgotPasswordInput({ email: '  User.Name@Gmail.com  ' });
      expect(res).toEqual({ ok: true, data: { email: 'user.name@gmail.com' } });
    });

    it('rejects missing or invalid email', () => {
      expect(validateForgotPasswordInput(null).ok).toBe(false);
      expect(validateForgotPasswordInput({ email: '' }).ok).toBe(false);
      expect(validateForgotPasswordInput({ email: '   ' }).ok).toBe(false);
      expect(validateForgotPasswordInput({ email: 'not-an-email' }).ok).toBe(false);
    });

    it('accepts optional normalized username and rejects invalid username format', () => {
      const res = validateForgotPasswordInput({
        email: 'frdzhra24@gmail.com',
        username: ' FirdaAzz ',
      });
      expect(res).toEqual({
        ok: true,
        data: { email: 'frdzhra24@gmail.com', username: 'firdaazz' },
      });

      expect(
        validateForgotPasswordInput({
          email: 'frdzhra24@gmail.com',
          username: 'ab',
        }).ok
      ).toBe(false);
    });
  });

  describe('validateForgotPasswordLookupInput & maskEmail', () => {
    it('masks local and domain parts while keeping first characters and TLD', () => {
      expect(maskEmail('frdzhra24@gmail.com')).toBe('f****@g****.com');
      expect(maskEmail('creator@popatpic.com')).toBe('c****@p****.com');
      expect(maskEmail('a@b.co.id')).toBe('a****@b****.id');
    });

    it('validates and normalizes username for lookup', () => {
      expect(validateForgotPasswordLookupInput({ username: '  Creator_1 ' })).toEqual({
        ok: true,
        data: { username: 'creator_1' },
      });
      expect(validateForgotPasswordLookupInput({ username: '' }).ok).toBe(false);
      expect(validateForgotPasswordLookupInput({ username: 'user@gmail.com' }).ok).toBe(false);
    });
  });

  describe('validateVerifyOtpInput', () => {
    it('accepts valid 6-digit OTP and normalizes email', () => {
      expect(
        validateVerifyOtpInput({
          email: 'Creator@PopAtPic.com',
          otp: ' 123456 ',
        })
      ).toEqual({
        ok: true,
        data: {
          email: 'creator@popatpic.com',
          otp: '123456',
        },
      });
    });

    it('rejects non-numeric, too short, or 8-digit OTP codes', () => {
      expect(validateVerifyOtpInput({ email: 'creator@popatpic.com', otp: '12ab56' }).ok).toBe(false);
      expect(validateVerifyOtpInput({ email: 'creator@popatpic.com', otp: '12345' }).ok).toBe(false);
      expect(validateVerifyOtpInput({ email: 'creator@popatpic.com', otp: '12345678' }).ok).toBe(false);
    });
  });

  describe('validateResetPasswordInput', () => {
    it('accepts valid email, resetToken, and password', () => {
      const res = validateResetPasswordInput({
        email: 'Creator@PopAtPic.com',
        resetToken: 'valid.reset-token',
        newPassword: 'newpassword123',
      });
      expect(res).toEqual({
        ok: true,
        data: {
          email: 'creator@popatpic.com',
          resetToken: 'valid.reset-token',
          newPassword: 'newpassword123',
        },
      });
    });

    it('rejects missing resetToken and short/empty/whitespace-only passwords', () => {
      expect(
        validateResetPasswordInput({
          email: 'creator@popatpic.com',
          resetToken: '',
          newPassword: 'newpassword123',
        }).ok
      ).toBe(false);

      expect(
        validateResetPasswordInput({
          email: 'creator@popatpic.com',
          resetToken: 'valid.reset-token',
          newPassword: '12345',
        }).ok
      ).toBe(false);

      expect(
        validateResetPasswordInput({
          email: 'creator@popatpic.com',
          resetToken: 'valid.reset-token',
          newPassword: '      ',
        }).ok
      ).toBe(false);
    });
  });

  describe('password reset signed single-use token', () => {
    const testSecret = 'unit-test-secret-key';

    it('verifies valid token, rejects mismatched email or tampered token, and enforces single-use', () => {
      const token = createPasswordResetToken('user-123', 'Creator@PopAtPic.com', testSecret);

      // Email mismatch is rejected
      expect(verifyPasswordResetToken(token, 'other@popatpic.com', testSecret).ok).toBe(false);

      // Tampered token is rejected
      expect(verifyPasswordResetToken(`${token}x`, 'creator@popatpic.com', testSecret).ok).toBe(false);

      // Valid email & token succeeds
      const verified = verifyPasswordResetToken(token, 'creator@popatpic.com', testSecret);
      expect(verified.ok).toBe(true);
      if (verified.ok) {
        expect(verified.userId).toBe('user-123');
        // Consuming marks it single-use
        consumePasswordResetToken(verified.jti, verified.exp);
        expect(verifyPasswordResetToken(token, 'creator@popatpic.com', testSecret).ok).toBe(false);
      }
    });
  });
});
