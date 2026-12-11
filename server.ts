import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  DEFAULT_ADMIN_EMAIL,
  adminForgotPasswordSchema,
  adminGoogleResetPasswordSchema,
  adminLoginSchema,
  adminResetPasswordSchema,
  adminSetupSchema,
  adminUpdateCredentialsSchema,
} from './src/utils/adminAuthPolicy.ts';
import { generateRobotsTxt, ROBOTS_CONFIG } from './robots.config.ts';
import { crawlAppRoutes, generateSitemapXml } from './sitemap.config.ts';
import {
  buildIndexNowPayload,
  INDEXNOW_DEFAULT_KEY,
} from './src/utils/backlinkSeo.ts';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRssFeedXml,
  renderSeoHtmlDocument,
  resolveServerCanonicalUrl,
} from './src/utils/serverSeo.ts';
import { getCachedLiveSiteConfig } from './src/utils/liveSiteConfig.ts';
import {
  computePayuRequestHash,
  computePhonePeVerifyHeader,
  inspectServerPaymentGatewayEnv,
  verifyRazorpaySignature,
} from './src/utils/paymentCrypto.ts';
import {
  getPaymentGatewayLabel,
  validateGatewayCheckoutUrl,
} from './src/utils/paymentGateways.ts';
import {
  buildDigitalDownloadEmailContent,
  isSafePublicDownloadUrl,
} from './src/utils/paymentDownloads.ts';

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

const RESEND_API_URL = 'https://api.resend.com/emails';
const RESEND_DEFAULT_FROM = 'TiyaSo Advisory <no-reply@tiyaso.com>';
const RESEND_SANDBOX_FROM = 'TiyaSo Advisory <onboarding@resend.dev>';
const MAX_LEAD_EMAILS_PER_WINDOW = 10;

const leadEmailNotificationSchema = z.object({
  template: z.enum([
    'appointment_confirmation',
    'contact_acknowledgement',
    'csr_donor_acknowledgement',
    'package_enquiry_acknowledgement',
    'newsletter_welcome',
  ]),
  referenceCode: z.string().trim().min(2).max(60),
  clientName: z.string().trim().min(2).max(120),
  clientEmail: z.string().trim().email().max(160),
  phone: z.string().trim().max(32).optional().default(''),
  vertical: z.string().trim().max(80).optional().default('general'),
  subject: z.string().trim().min(2).max(180),
  summary: z.string().trim().min(5).max(2500),
});

function escapeEmailHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getResendEmailConfig(): {
  configured: boolean;
  fromEmail: string;
  isCustomDomain: boolean;
} {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const configuredFrom = (process.env.ADMIN_RESET_FROM_EMAIL || '').trim();
  const fromEmail = configuredFrom || RESEND_DEFAULT_FROM;
  const isCustomDomain = !fromEmail.toLowerCase().includes('onboarding@resend.dev');
  return {
    configured: Boolean(apiKey),
    fromEmail,
    isCustomDomain,
  };
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  allowSandboxFallback?: boolean;
}): Promise<{ ok: boolean; id?: string; usedFallbackSender?: boolean; error?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY is not configured in server Secrets.' };
  }

  const { fromEmail, isCustomDomain } = getResendEmailConfig();

  const attemptSend = async (sender: string) => {
    const resp = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: sender,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
    });
    const body = (await resp.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      name?: string;
    };
    return { status: resp.status, ok: resp.ok, body };
  };

  try {
    const primary = await attemptSend(fromEmail);
    if (primary.ok) {
      return { ok: true, id: primary.body.id, usedFallbackSender: false };
    }

    // If custom domain DNS verification is still propagating, retry admin-bound email via Resend sandbox sender
    if (
      isCustomDomain &&
      params.allowSandboxFallback &&
      (primary.status === 403 || primary.status === 422)
    ) {
      const fallback = await attemptSend(RESEND_SANDBOX_FROM);
      if (fallback.ok) {
        return { ok: true, id: fallback.body.id, usedFallbackSender: true };
      }
      return {
        ok: false,
        error: fallback.body.message || primary.body.message || 'Resend delivery failed.',
      };
    }

    return {
      ok: false,
      error: primary.body.message || `Resend returned HTTP ${primary.status}.`,
    };
  } catch {
    return { ok: false, error: 'Unable to reach Resend API right now.' };
  }
}

