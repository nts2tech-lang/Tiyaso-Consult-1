import { z } from 'zod';

export const DEFAULT_ADMIN_EMAIL = 'nts2tech@gmail.com';

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Weak' | 'Fair' | 'Strong' | 'Enterprise';
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
  isValid: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 10,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const isValid =
    checks.minLength &&
    checks.hasUpper &&
    checks.hasLower &&
    checks.hasNumber &&
    checks.hasSymbol;

  let score: 0 | 1 | 2 | 3 | 4 = 0;
  let label: PasswordStrengthResult['label'] = 'Weak';

  if (password.length === 0) {
    score = 0;
    label = 'Weak';
  } else if (isValid && password.length >= 12) {
    score = 4;
    label = 'Enterprise';
  } else if (isValid) {
    score = 3;
    label = 'Strong';
  } else if (passedCount >= 3 && password.length >= 8) {
    score = 2;
    label = 'Fair';
  } else {
    score = 1;
    label = 'Weak';
  }

  return { score, label, checks, isValid };
}

const adminEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, 'Enter a valid admin email ID.')
  .max(160, 'Admin email ID cannot exceed 160 characters.')
  .email('Please enter a valid admin email address.');

export const strongAdminPasswordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters long.')
  .max(128, 'Password cannot exceed 128 characters.')
  .refine((val) => /[A-Z]/.test(val), 'Include at least one uppercase letter (A-Z).')
  .refine((val) => /[a-z]/.test(val), 'Include at least one lowercase letter (a-z).')
  .refine((val) => /\d/.test(val), 'Include at least one number (0-9).')
  .refine(
    (val) => /[^A-Za-z0-9]/.test(val),
    'Include at least one special character (e.g. @, #, $, !).'
  );

export const adminLoginSchema = z.object({
  email: adminEmailSchema,
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(128, 'Password cannot exceed 128 characters.'),
});

export const adminSetupSchema = z
  .object({
    email: adminEmailSchema,
    password: strongAdminPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const adminUpdateCredentialsSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Current password is required to verify your identity.')
      .max(128, 'Current password is too long.'),
    newEmail: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .refine(
        (val) => !val || adminEmailSchema.safeParse(val).success,
        'Please enter a valid new admin email ID.'
      ),
    newPassword: z
      .string()
      .optional()
      .refine(
        (val) => !val || strongAdminPasswordSchema.safeParse(val).success,
        'New password must be 10+ chars with uppercase, lowercase, number, and symbol.'
      ),
    confirmPassword: z.string().optional(),
  })
  .refine(
    (data) => Boolean(data.newEmail?.trim()) || Boolean(data.newPassword),
    {
      path: ['newEmail'],
      message: 'Provide a new Admin ID (email) or a new password to update.',
    }
  )
  .refine(
    (data) => !data.newPassword || data.newPassword === data.confirmPassword,
    {
      path: ['confirmPassword'],
      message: 'New password and confirmation do not match.',
    }
  );

export const adminForgotPasswordSchema = z.object({
  email: adminEmailSchema,
});

export const adminResetPasswordSchema = z
  .object({
    email: adminEmailSchema,
    token: z
      .string()
      .trim()
      .min(16, 'Enter the complete password reset token from your email.')
      .max(128, 'Password reset token is invalid.'),
    newPassword: strongAdminPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New password and confirmation do not match.',
  });

export const adminGoogleResetPasswordSchema = z
  .object({
    idToken: z
      .string()
      .trim()
      .min(20, 'Verified Google account session token is required.')
      .max(8192, 'Google verification token is invalid.'),
    newPassword: strongAdminPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New password and confirmation do not match.',
  });

export function maskAdminEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const atIdx = normalized.indexOf('@');
  if (atIdx <= 1) return '***';
  const local = normalized.slice(0, atIdx);
  const domain = normalized.slice(atIdx + 1);
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

