import crypto from 'node:crypto';
import type { PaymentGatewayId } from '../types/advisory';
import { PAYMENT_GATEWAY_ENV_SPECS } from '../data/paymentGateways';

export interface ServerGatewaySecretStatus {
  id: PaymentGatewayId;
  providerName: string;
  credentialsConfigured: boolean;
  requiredEnvVars: string[];
  missingEnvVars: string[];
  keyPreview: string;
}

function maskPublicKey(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  if (clean.length <= 8) return `${clean.slice(0, 3)}***`;
  return `${clean.slice(0, 6)}...${clean.slice(-4)}`;
}

/**
 * Inspects server-side process.env for each supported payment gateway.
 * NEVER exposes secret values—only boolean readiness and a masked public identifier preview.
 */
export function inspectServerPaymentGatewayEnv(
  env: Record<string, string | undefined> = process.env
): ServerGatewaySecretStatus[] {
  return (Object.keys(PAYMENT_GATEWAY_ENV_SPECS) as PaymentGatewayId[]).map((id) => {
    const spec = PAYMENT_GATEWAY_ENV_SPECS[id];
    const missingEnvVars = spec.requiredEnvVars.filter(
      (key) => !(env[key] || '').trim()
    );
    const primaryPublicKeyVar = spec.requiredEnvVars[0];
    const primaryPublicVal = (env[primaryPublicKeyVar] || '').trim();
    return {
      id,
      providerName: spec.providerName,
      credentialsConfigured: missingEnvVars.length === 0,
      requiredEnvVars: [...spec.requiredEnvVars],
      missingEnvVars,
      keyPreview:
        missingEnvVars.length === 0 && primaryPublicVal
          ? maskPublicKey(primaryPublicVal)
          : '',
    };
  });
}

/**
 * Computes Razorpay Checkout HMAC-SHA256 signature for `order_id|payment_id`.
 */
export function computeRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  keySecret: string
): string {
  return crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}

/**
 * Constant-time Razorpay Checkout payment signature verification.
 */
export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  providedSignature: string,
  keySecret: string
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !providedSignature || !keySecret) {
    return false;
  }
  const expected = computeRazorpaySignature(
    razorpayOrderId,
    razorpayPaymentId,
    keySecret
  );
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(providedSignature.trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Computes PayU Money SHA-512 request hash:
 * sha512(key|txnid|amount|productinfo|firstname|email|||||||||||salt)
 */
export function computePayuRequestHash(params: {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  salt: string;
}): string {
  const hashString = [
    params.key,
    params.txnid,
    params.amount,
    params.productinfo,
    params.firstname,
    params.email,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    params.salt,
  ].join('|');
  return crypto.createHash('sha512').update(hashString).digest('hex');
}

/**
 * Computes PhonePe PG X-VERIFY header:
 * sha256(base64Payload + endpointPath + saltKey) + "###" + saltIndex
 */
export function computePhonePeVerifyHeader(
  base64Payload: string,
  endpointPath: string,
  saltKey: string,
  saltIndex = '1'
): string {
  const digest = crypto
    .createHash('sha256')
    .update(`${base64Payload}${endpointPath}${saltKey}`)
    .digest('hex');
  return `${digest}###${saltIndex || '1'}`;
}