function buildBrandedEmailHtml(params: {
  eyebrow: string;
  heading: string;
  bodyLines: string[];
  highlightLabel?: string;
  highlightValue?: string;
  footerNote?: string;
}): string {
  const safeEyebrow = escapeEmailHtml(params.eyebrow);
  const safeHeading = escapeEmailHtml(params.heading);
  const paragraphs = params.bodyLines
    .filter((line) => line.trim().length > 0)
    .map(
      (line) =>
        `<p style="margin:0 0 12px;color:#334155;font-size:14px;line-height:1.6;">${escapeEmailHtml(line).replace(/\n/g, '<br/>')}</p>`
    )
    .join('');

  const highlightBlock =
    params.highlightLabel && params.highlightValue
      ? `<div style="margin:18px 0;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;">
           <div style="font-size:11px;font-weight:600;color:#64748b;margin-bottom:4px;">${escapeEmailHtml(params.highlightLabel)}</div>
           <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px;font-weight:700;color:#0b2559;letter-spacing:0.04em;word-break:break-all;">${escapeEmailHtml(params.highlightValue)}</div>
         </div>`
      : '';

  const footer = escapeEmailHtml(
    params.footerNote || 'TiyaSo Advisory Consultation · Powered by Tiyaso Pvt Ltd'
  );

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#061229;padding:20px 24px;border-bottom:3px solid #c8921f;">
        <div style="font-size:11px;font-weight:600;color:#e0a82e;margin-bottom:4px;">${safeEyebrow}</div>
        <div style="font-size:18px;font-weight:700;color:#ffffff;">${safeHeading}</div>
      </div>
      <div style="padding:24px;">
        ${paragraphs}
        ${highlightBlock}
      </div>
      <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
        ${footer}
      </div>
    </div>
  </body>
</html>`;
}

async function dispatchResetTokenEmail(recipientEmail: string, resetToken: string): Promise<boolean> {
  const text = [
    'A password reset was requested for your TiyaSo Advisory Consultation Super Admin account.',
    '',
    `Single-Use Verification Token: ${resetToken}`,
    '',
    'This token expires in 15 minutes and can only be used once.',
    'Return to /admin, open "Forgot password?" -> "Enter Reset Token", paste the token above, and choose a strong new password.',
    '',
    'If you did not request this reset, you can safely ignore this message.',
  ].join('\n');

  const html = buildBrandedEmailHtml({
    eyebrow: 'TiyaSo Admin Security',
    heading: 'Password Reset Verification Token',
    bodyLines: [
      'A password reset was requested for your TiyaSo Advisory Consultation Super Admin account.',
      'This single-use verification token expires in 15 minutes. Return to /admin, open "Forgot password?" -> "Enter Reset Token", and set a strong new password.',
      'If you did not request this reset, you can safely ignore this message.',
    ],
    highlightLabel: 'Single-Use Verification Token',
    highlightValue: resetToken,
  });

  const result = await sendResendEmail({
    to: recipientEmail,
    subject: 'TiyaSo Admin Console — Password Reset Verification Token',
    text,
    html,
    allowSandboxFallback: true,
  });
  return result.ok;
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

function pruneExpiredRateLimits(now = Date.now()): void {
  if (failedAttemptsByKey.size < 500) return;
  for (const [key, entry] of failedAttemptsByKey.entries()) {
    if (now > entry.resetAt) {
      failedAttemptsByKey.delete(key);
    }
  }
}

function recordFailedAttempt(key: string, maxAttempts = MAX_FAILED_ATTEMPTS): number {
  const now = Date.now();
  pruneExpiredRateLimits(now);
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

const DOWNLOAD_EMAIL_TOKEN_TTL_MS = 60 * 60 * 1000; // 60 minutes

interface DownloadEmailTokenPayload {
  orderId: string;
  referenceCode: string;
  customerEmail: string;
  exp: number;
}

function signDownloadEmailToken(params: {
  orderId: string;
  referenceCode: string;
  customerEmail: string;
}): string {
  const payload: DownloadEmailTokenPayload = {
    orderId: params.orderId.trim(),
    referenceCode: params.referenceCode.trim(),
    customerEmail: params.customerEmail.trim().toLowerCase(),
    exp: Date.now() + DOWNLOAD_EMAIL_TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(`dl:${encoded}`)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyDownloadEmailToken(
  rawToken: string,
  expected: { orderId: string; referenceCode: string; customerEmail: string }
): boolean {
  const parts = rawToken.split('.');
  if (parts.length !== 2) return false;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(`dl:${encoded}`)
    .digest('base64url');
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as DownloadEmailTokenPayload;
    if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return false;
    }
    return (
      constantTimeCompareStrings(payload.orderId, expected.orderId.trim()) &&
      constantTimeCompareStrings(payload.referenceCode, expected.referenceCode.trim()) &&
      constantTimeCompareStrings(
        payload.customerEmail,
        expected.customerEmail.trim().toLowerCase()
      )
    );
  } catch {
    return false;
  }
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

async function requireAdminSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();

  const session = verifySessionToken(token);
  if (session) {
    req.adminSession = session;
    next();
    return;
  }

  try {
    const verified = await verifyFirebaseIdToken(token);
    const activeEmail = getActiveAdminEmail();
    if (
      verified &&
      verified.emailVerified &&
      constantTimeCompareStrings(verified.email, activeEmail)
    ) {
      req.adminSession = {
        sub: verified.email,
        role: 'super_admin',
        ver: tokenVersion,
        jti: verified.sub,
        iat: Date.now(),
        exp: Date.now() + SESSION_TTL_MS,
      };
      next();
      return;
    }
  } catch {
    // Fall through to 401 response
  }

  res.status(401).json({ error: 'Admin session expired or invalid. Please sign in again.' });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  const canonicalSiteUrl = resolveServerCanonicalUrl(
    process.env.SITE_URL || process.env.VITE_SITE_URL
  );
  const gbpProfileUrl = (process.env.VITE_GBP_PROFILE_URL || '').trim() || undefined;

  // Global security headers (keeps iframe embedding permitted for AI Studio preview)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    const rawHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
    const host = rawHost.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
    if (host === 'www.tiyaso.com') {
      res.redirect(301, `https://tiyaso.com${req.originalUrl}`);
      return;
    }
    next();
  });

  // Search Engine & AI Crawler Discovery Endpoints (always fresh in both dev & production)
  app.get('/robots.txt', (_req, res) => {
    const body = generateRobotsTxt(ROBOTS_CONFIG, { siteUrl: canonicalSiteUrl });
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(body);
  });

  app.get('/sitemap.xml', (_req, res) => {
    const xml = generateSitemapXml({
      siteUrl: canonicalSiteUrl,
      rootDir: __dirname,
    });
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  app.get('/llms.txt', async (_req, res) => {
    const liveSiteConfig = await getCachedLiveSiteConfig({ rootDir: __dirname });
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Robots-Tag', 'index, follow');
    res.send(buildLlmsTxt(canonicalSiteUrl, liveSiteConfig));
  });

  app.get('/llms-full.txt', async (_req, res) => {
    const liveSiteConfig = await getCachedLiveSiteConfig({ rootDir: __dirname });
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Robots-Tag', 'index, follow');
    res.send(buildLlmsFullTxt(canonicalSiteUrl, liveSiteConfig));
  });

  // RSS 2.0 Syndication Feed (Google Discover, Flipboard, Medium Import, AI Aggregators)
  const serveRssFeed = async (_req: Request, res: Response) => {
    const liveSiteConfig = await getCachedLiveSiteConfig({ rootDir: __dirname });
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('X-Robots-Tag', 'index, follow');
    res.send(buildRssFeedXml(canonicalSiteUrl, liveSiteConfig));
  };
  app.get('/rss.xml', serveRssFeed);
  app.get('/feed.xml', serveRssFeed);

  // IndexNow Ownership Verification Key (Instant Indexing for Bing, ChatGPT Search, Yandex & Naver)
  const indexNowKey =
    (process.env.INDEXNOW_KEY || '').trim().replace(/[^a-zA-Z0-9-]/g, '') ||
    INDEXNOW_DEFAULT_KEY;
  const serveIndexNowKey = (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(indexNowKey);
  };
  app.get(`/${indexNowKey}.txt`, serveIndexNowKey);
  app.get('/indexnow-key.txt', serveIndexNowKey);

  // Authenticated Admin IndexNow Instant-Ping Endpoint
  app.post('/api/admin/seo/indexnow-ping', requireAdminSession, async (req, res) => {
    try {
      const canonicalHost = new URL(canonicalSiteUrl).hostname.toLowerCase();
      const rawCustomUrls = Array.isArray((req.body as { urls?: unknown })?.urls)
        ? ((req.body as { urls: unknown[] }).urls.filter((u): u is string => typeof u === 'string'))
        : [];
      const customUrls = rawCustomUrls
        .filter((u) => {
          try {
            const parsed = new URL(u);
            return (
              (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
              parsed.hostname.toLowerCase() === canonicalHost
            );
          } catch {
            return false;
          }
        })
        .slice(0, 100);
      const routes = crawlAppRoutes(__dirname);
      const defaultUrls = routes.map((r) =>
        r.path === '/' ? `${canonicalSiteUrl}/` : `${canonicalSiteUrl}${r.path}`
      );
      const payload = buildIndexNowPayload(
        canonicalSiteUrl,
        customUrls.length > 0 ? customUrls : defaultUrls,
        indexNowKey
      );

      const pingResp = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify(payload),
      });

      const ok = pingResp.status === 200 || pingResp.status === 202;
      res.json({
        ok,
        status: pingResp.status,
        submittedCount: payload.urlList.length,
        host: payload.host,
        keyLocation: payload.keyLocation,
        submittedUrls: payload.urlList,
        message: ok
          ? `Successfully notified IndexNow (Bing, ChatGPT Search, Yandex) of ${payload.urlList.length} canonical URLs.`
          : `IndexNow returned HTTP ${pingResp.status}. Verify ${payload.keyLocation} is publicly reachable on ${payload.host}.`,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Unable to reach IndexNow API from this environment.',
      });
    }
  });

  // Harden all admin, payment, and notification API responses
  const applyNoStoreApiHeaders = (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  };
  app.use('/api/admin', applyNoStoreApiHeaders);
  app.use('/api/payments', applyNoStoreApiHeaders);
  app.use('/api/notifications', applyNoStoreApiHeaders);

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

    const expectedOwnerEmail = getActiveAdminEmail();
    if (!constantTimeCompareStrings(parsed.data.email, expectedOwnerEmail)) {
      res.status(403).json({
        error: `Initial Super Admin setup is restricted strictly to the authorized owner email (${expectedOwnerEmail}).`,
        field: 'email',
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

  // 10. Server-side Transactional Email Status (Admin Authenticated Only — never returns API key)
  app.get('/api/admin/email/status', requireAdminSession, (_req, res) => {
    const cfg = getResendEmailConfig();
    res.json({
      configured: cfg.configured,
      fromEmail: cfg.fromEmail,
      isCustomDomain: cfg.isCustomDomain,
      adminRecipient: getActiveAdminEmail(),
    });
  });

  // 11. Send Live Resend Test Email to Registered Super Admin (Admin Authenticated Only)
  app.post('/api/admin/email/test', requireAdminSession, async (req, res) => {
    const rateKey = `email-test:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, 5);
    if (rate.blocked) {
      res.status(429).json({
        error: `Please wait ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s) before sending another test email.`,
      });
      return;
    }
    recordFailedAttempt(rateKey, 5);

    const cfg = getResendEmailConfig();
    if (!cfg.configured) {
      res.status(400).json({
        error:
          'RESEND_API_KEY is not set yet. Add RESEND_API_KEY in AI Studio Settings -> Secrets and restart the server.',
      });
      return;
    }

    const recipient = getActiveAdminEmail();
    const sentAt = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const result = await sendResendEmail({
      to: recipient,
      subject: 'TiyaSo Advisory — Resend Email Delivery Verified',
      text: `Your Resend transactional email integration is active.\n\nRecipient: ${recipient}\nConfigured Sender: ${cfg.fromEmail}\nVerified At (IST): ${sentAt}`,
      html: buildBrandedEmailHtml({
        eyebrow: 'TiyaSo Email Diagnostics',
        heading: 'Resend Transactional Email Verified',
        bodyLines: [
          `This test confirms that your TiyaSo Advisory Consultation server can dispatch live emails via Resend.`,
          `Admin Recipient: ${recipient}`,
          `Configured Sender: ${cfg.fromEmail}`,
          `Timestamp (IST): ${sentAt}`,
        ],
      }),
      allowSandboxFallback: true,
    });

    if (!result.ok) {
      res.status(502).json({
        error: result.error || 'Resend rejected the test email. Verify your API key and domain DNS records.',
      });
      return;
    }

    res.json({
      ok: true,
      recipient,
      usedFallbackSender: Boolean(result.usedFallbackSender),
      message: result.usedFallbackSender
        ? `Test email delivered to ${recipient} using Resend sandbox sender (your custom domain DNS verification is still pending).`
        : `Test email delivered to ${recipient} from ${cfg.fromEmail}.`,
    });
  });

  // 12. Rate-Limited Server-Side Lead Email Alert & Client Acknowledgement (Resend)
  app.post('/api/notifications/lead-email', async (req, res) => {
    const rateKey = `lead-email:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, MAX_LEAD_EMAILS_PER_WINDOW);
    if (rate.blocked) {
      res.status(429).json({ ok: false, error: 'Too many notification requests.' });
      return;
    }

    const parsed = leadEmailNotificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'Invalid notification payload.' });
      return;
    }

    recordFailedAttempt(rateKey, MAX_LEAD_EMAILS_PER_WINDOW);

    const cfg = getResendEmailConfig();
    if (!cfg.configured) {
      res.json({ ok: true, dispatched: false, reason: 'email_provider_not_configured' });
      return;
    }

    const payload = parsed.data;
    const adminRecipient = getActiveAdminEmail();
    const adminSubject = `[TiyaSo Lead] ${payload.subject}`.slice(0, 180);

    const adminText = [
      `Reference: ${payload.referenceCode}`,
      `Vertical / Desk: ${payload.vertical}`,
      `Client Name: ${payload.clientName}`,
      `Client Email: ${payload.clientEmail}`,
      payload.phone ? `Phone: ${payload.phone}` : '',
      '',
      payload.summary,
    ]
      .filter(Boolean)
      .join('\n');

    const adminHtml = buildBrandedEmailHtml({
      eyebrow: `New Website Lead · ${payload.vertical}`,
      heading: payload.subject,
      bodyLines: [
        `Client: ${payload.clientName} (${payload.clientEmail})${payload.phone ? ` · ${payload.phone}` : ''}`,
        payload.summary,
      ],
      highlightLabel: 'Lead Reference Code',
      highlightValue: payload.referenceCode,
      footerNote: 'Reply directly to this email to respond to the client.',
    });

    const adminSend = await sendResendEmail({
      to: adminRecipient,
      subject: adminSubject,
      text: adminText,
      html: adminHtml,
      replyTo: payload.clientEmail,
      allowSandboxFallback: true,
    });

    // Send direct client acknowledgement automatically once custom domain DNS is verified
    let clientAckSent = false;
    if (cfg.isCustomDomain && payload.clientEmail.toLowerCase() !== adminRecipient.toLowerCase()) {
      const clientText = [
        `Dear ${payload.clientName},`,
        '',
        `Thank you for contacting TiyaSo Advisory Consultation (Reference: ${payload.referenceCode}).`,
        'Our specialist advisory desk has received your request and will respond within 1 business day.',
        '',
        'Regards,',
        'TiyaSo Advisory Consultation · Tiyaso Pvt Ltd',
      ].join('\n');

      const clientHtml = buildBrandedEmailHtml({
        eyebrow: 'TiyaSo Advisory Consultation',
        heading: 'We Have Received Your Request',
        bodyLines: [
          `Dear ${payload.clientName},`,
          'Thank you for reaching out to TiyaSo Advisory Consultation. Our specialist desk has logged your inquiry and will respond within one business day.',
        ],
        highlightLabel: 'Your Reference Code',
        highlightValue: payload.referenceCode,
      });

      const clientSend = await sendResendEmail({
        to: payload.clientEmail,
        subject: `Acknowledgement (${payload.referenceCode}) | TiyaSo Advisory`,
        text: clientText,
        html: clientHtml,
        allowSandboxFallback: false,
      });
      clientAckSent = clientSend.ok;
    }

    res.json({
      ok: true,
      dispatched: adminSend.ok,
      clientAckSent,
    });
  });

  // ---------------------------------------------------------------------------
  // Server-Side Payment Gateway Proxy & Verification Routes
  // (Razorpay, Cashfree, Paytm, PayU Money, PhonePe, Instamojo)
  // Private secrets live strictly in server process.env — never exposed to browser.
  // ---------------------------------------------------------------------------
  const paymentGatewayIdEnum = z.enum([
    'razorpay',
    'cashfree',
    'paytm',
    'payu',
    'phonepe',
    'instamojo',
  ]);

  const adminPaymentTestSchema = z.object({
    gatewayId: paymentGatewayIdEnum,
    mode: z.enum(['test', 'live']).default('test'),
  });

  const createPaymentSessionSchema = z.object({
    gatewayId: paymentGatewayIdEnum,
    mode: z.enum(['test', 'live']).default('test'),
    orderId: z.string().trim().min(3).max(128),
    referenceCode: z.string().trim().min(3).max(40),
    amountInr: z.number().finite().min(1).max(10000000),
    customerName: z.string().trim().min(2).max(120),
    customerEmail: z.string().trim().email().max(160),
    customerPhone: z.string().trim().min(7).max(24),
    productSummary: z.string().trim().min(2).max(200),
    checkoutUrl: z.string().trim().max(500).optional().default(''),
  });

  const downloadEmailItemSchema = z.object({
    title: z.string().trim().min(1).max(160),
    fileFormat: z.string().trim().min(1).max(80).default('Digital File'),
    quantity: z.number().int().min(1).max(20).default(1),
    unitPrice: z.number().finite().min(0).max(10000000).default(0),
    downloadUrl: z
      .string()
      .trim()
      .max(600)
      .optional()
      .default('')
      .refine((v) => !v || isSafePublicDownloadUrl(v), {
        message: 'Download URL must be a safe public http(s) link.',
      }),
  });

  const orderEmailDetailsSchema = z.object({
    referenceCode: z.string().trim().min(3).max(40),
    customerName: z.string().trim().min(2).max(120),
    customerEmail: z.string().trim().email().max(160),
    totalAmount: z.number().finite().min(0).max(10000000),
    paymentMethod: paymentGatewayIdEnum.optional(),
    paymentReference: z.string().trim().max(120).optional().default(''),
    items: z.array(downloadEmailItemSchema).min(1).max(25),
  });

  const safeGatewayRefPattern = /^[a-zA-Z0-9_-]{3,80}$/;

  const verifyPaymentSchema = z.object({
    gatewayId: paymentGatewayIdEnum,
    orderId: z.string().trim().min(3).max(128),
    razorpayOrderId: z.string().trim().max(120).optional(),
    razorpayPaymentId: z.string().trim().max(120).optional(),
    razorpaySignature: z.string().trim().max(256).optional(),
    cashfreeOrderId: z.string().trim().regex(safeGatewayRefPattern).optional(),
    phonepeTransactionId: z.string().trim().regex(safeGatewayRefPattern).optional(),
    instamojoPaymentId: z.string().trim().regex(safeGatewayRefPattern).optional(),
    mode: z.enum(['test', 'live']).optional().default('test'),
    orderDetails: orderEmailDetailsSchema.optional(),
  });

  const freeOrderEmailSchema = z.object({
    orderId: z.string().trim().min(3).max(128),
    orderDetails: orderEmailDetailsSchema.refine((d) => d.totalAmount === 0, {
      message: 'Free download email route is only available for ₹0 orders.',
    }),
  });

  const resendDownloadEmailSchema = z.object({
    orderId: z.string().trim().min(3).max(128),
    downloadToken: z.string().trim().min(20).max(500),
    orderDetails: orderEmailDetailsSchema,
  });

  const adminSendOrderEmailSchema = z.object({
    orderId: z.string().trim().min(3).max(128),
    orderDetails: orderEmailDetailsSchema,
  });

  async function dispatchDigitalOrderDownloadEmail(params: {
    gatewayId: string;
    paymentReference?: string;
    orderDetails: z.infer<typeof orderEmailDetailsSchema>;
  }): Promise<{ emailSent: boolean; emailMessage: string; usedFallbackSender?: boolean }> {
    const cfg = getResendEmailConfig();
    if (!cfg.configured) {
      return {
        emailSent: false,
        emailMessage:
          'Your files are unlocked on screen below. Add RESEND_API_KEY in Settings -> Secrets to also deliver download emails automatically.',
      };
    }

    const liveSiteConfig = await getCachedLiveSiteConfig({ rootDir: __dirname }).catch(
      () => undefined
    );
    const emailPayload = buildDigitalDownloadEmailContent({
      brandName: liveSiteConfig?.brandName || 'TiyaSo Advisory Consultation',
      supportEmail: liveSiteConfig?.contactEmail || getActiveAdminEmail(),
      supportPhone: liveSiteConfig?.contactPhone || '',
      customerName: params.orderDetails.customerName,
      customerEmail: params.orderDetails.customerEmail,
      referenceCode: params.orderDetails.referenceCode,
      paymentMethod: params.orderDetails.paymentMethod || params.gatewayId,
      paymentReference:
        params.paymentReference || params.orderDetails.paymentReference || '',
      totalAmount: params.orderDetails.totalAmount,
      items: params.orderDetails.items,
      shopUrl: `${canonicalSiteUrl}/shop`,
    });

    const customerSend = await sendResendEmail({
      to: params.orderDetails.customerEmail,
      subject: emailPayload.subject,
      text: emailPayload.text,
      html: emailPayload.html,
      replyTo: liveSiteConfig?.contactEmail || getActiveAdminEmail(),
      allowSandboxFallback:
        params.orderDetails.customerEmail.toLowerCase() ===
        getActiveAdminEmail().toLowerCase(),
    });

    // Notify Super Admin copy asynchronously when customer differs from admin
    const adminRecipient = getActiveAdminEmail();
    if (
      params.orderDetails.customerEmail.toLowerCase() !==
      adminRecipient.toLowerCase()
    ) {
      void sendResendEmail({
        to: adminRecipient,
        subject: `[Digital Order Paid] ${params.orderDetails.referenceCode} — ${params.orderDetails.customerName}`,
        text: `Buyer: ${params.orderDetails.customerName} (${params.orderDetails.customerEmail})\nGateway: ${getPaymentGatewayLabel(params.gatewayId)}\nPayment Ref: ${params.paymentReference || params.orderDetails.paymentReference || 'Free/Verified'}\nTotal: ₹${params.orderDetails.totalAmount}\n\n${emailPayload.text}`,
        html: emailPayload.html,
        replyTo: params.orderDetails.customerEmail,
        allowSandboxFallback: true,
      }).catch(() => undefined);
    }

    if (customerSend.ok) {
      return {
        emailSent: true,
        usedFallbackSender: customerSend.usedFallbackSender,
        emailMessage: `Download links emailed to ${params.orderDetails.customerEmail}.`,
      };
    }

    return {
      emailSent: false,
      emailMessage:
        customerSend.error ||
        `Files are ready on screen below; email delivery to ${params.orderDetails.customerEmail} could not complete right now.`,
    };
  }

  // 13. Admin Payment Gateway Server Secret Status (Admin Authenticated Only)
  app.get('/api/admin/payments/status', requireAdminSession, (_req, res) => {
    const statuses = inspectServerPaymentGatewayEnv(process.env);
    res.json({
      ok: true,
      gateways: statuses,
    });
  });

  // 14. Admin Test Payment Gateway Credentials Connectivity (Admin Authenticated Only)
  app.post('/api/admin/payments/test', requireAdminSession, async (req, res) => {
    const rateKey = `payment-test:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, 10);
    if (rate.blocked) {
      res.status(429).json({
        ok: false,
        error: `Too many connection checks. Please wait ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s).`,
      });
      return;
    }
    recordFailedAttempt(rateKey, 10);

    const parsed = adminPaymentTestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'Invalid payment gateway test request.' });
      return;
    }

    const { gatewayId, mode } = parsed.data;
    const label = getPaymentGatewayLabel(gatewayId);
    const envStatus = inspectServerPaymentGatewayEnv(process.env).find(
      (s) => s.id === gatewayId
    );

    if (!envStatus || !envStatus.credentialsConfigured) {
      res.status(400).json({
        ok: false,
        error: `${label} server secrets are not configured yet. Add ${envStatus?.missingEnvVars.join(' & ') || 'required secrets'} in Settings -> Secrets and restart the server.`,
      });
      return;
    }

    try {
      if (gatewayId === 'razorpay') {
        const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
        const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const resp = await fetch('https://api.razorpay.com/v1/orders?count=1', {
          headers: { Authorization: `Basic ${auth}` },
        });
        if (!resp.ok) {
          res.status(502).json({
            ok: false,
            error: `Razorpay rejected the credentials (HTTP ${resp.status}). Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.`,
          });
          return;
        }
        res.json({
          ok: true,
          message: `Razorpay API credentials verified (${envStatus.keyPreview}). Ready for ${mode.toUpperCase()} checkout.`,
        });
        return;
      }

      if (gatewayId === 'cashfree') {
        const appId = (process.env.CASHFREE_APP_ID || '').trim();
        const secretKey = (process.env.CASHFREE_SECRET_KEY || '').trim();
        const base =
          mode === 'live'
            ? 'https://api.cashfree.com/pg/orders/nonexistent-ping-check'
            : 'https://sandbox.cashfree.com/pg/orders/nonexistent-ping-check';
        const resp = await fetch(base, {
          headers: {
            'x-client-id': appId,
            'x-client-secret': secretKey,
            'x-api-version': '2023-08-01',
          },
        });
        // 404 means credentials authenticated cleanly; 401/403 means invalid key
        if (resp.status === 401 || resp.status === 403) {
          res.status(502).json({
            ok: false,
            error: `Cashfree authentication failed (HTTP ${resp.status}). Check CASHFREE_APP_ID and CASHFREE_SECRET_KEY for ${mode} mode.`,
          });
          return;
        }
        res.json({
          ok: true,
          message: `Cashfree ${mode.toUpperCase()} credentials verified (${envStatus.keyPreview}).`,
        });
        return;
      }

      if (gatewayId === 'instamojo') {
        const apiKey = (process.env.INSTAMOJO_API_KEY || '').trim();
        const authToken = (process.env.INSTAMOJO_AUTH_TOKEN || '').trim();
        const base =
          mode === 'live'
            ? 'https://www.instamojo.com/api/1.1/payment-requests/'
            : 'https://test.instamojo.com/api/1.1/payment-requests/';
        const resp = await fetch(base, {
          headers: {
            'X-Api-Key': apiKey,
            'X-Auth-Token': authToken,
          },
        });
        if (!resp.ok) {
          res.status(502).json({
            ok: false,
            error: `Instamojo rejected the credentials (HTTP ${resp.status}). Check INSTAMOJO_API_KEY and INSTAMOJO_AUTH_TOKEN.`,
          });
          return;
        }
        res.json({
          ok: true,
          message: `Instamojo ${mode.toUpperCase()} API credentials verified (${envStatus.keyPreview}).`,
        });
        return;
      }

      // Paytm, PayU Money, PhonePe: verify server secret presence & format
      res.json({
        ok: true,
        message: `${label} server credentials are loaded (${envStatus.keyPreview}) and ready for ${mode.toUpperCase()} mode signing.`,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: `Unable to reach ${label} API right now. Please try again in a moment.`,
      });
    }
  });

  // 15. Initiate Payment Gateway Checkout Session (Rate-Limited, Server-Signed)
  app.post('/api/payments/create-session', async (req, res) => {
    const rateKey = `pay-session:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, 20);
    if (rate.blocked) {
      res.status(429).json({
        ok: false,
        error: 'Too many payment attempts. Please wait a few minutes and try again.',
      });
      return;
    }
    recordFailedAttempt(rateKey, 20);

    const parsed = createPaymentSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid payment checkout request.',
      });
      return;
    }

    const {
      gatewayId,
      mode,
      orderId,
      referenceCode,
      amountInr,
      customerName,
      customerEmail,
      customerPhone,
      productSummary,
      checkoutUrl,
    } = parsed.data;

    const label = getPaymentGatewayLabel(gatewayId);
    const safeReturnBase =
      (process.env.APP_URL || '').trim().replace(/\/+$/, '') || canonicalSiteUrl;
    const safeCheckoutUrl =
      checkoutUrl && validateGatewayCheckoutUrl(checkoutUrl) === null
        ? checkoutUrl.trim()
        : '';

    const envStatus = inspectServerPaymentGatewayEnv(process.env).find(
      (s) => s.id === gatewayId
    );

    if (!envStatus?.credentialsConfigured) {
      if (safeCheckoutUrl) {
        res.json({
          ok: true,
          provider: gatewayId,
          flow: 'hosted_link',
          redirectUrl: safeCheckoutUrl,
          message: `Redirecting to ${label} hosted checkout page.`,
        });
        return;
      }
      res.json({
        ok: true,
        provider: gatewayId,
        flow: 'credentials_pending',
        message: `${label} order ${referenceCode} has been recorded. Complete gateway activation by adding ${envStatus?.missingEnvVars.join(' & ') || 'gateway secrets'} in Settings -> Secrets or adding a Hosted Payment Page URL in Admin -> Payment Gateways.`,
      });
      return;
    }

    try {
      if (gatewayId === 'razorpay') {
        const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
        const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
        const amountPaise = Math.round(amountInr * 100);
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const resp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: referenceCode.slice(0, 40),
            notes: { orderId, customerEmail },
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          id?: string;
          error?: { description?: string };
        };
        if (!resp.ok || !data.id) {
          res.status(502).json({
            ok: false,
            error: data.error?.description || 'Razorpay could not create a payment order.',
          });
          return;
        }
        res.json({
          ok: true,
          provider: 'razorpay',
          flow: 'razorpay_checkout',
          keyId,
          razorpayOrderId: data.id,
          amountPaise,
          currency: 'INR',
        });
        return;
      }

      if (gatewayId === 'cashfree') {
        const appId = (process.env.CASHFREE_APP_ID || '').trim();
        const secretKey = (process.env.CASHFREE_SECRET_KEY || '').trim();
        const apiUrl =
          mode === 'live'
            ? 'https://api.cashfree.com/pg/orders'
            : 'https://sandbox.cashfree.com/pg/orders';
        const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10) || '9999999999';
        const resp = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'x-client-id': appId,
            'x-client-secret': secretKey,
            'x-api-version': '2023-08-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            order_id: referenceCode.replace(/[^a-zA-Z0-9_-]/g, '_'),
            order_amount: Number(amountInr.toFixed(2)),
            order_currency: 'INR',
            customer_details: {
              customer_id: orderId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48),
              customer_name: customerName,
              customer_email: customerEmail,
              customer_phone: cleanPhone,
            },
            order_meta: {
              return_url: `${safeReturnBase}/shop?order_id={order_id}&gateway=cashfree`,
            },
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          payment_session_id?: string;
          cf_order_id?: string | number;
          message?: string;
        };
        if (!resp.ok || !data.payment_session_id) {
          res.status(502).json({
            ok: false,
            error: data.message || 'Cashfree could not initiate the payment session.',
          });
          return;
        }
        res.json({
          ok: true,
          provider: 'cashfree',
          flow: 'cashfree_checkout',
          paymentSessionId: data.payment_session_id,
          cfOrderId: String(data.cf_order_id || referenceCode),
          environment: mode === 'live' ? 'production' : 'sandbox',
        });
        return;
      }

      if (gatewayId === 'payu') {
        const merchantKey = (process.env.PAYU_MERCHANT_KEY || '').trim();
        const merchantSalt = (process.env.PAYU_MERCHANT_SALT || '').trim();
        const amountStr = amountInr.toFixed(2);
        const txnid = referenceCode.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 30);
        const firstName = customerName.split(/\s+/)[0] || 'Customer';
        const hash = computePayuRequestHash({
          key: merchantKey,
          txnid,
          amount: amountStr,
          productinfo: productSummary.slice(0, 90),
          firstname: firstName,
          email: customerEmail,
          salt: merchantSalt,
        });
        const actionUrl =
          mode === 'live'
            ? 'https://secure.payu.in/_payment'
            : 'https://test.payu.in/_payment';
        res.json({
          ok: true,
          provider: 'payu',
          flow: 'form_post',
          actionUrl,
          fields: {
            key: merchantKey,
            txnid,
            amount: amountStr,
            productinfo: productSummary.slice(0, 90),
            firstname: firstName,
            email: customerEmail,
            phone: customerPhone.replace(/\D/g, '').slice(-10),
            surl: `${safeReturnBase}/shop?gateway=payu&status=success&ref=${encodeURIComponent(referenceCode)}`,
            furl: `${safeReturnBase}/shop?gateway=payu&status=failed&ref=${encodeURIComponent(referenceCode)}`,
            hash,
          },
        });
        return;
      }

      if (gatewayId === 'phonepe') {
        const merchantId = (process.env.PHONEPE_MERCHANT_ID || '').trim();
        const saltKey = (process.env.PHONEPE_SALT_KEY || '').trim();
        const saltIndex = (process.env.PHONEPE_SALT_INDEX || '1').trim();
        const payloadObj = {
          merchantId,
          merchantTransactionId: referenceCode.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 34),
          merchantUserId: orderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 34),
          amount: Math.round(amountInr * 100),
          redirectUrl: `${safeReturnBase}/shop?gateway=phonepe&ref=${encodeURIComponent(referenceCode)}`,
          redirectMode: 'REDIRECT',
          mobileNumber: customerPhone.replace(/\D/g, '').slice(-10),
          paymentInstrument: { type: 'PAY_PAGE' },
        };
        const base64Payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64');
        const xVerify = computePhonePeVerifyHeader(
          base64Payload,
          '/pg/v1/pay',
          saltKey,
          saltIndex
        );
        const endpoint =
          mode === 'live'
            ? 'https://api.phonepe.com/apis/hermes/pg/v1/pay'
            : 'https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/pay';
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-VERIFY': xVerify,
          },
          body: JSON.stringify({ request: base64Payload }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          success?: boolean;
          message?: string;
          data?: { instrumentResponse?: { redirectInfo?: { url?: string } } };
        };
        const redirectUrl = data.data?.instrumentResponse?.redirectInfo?.url;
        if (!resp.ok || !data.success || !redirectUrl) {
          res.status(502).json({
            ok: false,
            error: data.message || 'PhonePe could not initialize the checkout page.',
          });
          return;
        }
        res.json({
          ok: true,
          provider: 'phonepe',
          flow: 'redirect',
          redirectUrl,
        });
        return;
      }

      if (gatewayId === 'instamojo') {
        const apiKey = (process.env.INSTAMOJO_API_KEY || '').trim();
        const authToken = (process.env.INSTAMOJO_AUTH_TOKEN || '').trim();
        const endpoint =
          mode === 'live'
            ? 'https://www.instamojo.com/api/1.1/payment-requests/'
            : 'https://test.instamojo.com/api/1.1/payment-requests/';
        const formBody = new URLSearchParams({
          purpose: `${referenceCode} - ${productSummary}`.slice(0, 30),
          amount: amountInr.toFixed(2),
          buyer_name: customerName,
          email: customerEmail,
          phone: customerPhone.replace(/\D/g, '').slice(-10),
          redirect_url: `${safeReturnBase}/shop?gateway=instamojo&ref=${encodeURIComponent(referenceCode)}`,
          send_email: 'false',
          send_sms: 'false',
          allow_repeated_payments: 'false',
        });
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'X-Api-Key': apiKey,
            'X-Auth-Token': authToken,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formBody.toString(),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          success?: boolean;
          message?: string;
          payment_request?: { longurl?: string };
        };
        const longUrl = data.payment_request?.longurl;
        if (!resp.ok || !data.success || !longUrl) {
          res.status(502).json({
            ok: false,
            error:
              typeof data.message === 'string'
                ? data.message
                : 'Instamojo could not create a payment link.',
          });
          return;
        }
        res.json({
          ok: true,
          provider: 'instamojo',
          flow: 'redirect',
          redirectUrl: longUrl,
        });
        return;
      }

      // Paytm Payment Gateway
      if (safeCheckoutUrl) {
        res.json({
          ok: true,
          provider: 'paytm',
          flow: 'hosted_link',
          redirectUrl: safeCheckoutUrl,
          message: 'Redirecting to Paytm merchant checkout page.',
        });
        return;
      }
      const paytmMid = (process.env.PAYTM_MID || '').trim();
      const paytmWebsite =
        (process.env.PAYTM_WEBSITE || '').trim() ||
        (mode === 'live' ? 'DEFAULT' : 'WEBSTAGING');
      const paytmHost =
        mode === 'live' ? 'https://securegw.paytm.in' : 'https://securegw-stage.paytm.in';
      res.json({
        ok: true,
        provider: 'paytm',
        flow: 'paytm_ready',
        mid: paytmMid,
        website: paytmWebsite,
        host: paytmHost,
        orderId: referenceCode,
        message: `Paytm ${mode.toUpperCase()} transaction initialized for ${referenceCode}.`,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: `Unable to connect to ${label} right now. Please try again shortly.`,
      });
    }
  });

  // 16. Verify Payment Gateway Signature / Settlement Server-Side + Dispatch Download Email
  app.post('/api/payments/verify', async (req, res) => {
    const rateKey = `pay-verify:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, 25);
    if (rate.blocked) {
      res.status(429).json({ ok: false, error: 'Too many verification attempts.' });
      return;
    }
    recordFailedAttempt(rateKey, 25);

    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'Invalid payment verification payload.' });
      return;
    }

    const {
      gatewayId,
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      cashfreeOrderId,
      phonepeTransactionId,
      instamojoPaymentId,
      mode,
      orderDetails,
    } = parsed.data;

    let verified = false;
    let paymentReference = '';

    if (gatewayId === 'razorpay') {
      const secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
      if (!secret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        res.status(400).json({
          ok: false,
          verified: false,
          error: 'Missing Razorpay signature details or server secret.',
        });
        return;
      }
      const valid = verifyRazorpaySignature(
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        secret
      );
      if (!valid) {
        res.status(400).json({
          ok: false,
          verified: false,
          error: 'Razorpay payment signature verification failed.',
        });
        return;
      }
      verified = true;
      paymentReference = razorpayPaymentId;
    } else if (gatewayId === 'cashfree' && cashfreeOrderId) {
      const appId = (process.env.CASHFREE_APP_ID || '').trim();
      const secretKey = (process.env.CASHFREE_SECRET_KEY || '').trim();
      if (!appId || !secretKey) {
        res.status(400).json({
          ok: false,
          verified: false,
          error: 'Cashfree server secrets missing.',
        });
        return;
      }
      const safeOrderId = encodeURIComponent(cashfreeOrderId);
      const url =
        mode === 'live'
          ? `https://api.cashfree.com/pg/orders/${safeOrderId}`
          : `https://sandbox.cashfree.com/pg/orders/${safeOrderId}`;
      try {
        const resp = await fetch(url, {
          headers: {
            'x-client-id': appId,
            'x-client-secret': secretKey,
            'x-api-version': '2023-08-01',
          },
        });
        const data = (await resp.json().catch(() => ({}))) as {
          order_status?: string;
          cf_order_id?: string | number;
        };
        verified = resp.ok && data.order_status === 'PAID';
        paymentReference = String(data.cf_order_id || cashfreeOrderId);
      } catch {
        res.status(502).json({
          ok: false,
          verified: false,
          error: 'Unable to verify Cashfree order.',
        });
        return;
      }
    } else if (gatewayId === 'phonepe' && phonepeTransactionId) {
      const merchantId = (process.env.PHONEPE_MERCHANT_ID || '').trim();
      const saltKey = (process.env.PHONEPE_SALT_KEY || '').trim();
      const saltIndex = (process.env.PHONEPE_SALT_INDEX || '1').trim();
      if (!merchantId || !saltKey) {
        res.status(400).json({
          ok: false,
          verified: false,
          error: 'PhonePe server secrets missing.',
        });
        return;
      }
      const apiPath = `/pg/v1/status/${encodeURIComponent(merchantId)}/${encodeURIComponent(phonepeTransactionId)}`;
      const xVerify = computePhonePeVerifyHeader('', apiPath, saltKey, saltIndex);
      const host =
        mode === 'live'
          ? 'https://api.phonepe.com/apis/hermes'
          : 'https://api-preprod.phonepe.com/apis/pg-sandbox';
      try {
        const resp = await fetch(`${host}${apiPath}`, {
          headers: {
            'Content-Type': 'application/json',
            'X-VERIFY': xVerify,
            'X-MERCHANT-ID': merchantId,
          },
        });
        const data = (await resp.json().catch(() => ({}))) as {
          success?: boolean;
          code?: string;
          data?: { transactionId?: string; state?: string };
        };
        verified =
          resp.ok &&
          Boolean(data.success) &&
          (data.code === 'PAYMENT_SUCCESS' || data.data?.state === 'COMPLETED');
        paymentReference = data.data?.transactionId || phonepeTransactionId;
      } catch {
        res.status(502).json({
          ok: false,
          verified: false,
          error: 'Unable to verify PhonePe transaction.',
        });
        return;
      }
    } else if (gatewayId === 'instamojo' && instamojoPaymentId) {
      const apiKey = (process.env.INSTAMOJO_API_KEY || '').trim();
      const authToken = (process.env.INSTAMOJO_AUTH_TOKEN || '').trim();
      if (!apiKey || !authToken) {
        res.status(400).json({
          ok: false,
          verified: false,
          error: 'Instamojo server secrets missing.',
        });
        return;
      }
      const base =
        mode === 'live'
          ? 'https://www.instamojo.com/api/1.1/payments'
          : 'https://test.instamojo.com/api/1.1/payments';
      try {
        const resp = await fetch(`${base}/${encodeURIComponent(instamojoPaymentId)}/`, {
          headers: {
            'X-Api-Key': apiKey,
            'X-Auth-Token': authToken,
          },
        });
        const data = (await resp.json().catch(() => ({}))) as {
          success?: boolean;
          payment?: { status?: string; payment_id?: string };
        };
        verified =
          resp.ok && Boolean(data.success) && data.payment?.status === 'Credit';
        paymentReference = data.payment?.payment_id || instamojoPaymentId;
      } catch {
        res.status(502).json({
          ok: false,
          verified: false,
          error: 'Unable to verify Instamojo payment.',
        });
        return;
      }
    } else {
      res.status(400).json({
        ok: false,
        verified: false,
        error: 'Unsupported verification request for this gateway.',
      });
      return;
    }

    if (!verified) {
      res.json({
        ok: false,
        verified: false,
        paymentReference,
        error: 'Payment is not marked as paid yet by the gateway.',
      });
      return;
    }

    let emailSent = false;
    let emailMessage = '';
    let downloadToken: string | undefined;

    if (orderDetails) {
      downloadToken = signDownloadEmailToken({
        orderId,
        referenceCode: orderDetails.referenceCode,
        customerEmail: orderDetails.customerEmail,
      });
      const mailResult = await dispatchDigitalOrderDownloadEmail({
        gatewayId,
        paymentReference,
        orderDetails,
      });
      emailSent = mailResult.emailSent;
      emailMessage = mailResult.emailMessage;
    }

    res.json({
      ok: true,
      verified: true,
      paymentReference,
      emailSent,
      emailMessage,
      downloadToken,
    });
  });

  // 17. Free (₹0) Digital Order Download Email Dispatch (Rate-Limited)
  app.post('/api/payments/free-order-email', async (req, res) => {
    const rateKey = `free-dl-email:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, 8);
    if (rate.blocked) {
      res.status(429).json({
        ok: false,
        emailSent: false,
        error: 'Too many download email requests. Please wait a few minutes.',
      });
      return;
    }
    recordFailedAttempt(rateKey, 8);

    const parsed = freeOrderEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        emailSent: false,
        error: parsed.error.issues[0]?.message || 'Invalid free order email payload.',
      });
      return;
    }

    const { orderId, orderDetails } = parsed.data;
    const downloadToken = signDownloadEmailToken({
      orderId,
      referenceCode: orderDetails.referenceCode,
      customerEmail: orderDetails.customerEmail,
    });

    const mailResult = await dispatchDigitalOrderDownloadEmail({
      gatewayId: orderDetails.paymentMethod || 'razorpay',
      paymentReference: 'FREE-INSTANT-ACCESS',
      orderDetails,
    });

    res.json({
      ok: true,
      emailSent: mailResult.emailSent,
      emailMessage: mailResult.emailMessage,
      downloadToken,
    });
  });

  // 18. Verified Customer Resend Download Email (Requires Server-Signed Download Token)
  app.post('/api/payments/resend-download-email', async (req, res) => {
    const rateKey = `resend-dl-email:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, 5);
    if (rate.blocked) {
      res.status(429).json({
        ok: false,
        emailSent: false,
        error: 'Too many resend attempts. Please wait a few minutes.',
      });
      return;
    }
    recordFailedAttempt(rateKey, 5);

    const parsed = resendDownloadEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        emailSent: false,
        error: parsed.error.issues[0]?.message || 'Invalid resend request.',
      });
      return;
    }

    const { orderId, downloadToken, orderDetails } = parsed.data;
    const tokenOk = verifyDownloadEmailToken(downloadToken, {
      orderId,
      referenceCode: orderDetails.referenceCode,
      customerEmail: orderDetails.customerEmail,
    });
    if (!tokenOk) {
      res.status(403).json({
        ok: false,
        emailSent: false,
        error: 'Download email verification token expired or invalid.',
      });
      return;
    }

    const mailResult = await dispatchDigitalOrderDownloadEmail({
      gatewayId: orderDetails.paymentMethod || 'razorpay',
      paymentReference: orderDetails.paymentReference,
      orderDetails,
    });

    res.json({
      ok: true,
      emailSent: mailResult.emailSent,
      emailMessage: mailResult.emailMessage,
    });
  });

  // 19. Admin Send / Resend Digital Download Email to Buyer (Admin Authenticated Only)
  app.post('/api/admin/orders/send-download-email', requireAdminSession, async (req, res) => {
    const rateKey = `admin-dl-email:${getClientKey(req)}`;
    const rate = checkRateLimit(rateKey, 20);
    if (rate.blocked) {
      res.status(429).json({
        ok: false,
        error: 'Too many order emails sent in a short window. Please wait a few minutes.',
      });
      return;
    }
    recordFailedAttempt(rateKey, 20);

    const parsed = adminSendOrderEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid order email payload.',
      });
      return;
    }

    const { orderDetails } = parsed.data;
    const mailResult = await dispatchDigitalOrderDownloadEmail({
      gatewayId: orderDetails.paymentMethod || 'razorpay',
      paymentReference: orderDetails.paymentReference,
      orderDetails,
    });

    res.json({
      ok: true,
      emailSent: mailResult.emailSent,
      message: mailResult.emailMessage,
    });
  });

  const httpServer = http.createServer(app);

  // Mount Vite middleware in development or serve static build in production
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';

    // When HMR is disabled (e.g. AI Studio preview proxy), Vite 8 still injects
    // `/@vite/client` whose client runtime unconditionally opens a WebSocket on
    // port 24678. Serve a lightweight, WebSocket-free client shim preserving CSS
    // style injection (`updateStyle`/`removeStyle`) and no-op HMR exports.
    if (disableHmr) {
      const noWsViteClientShim = [
        'import "/node_modules/vite/dist/client/env.mjs";',
        'const sheetsMap = new Map();',
        'const linkSheetsMap = new Map();',
        'if ("document" in globalThis) {',
        '  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {',
        '    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);',
        '  });',
        '  document.querySelectorAll(\'link[rel="stylesheet"][data-vite-dev-id]\').forEach((el) => {',
        '    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);',
        '  });',
        '}',
        'let lastInsertedStyle;',
        'function updateStyle(id, content) {',
        '  if (linkSheetsMap.has(id)) return;',
        '  let style = sheetsMap.get(id);',
        '  if (!style) {',
        '    style = document.createElement("style");',
        '    style.setAttribute("type", "text/css");',
        '    style.setAttribute("data-vite-dev-id", id);',
        '    style.textContent = content;',
        '    if (!lastInsertedStyle) {',
        '      document.head.appendChild(style);',
        '      setTimeout(() => { lastInsertedStyle = undefined; }, 0);',
        '    } else {',
        '      lastInsertedStyle.insertAdjacentElement("afterend", style);',
        '    }',
        '    lastInsertedStyle = style;',
        '  } else if (style.textContent !== content) {',
        '    style.textContent = content;',
        '  }',
        '  sheetsMap.set(id, style);',
        '}',
        'function removeStyle(id) {',
        '  if (linkSheetsMap.has(id)) {',
        '    document.querySelectorAll(`link[rel="stylesheet"][data-vite-dev-id="${CSS.escape(id)}"]`).forEach((el) => el.remove());',
        '    linkSheetsMap.delete(id);',
        '  }',
        '  const style = sheetsMap.get(id);',
        '  if (style) {',
        '    document.head.removeChild(style);',
        '    sheetsMap.delete(id);',
        '  }',
        '}',
        'const noop = () => {};',
        'function createHotContext() {',
        '  return {',
        '    data: {},',
        '    accept: noop,',
        '    acceptExports: noop,',
        '    dispose: noop,',
        '    prune: noop,',
        '    decline: noop,',
        '    invalidate: noop,',
        '    on: noop,',
        '    off: noop,',
        '    send: noop,',
        '  };',
        '}',
        'function injectQuery(url, queryToInject) {',
        '  if (url[0] !== "." && url[0] !== "/") return url;',
        '  const pathname = url.replace(/[?#].*$/, "");',
        '  const { search, hash } = new URL(url, "http://vite.dev");',
        '  return `${pathname}?${queryToInject}${search ? `&${search.slice(1)}` : ""}${hash || ""}`;',
        '}',
        'const BaseElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};',
        'class ErrorOverlay extends BaseElement {',
        '  close() {',
        '    this.parentNode?.removeChild(this);',
        '  }',
        '}',
        'export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };',
      ].join('\n');

      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(noWsViteClientShim);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : true,
        ws: disableHmr ? false : { server: httpServer },
        ...(disableHmr ? { watch: null } : {}),
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    // Per-route server-side SEO head + zero-JS crawlable HTML injection in dev
    app.get('*', async (req, res, next) => {
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/') ||
        /\.[a-z0-9]{2,6}$/i.test(req.path)
      ) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const liveSiteConfig = await getCachedLiveSiteConfig({ rootDir: __dirname });
        const seo = renderSeoHtmlDocument(transformed, req.path, {
          siteUrl: canonicalSiteUrl,
          gbpProfileUrl,
          siteConfig: liveSiteConfig,
        });
        res.status(seo.statusCode);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('X-Robots-Tag', seo.xRobotsTag);
        res.send(seo.html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distIndexFile = path.join(distDir, 'index.html');
    const cachedDistTemplate = fs.existsSync(distIndexFile)
      ? fs.readFileSync(distIndexFile, 'utf-8')
      : null;

    app.use(express.static(distDir, { index: false }));

    // Per-route server-side SEO head + zero-JS crawlable HTML injection in production
    app.get('*', async (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found.' });
        return;
      }
      const template =
        cachedDistTemplate ??
        (fs.existsSync(distIndexFile) ? fs.readFileSync(distIndexFile, 'utf-8') : null);
      if (!template) {
        res.status(404).send('Build output not found. Run npm run build first.');
        return;
      }
      const liveSiteConfig = await getCachedLiveSiteConfig({ rootDir: __dirname });
      const seo = renderSeoHtmlDocument(template, req.path, {
        siteUrl: canonicalSiteUrl,
        gbpProfileUrl,
        siteConfig: liveSiteConfig,
      });
      res.status(seo.statusCode);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('X-Robots-Tag', seo.xRobotsTag);
      res.setHeader(
        'Cache-Control',
        req.path === '/admin' || req.path.startsWith('/admin/')
          ? 'no-store'
          : 'public, max-age=300, stale-while-revalidate=3600'
      );
      res.send(seo.html);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TiyaSo Advisory server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
