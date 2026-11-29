import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  DEFAULT_ADMIN_EMAIL,
  adminForgotPasswordSchema,
  adminGoogleResetPasswordSchema,
  adminLoginSchema,
  adminResetPasswordSchema,
  adminSetupSchema,
  adminUpdateCredentialsSchema,
} from './src/utils/adminAuthPolicy.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Ephemeral HMAC-SHA256 signing secret (in-memory fallback if env secret is unset)
const SESSION_SIGNING_SECRET =
  (process.env.ADMIN_SESSION_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes single-use token TTL
const MAX_RESET_REQUESTS_PER_WINDOW = 3;
const MAX_RESET_TOKEN_GUESSES = 5;
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface ClaimedAdminCredential {
  email: string;
  passwordHash: string;
  salt: string;
  updatedAt: string;
}

interface PendingPasswordReset {
  email: string;
  tokenHash: string;
  expiresAt: number;
  attempts: number;
}

interface SessionPayload {
  sub: string;
  role: 'super_admin';
  ver: number;
  jti: string;
  iat: number;
  exp: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

let claimedCredential: ClaimedAdminCredential | null = null;
let pendingPasswordReset: PendingPasswordReset | null = null;
let tokenVersion = 1;
const revokedJtis = new Set<string>();
const failedAttemptsByKey = new Map<string, RateLimitEntry>();

let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

function readFirebaseProjectId(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
    return (parsed.projectId || '').trim();
  } catch {
    return '';
  }
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedGoogleCerts && cachedGoogleCerts.expiresAt > now) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error('Unable to fetch Google token verification certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSeconds = maxAgeMatch ? Math.min(86400, Math.max(60, Number(maxAgeMatch[1]))) : 3600;
  cachedGoogleCerts = { certs, expiresAt: now + ttlSeconds * 1000 };
  return certs;
}

async function verifyFirebaseIdToken(
  rawJwt: string
): Promise<{ email: string; emailVerified: boolean; sub: string } | null> {
  const projectId = readFirebaseProjectId();
  if (!projectId) return null;

  const parts = rawJwt.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;

  const certs = await fetchGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureOk = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
  if (!signatureOk) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (
    payload.aud !== projectId ||
    payload.iss !== expectedIssuer ||
    typeof payload.sub !== 'string' ||
    payload.sub.trim().length === 0 ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300 ||
    typeof payload.email !== 'string' ||
    payload.email_verified !== true
  ) {
    return null;
  }

  return {
    email: payload.email.trim().toLowerCase(),
    emailVerified: true,
    sub: payload.sub,
  };
}

function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

async function dispatchResetTokenEmail(recipientEmail: string, resetToken: string): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return false;
  const fromEmail =
    (process.env.ADMIN_RESET_FROM_EMAIL || '').trim() ||
    'TiyaSo Security <onboarding@resend.dev>';

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipientEmail],
        subject: 'TiyaSo Admin Console — Password Reset Verification Token',
        text: [
          'A password reset was requested for your TiyaSo Advisory Consultation Super Admin account.',
          '',
          `Single-Use Verification Token: ${resetToken}`,
          '',
          'This token expires in 15 minutes and can only be used once.',
          'Return to /admin, open "Forgot password?" -> "Enter Reset Token", paste the token above, and choose a strong new password.',
          '',
          'If you did not request this reset, you can safely ignore this message.',
        ].join('\n'),
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

function getEnvAdminConfig(): { email: string; password: string } | null {
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  if (!password) return null;
  const email = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
  return { email, password };
}

function getAuthMode(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvAdminConfig()) return 'env';
  if (claimedCredential) return 'claimed';
  return 'unclaimed';
}

function getActiveAdminEmail(): string {
  const envCfg = getEnvAdminConfig();
  if (envCfg) return envCfg.email;
  if (claimedCredential) return claimedCredential.email;
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto
    .scryptSync(password, saltHex, 64, { N: 16384, r: 8, p: 1 })
    .toString('hex');
}

function constantTimeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyPasswordAgainstActiveCredential(
  emailInput: string,
  passwordInput: string
): boolean {
  const normalizedEmail = emailInput.trim().toLowerCase();
  const envCfg = getEnvAdminConfig();

  // Configured process.env passcode always takes precedence over any claimed fallback hash
  if (envCfg) {
    const emailOk = constantTimeCompareStrings(normalizedEmail, envCfg.email);
    const passOk = constantTimeCompareStrings(passwordInput, envCfg.password);
    return emailOk && passOk;
  }

  if (!claimedCredential) return false;
  const emailOk = constantTimeCompareStrings(normalizedEmail, claimedCredential.email);
  const derivedHex = hashPasswordScrypt(passwordInput, claimedCredential.salt);
  const derivedBuf = Buffer.from(derivedHex, 'hex');
  const storedBuf = Buffer.from(claimedCredential.passwordHash, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  const passOk = crypto.timingSafeEqual(derivedBuf, storedBuf);
  return emailOk && passOk;
}

function signSessionToken(email: string): { token: string; expiresAt: string } {
  const now = Date.now();
  const exp = now + SESSION_TTL_MS;
  const payload: SessionPayload = {
    sub: email.trim().toLowerCase(),
    role: 'super_admin',
    ver: tokenVersion,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

function verifySessionToken(rawToken: string): SessionPayload | null {
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      !decoded ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.exp !== 'number' ||
      typeof decoded.ver !== 'number' ||
      typeof decoded.jti !== 'string'
    ) {
      return null;
    }
    if (Date.now() > decoded.exp) return null;
    if (decoded.ver !== tokenVersion) return null;
    if (revokedJtis.has(decoded.jti)) return null;
    return decoded;
  } catch {
    return null;
  }
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0]
      : req.socket.remoteAddress || 'local';
  return rawIp.trim();
}

function checkRateLimit(
  key: string,
  maxAttempts = MAX_FAILED_ATTEMPTS
): { blocked: boolean; retryAfterSeconds: number } {
  const entry = failedAttemptsByKey.get(key);
  if (!entry) return { blocked: false, retryAfterSeconds: 0 };
  if (Date.now() > entry.resetAt) {
    failedAttemptsByKey.delete(key);
    return { blocked: false, retryAfterSeconds: 0 };
  }
  if (entry.count >= maxAttempts) {
    return {
      blocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 1000)),
    };
  }
  return { blocked: false, retryAfterSeconds: 0 };
}

function recordFailedAttempt(key: string, maxAttempts = MAX_FAILED_ATTEMPTS): number {
  const now = Date.now();
  const existing = failedAttemptsByKey.get(key);
  if (!existing || now > existing.resetAt) {
    failedAttemptsByKey.set(key, { count: 1, resetAt: now + LOCKOUT_WINDOW_MS });
    return Math.max(0, maxAttempts - 1);
  }
  existing.count += 1;
  failedAttemptsByKey.set(key, existing);
  return Math.max(0, maxAttempts - existing.count);
}

function clearFailedAttempts(key: string): void {
  failedAttemptsByKey.delete(key);
}

interface AuthenticatedRequest extends Request {
  adminSession?: SessionPayload;
}

