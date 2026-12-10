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

  // Canonical www -> apex 301 redirect for tiyaso.com so Google consolidates link equity
  app.use((req, res, next) => {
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
      const customUrls = Array.isArray((req.body as { urls?: unknown })?.urls)
        ? ((req.body as { urls: unknown[] }).urls.filter((u): u is string => typeof u === 'string'))
        : [];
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

  // Harden all admin auth API responses
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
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