function requireAdminBearer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminSession = session;
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Harden all admin auth API responses
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // 1. Check whether admin credentials are configured via env, claimed, or awaiting first-run setup
  app.get('/api/admin/auth/status', (_req, res) => {
    const mode = getAuthMode();
    res.json({
      mode,
      configured: mode !== 'unclaimed',
      defaultEmail: getActiveAdminEmail(),
      canRotateInApp: mode !== 'env',
      updatedAt: claimedCredential?.updatedAt ?? null,
    });
  });

  // 2. One-time first-run admin credential claim (locked immediately once claimed or if ADMIN_PASSWORD env is set)
  app.post('/api/admin/auth/setup', (req, res) => {
    const mode = getAuthMode();
    if (mode !== 'unclaimed') {
      res.status(409).json({
        error:
          'Admin credentials are already configured. Sign in with your Admin ID and password.',
      });
      return;
    }

    const parsed = adminSetupSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        error: firstIssue?.message || 'Invalid admin setup details.',
        field: String(firstIssue?.path[0] ?? 'form'),
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPasswordScrypt(parsed.data.password, salt);
    claimedCredential = {
      email: parsed.data.email,
      passwordHash,
      salt,
      updatedAt: new Date().toISOString(),
    };

    const { token, expiresAt } = signSessionToken(claimedCredential.email);
    res.status(201).json({
      token,
      email: claimedCredential.email,
      role: 'super_admin',
      expiresAt,
      mode: 'claimed',
      canRotateInApp: true,
    });
  });

  // 3. Sign in with Admin ID (email) + Password
  app.post('/api/admin/auth/login', (req, res) => {
    const mode = getAuthMode();
    if (mode === 'unclaimed') {
      res.status(409).json({
        error: 'Admin password has not been activated yet. Complete initial setup first.',
      });
      return;
    }

    const clientKey = getClientKey(req);
    const rate = checkRateLimit(clientKey);
    if (rate.blocked) {
      res.status(429).json({
        error: `Too many failed sign-in attempts. Please wait ${Math.ceil(
          rate.retryAfterSeconds / 60
        )} minute(s) before trying again.`,
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Enter a valid Admin ID and password.',
      });
      return;
    }

    const valid = verifyPasswordAgainstActiveCredential(
      parsed.data.email,
      parsed.data.password
    );
    if (!valid) {
      const remaining = recordFailedAttempt(clientKey);
      res.status(401).json({
        error:
          remaining > 0
            ? `Invalid Admin ID or password. ${remaining} attempt(s) remaining before temporary lockout.`
            : 'Invalid Admin ID or password. Account sign-in temporarily locked for 15 minutes.',
      });
      return;
    }

    clearFailedAttempts(clientKey);
    const activeEmail = getActiveAdminEmail();
    const { token, expiresAt } = signSessionToken(activeEmail);
    res.json({
      token,
      email: activeEmail,
      role: 'super_admin',
      expiresAt,
      mode,
      canRotateInApp: mode !== 'env',
    });
  });

  // 4. Verify current Bearer session
  app.get('/api/admin/auth/me', requireAdminBearer, (req: AuthenticatedRequest, res) => {
    const session = req.adminSession!;
    const mode = getAuthMode();
    res.json({
      authenticated: true,
      email: session.sub,
      role: session.role,
      expiresAt: new Date(session.exp).toISOString(),
      mode,
      canRotateInApp: mode !== 'env',
    });
  });

  // 5. Sign out current session or revoke all active admin sessions
  app.post(
    '/api/admin/auth/logout',
    requireAdminBearer,
    (req: AuthenticatedRequest, res) => {
      const session = req.adminSession!;
      const allSessions = Boolean(req.body?.allSessions);
      if (allSessions) {
        tokenVersion += 1;
        revokedJtis.clear();
      } else {
        revokedJtis.add(session.jti);
      }
      res.json({ ok: true, allSessionsRevoked: allSessions });
    }
  );

  // 6. Change Admin Login ID (Email) and/or Password (requires active Bearer session + current password)
  app.post(
    '/api/admin/auth/update-credentials',
    requireAdminBearer,
    (req: AuthenticatedRequest, res) => {
      const session = req.adminSession!;
      const mode = getAuthMode();

      if (mode === 'env') {
        res.status(400).json({
          error:
            'Admin credentials are currently locked to environment secrets (ADMIN_EMAIL / ADMIN_PASSWORD). Update them in Settings -> Secrets and restart to rotate.',
        });
        return;
      }

      const clientKey = `rotate:${getClientKey(req)}`;
      const rate = checkRateLimit(clientKey);
      if (rate.blocked) {
        res.status(429).json({
          error: `Too many failed password verifications. Try again in ${Math.ceil(
            rate.retryAfterSeconds / 60
          )} minute(s).`,
        });
        return;
      }

      const parsed = adminUpdateCredentialsSchema.safeParse(req.body);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        res.status(400).json({
          error: firstIssue?.message || 'Invalid credential update request.',
          field: String(firstIssue?.path[0] ?? 'form'),
        });
        return;
      }

      const currentOk = verifyPasswordAgainstActiveCredential(
        session.sub,
        parsed.data.currentPassword
      );
      if (!currentOk) {
        recordFailedAttempt(clientKey);
        res.status(401).json({
          error: 'Current password is incorrect.',
          field: 'currentPassword',
        });
        return;
      }

      clearFailedAttempts(clientKey);

      const nextEmail = parsed.data.newEmail?.trim().toLowerCase() || claimedCredential!.email;
      let nextSalt = claimedCredential!.salt;
      let nextHash = claimedCredential!.passwordHash;

      if (parsed.data.newPassword) {
        nextSalt = crypto.randomBytes(16).toString('hex');
        nextHash = hashPasswordScrypt(parsed.data.newPassword, nextSalt);
      }

      claimedCredential = {
        email: nextEmail,
        passwordHash: nextHash,
        salt: nextSalt,
        updatedAt: new Date().toISOString(),
      };

      // Rotate tokenVersion so all older tokens are immediately invalidated
      tokenVersion += 1;
      revokedJtis.clear();

      const { token, expiresAt } = signSessionToken(claimedCredential.email);
      res.json({
        token,
        email: claimedCredential.email,
        role: 'super_admin',
        expiresAt,
        updatedAt: claimedCredential.updatedAt,
        emailChanged: nextEmail !== session.sub,
        passwordChanged: Boolean(parsed.data.newPassword),
      });
    }
  );

  // 7. Initiate Forgot Password flow (rate-limited + anti-enumeration uniform response)
  app.post('/api/admin/auth/forgot-password', async (req, res) => {
    const clientKey = `forgot:${getClientKey(req)}`;
    const rate = checkRateLimit(clientKey, MAX_RESET_REQUESTS_PER_WINDOW);
    if (rate.blocked) {
      res.status(429).json({
        error: `Too many password reset requests. Please wait ${Math.ceil(
          rate.retryAfterSeconds / 60
        )} minute(s) before requesting another reset.`,
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const parsed = adminForgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Enter a valid admin email address.',
      });
      return;
    }

    // Count every reset request toward the per-IP throttle to prevent email flooding
    recordFailedAttempt(clientKey, MAX_RESET_REQUESTS_PER_WINDOW);

    const activeEmail = getActiveAdminEmail();
    const emailMatches = constantTimeCompareStrings(parsed.data.email, activeEmail);
    const mode = getAuthMode();
    const emailProviderConfigured = Boolean((process.env.RESEND_API_KEY || '').trim());

    if (emailMatches && mode === 'claimed') {
      const rawToken = crypto.randomBytes(16).toString('hex');
      pendingPasswordReset = {
        email: activeEmail,
        tokenHash: hashResetToken(rawToken),
        expiresAt: Date.now() + RESET_TOKEN_TTL_MS,
        attempts: 0,
      };
      if (emailProviderConfigured) {
        await dispatchResetTokenEmail(activeEmail, rawToken);
      }
    }

    // Uniform anti-enumeration response (never reveals whether email exists or returns raw token)
    res.json({
      ok: true,
      message:
        'If that address matches the registered Super Admin email, password reset instructions have been initiated. Check your inbox and spam folder shortly.',
      emailProviderConfigured,
    });
  });

  // 8. Complete Password Reset using single-use email token (constant-time SHA-256 verification)
  app.post('/api/admin/auth/reset-password', (req, res) => {
    const clientIp = getClientKey(req);
    const rateKey = `reset:${clientIp}`;
    const rate = checkRateLimit(rateKey);
    if (rate.blocked) {
      res.status(429).json({
        error: `Too many failed reset attempts. Please wait ${Math.ceil(
          rate.retryAfterSeconds / 60
        )} minute(s) before trying again.`,
      });
      return;
    }

    const parsed = adminResetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        error: firstIssue?.message || 'Invalid password reset details.',
        field: String(firstIssue?.path[0] ?? 'form'),
      });
      return;
    }

    const mode = getAuthMode();
    if (mode === 'env') {
      res.status(400).json({
        error:
          'Admin password is managed by server environment secrets (ADMIN_PASSWORD). Update it in Settings -> Secrets and restart to change it.',
      });
      return;
    }

    if (mode !== 'claimed' || !pendingPasswordReset || !claimedCredential) {
      recordFailedAttempt(rateKey);
      res.status(400).json({ error: 'Invalid or expired password reset token.' });
      return;
    }

    if (Date.now() > pendingPasswordReset.expiresAt) {
      pendingPasswordReset = null;
      recordFailedAttempt(rateKey);
      res.status(400).json({ error: 'Password reset token has expired. Request a new reset.' });
      return;
    }

    const emailOk = constantTimeCompareStrings(parsed.data.email, pendingPasswordReset.email);
    const suppliedHashBuf = Buffer.from(hashResetToken(parsed.data.token), 'hex');
    const storedHashBuf = Buffer.from(pendingPasswordReset.tokenHash, 'hex');
    const tokenOk =
      suppliedHashBuf.length === storedHashBuf.length &&
      crypto.timingSafeEqual(suppliedHashBuf, storedHashBuf);

    if (!emailOk || !tokenOk) {
      pendingPasswordReset.attempts += 1;
      if (pendingPasswordReset.attempts >= MAX_RESET_TOKEN_GUESSES) {
        pendingPasswordReset = null;
      }
      recordFailedAttempt(rateKey);
      res.status(400).json({ error: 'Invalid or expired password reset token.' });
      return;
    }

    // Consume token immediately (strict single-use) and rotate scrypt password + session version
    pendingPasswordReset = null;
    const nextSalt = crypto.randomBytes(16).toString('hex');
    const nextHash = hashPasswordScrypt(parsed.data.newPassword, nextSalt);
    claimedCredential = {
      email: claimedCredential.email,
      passwordHash: nextHash,
      salt: nextSalt,
      updatedAt: new Date().toISOString(),
    };
    tokenVersion += 1;
    revokedJtis.clear();
    clearFailedAttempts(rateKey);
    clearFailedAttempts(clientIp);

    res.json({
      ok: true,
      email: claimedCredential.email,
      message: 'Admin password has been reset and all prior sessions were revoked. Sign in with your new password.',
    });
  });

  // 9. Complete Password Reset via RS256-Verified Firebase Google ID Token matching registered admin email
  app.post('/api/admin/auth/reset-password-google', async (req, res) => {
    const clientIp = getClientKey(req);
    const rateKey = `reset:${clientIp}`;
    const rate = checkRateLimit(rateKey);
    if (rate.blocked) {
      res.status(429).json({
        error: `Too many reset attempts. Please wait ${Math.ceil(
          rate.retryAfterSeconds / 60
        )} minute(s) before trying again.`,
      });
      return;
    }

    const parsed = adminGoogleResetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({
        error: firstIssue?.message || 'Invalid password reset request.',
        field: String(firstIssue?.path[0] ?? 'form'),
      });
      return;
    }

    const mode = getAuthMode();
    if (mode === 'env') {
      res.status(400).json({
        error:
          'Admin password is locked to server environment secrets (ADMIN_PASSWORD). Update it in Settings -> Secrets and restart to rotate.',
      });
      return;
    }
    if (mode === 'unclaimed') {
      res.status(409).json({
        error: 'Admin password has not been activated yet. Complete initial setup first.',
      });
      return;
    }

    let verified: { email: string; emailVerified: boolean; sub: string } | null = null;
    try {
      verified = await verifyFirebaseIdToken(parsed.data.idToken);
    } catch {
      res.status(503).json({
        error: 'Unable to verify Google identity right now. Please try again in a moment.',
      });
      return;
    }

    const activeEmail = getActiveAdminEmail();
    if (!verified || !verified.emailVerified || !constantTimeCompareStrings(verified.email, activeEmail)) {
      recordFailedAttempt(rateKey);
      res.status(403).json({
        error:
          'Google account verification failed or does not match the registered Super Admin email.',
      });
      return;
    }

    // Verified owner of registered admin email: atomically reset password and revoke all active sessions
    pendingPasswordReset = null;
    const nextSalt = crypto.randomBytes(16).toString('hex');
    const nextHash = hashPasswordScrypt(parsed.data.newPassword, nextSalt);
    claimedCredential = {
      email: activeEmail,
      passwordHash: nextHash,
      salt: nextSalt,
      updatedAt: new Date().toISOString(),
    };
    tokenVersion += 1;
    revokedJtis.clear();
    clearFailedAttempts(rateKey);
    clearFailedAttempts(clientIp);

    res.json({
      ok: true,
      email: claimedCredential.email,
      message:
        'Password reset verified via your registered Google Admin account. Sign in with your new password.',
    });
  });

  // Mount Vite middleware in development or serve static build in production
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TiyaSo Advisory server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
