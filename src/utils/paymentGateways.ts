import type {
  PaymentGatewayConfig,
  PaymentGatewayId,
  PaymentGatewayMode,
} from '../types/advisory';
import { INITIAL_PAYMENT_GATEWAYS } from '../data/paymentGateways';

export const PAYMENT_GATEWAY_IDS: readonly PaymentGatewayId[] = [
  'razorpay',
  'cashfree',
  'paytm',
  'payu',
  'phonepe',
  'instamojo',
];

export const PAYMENT_GATEWAY_ALLOWED_KEYS = [
  'id',
  'name',
  'tagline',
  'checkoutDescription',
  'supportedModes',
  'enabled',
  'isDefault',
  'mode',
  'checkoutUrl',
  'displayOrder',
  'updatedAt',
] as const;

export function isValidPaymentGatewayId(value: unknown): value is PaymentGatewayId {
  return (
    typeof value === 'string' &&
    (PAYMENT_GATEWAY_IDS as readonly string[]).includes(value)
  );
}

export function getPaymentGatewayLabel(id: string): string {
  switch (id) {
    case 'razorpay':
      return 'Razorpay';
    case 'cashfree':
      return 'Cashfree Payments';
    case 'paytm':
      return 'Paytm';
    case 'payu':
      return 'PayU Money';
    case 'phonepe':
      return 'PhonePe';
    case 'instamojo':
      return 'Instamojo';
    default:
      return id || 'Payment Gateway';
  }
}

/**
 * Validates optional Hosted Payment Page / Payment Link URL.
 * Strictly permits https:// URLs and blocks loopback / private IP / non-HTTPS schemes.
 */
export function validateGatewayCheckoutUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > 500) {
    return 'Hosted payment link URL must be 500 characters or fewer.';
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'Enter a valid https:// payment page URL or leave it blank.';
  }
  if (parsed.protocol !== 'https:') {
    return 'Hosted payment link must use https:// for secure checkout.';
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    host === '[::1]'
  ) {
    return 'Hosted payment link cannot point to a local or private network address.';
  }
  return null;
}

export function validatePaymentGatewayInput(
  gateway: Partial<PaymentGatewayConfig>
): string | null {
  if (!isValidPaymentGatewayId(gateway.id)) {
    return 'Unsupported payment gateway identifier.';
  }
  const name = (gateway.name || '').trim();
  if (name.length < 2 || name.length > 80) {
    return 'Gateway display name must be between 2 and 80 characters.';
  }
  const desc = (gateway.checkoutDescription || '').trim();
  if (desc.length < 8 || desc.length > 240) {
    return 'Checkout description must be between 8 and 240 characters.';
  }
  if (gateway.mode !== 'test' && gateway.mode !== 'live') {
    return 'Gateway environment mode must be Test or Live.';
  }
  const urlErr = validateGatewayCheckoutUrl(gateway.checkoutUrl || '');
  if (urlErr) return urlErr;
  return null;
}

function cleanStr(value: unknown, maxLength: number, fallback = ''): string {
  const raw = typeof value === 'string' ? value.trim() : fallback;
  return raw.slice(0, maxLength);
}

/**
 * Produces a strict Firestore-compliant PaymentGatewayConfig payload with ZERO
 * secret fields, matching `firebase-blueprint.json` and `firestore.rules` verbatim.
 */
export function sanitizePaymentGatewayPayload(
  gateway: Partial<PaymentGatewayConfig> & { id: PaymentGatewayId },
  updatedAtIso = gateway.updatedAt || new Date().toISOString()
): PaymentGatewayConfig {
  const fallback =
    INITIAL_PAYMENT_GATEWAYS.find((g) => g.id === gateway.id) ||
    INITIAL_PAYMENT_GATEWAYS[0];

  const safeId: PaymentGatewayId = isValidPaymentGatewayId(gateway.id)
    ? gateway.id
    : 'razorpay';
  const rawName = cleanStr(gateway.name, 80, fallback.name);
  const name = rawName.length >= 2 ? rawName : fallback.name;
  const rawDesc = cleanStr(
    gateway.checkoutDescription,
    240,
    fallback.checkoutDescription
  );
  const checkoutDescription =
    rawDesc.length >= 8 ? rawDesc : fallback.checkoutDescription;
  const rawUrl = cleanStr(gateway.checkoutUrl, 500, '');
  const safeCheckoutUrl =
    rawUrl && validateGatewayCheckoutUrl(rawUrl) === null ? rawUrl : '';

  const supportedModes = Array.isArray(gateway.supportedModes)
    ? gateway.supportedModes
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
        .map((m) => m.trim().slice(0, 40))
        .slice(0, 8)
    : [...fallback.supportedModes];

  const mode: PaymentGatewayMode = gateway.mode === 'live' ? 'live' : 'test';
  const enabled = Boolean(gateway.enabled);

  return {
    id: safeId,
    name,
    tagline: cleanStr(gateway.tagline, 140, fallback.tagline) || fallback.tagline,
    checkoutDescription,
    supportedModes:
      supportedModes.length > 0 ? supportedModes : [...fallback.supportedModes],
    enabled,
    isDefault: enabled ? Boolean(gateway.isDefault) : false,
    mode,
    checkoutUrl: safeCheckoutUrl,
    displayOrder: Math.min(
      50,
      Math.max(1, Math.round(Number(gateway.displayOrder) || fallback.displayOrder))
    ),
    updatedAt: cleanStr(updatedAtIso, 64) || new Date().toISOString(),
  };
}

/**
 * Merges remote Firestore payment gateways with the canonical 6-gateway roster so
 * all supported gateways (Razorpay, Cashfree, Paytm, PayU Money, PhonePe, Instamojo)
 * always appear cleanly in Admin even if only a subset has been saved to Firestore.
 */
export function mergePaymentGatewaysWithDefaults(
  remote: Partial<PaymentGatewayConfig>[] | null | undefined
): PaymentGatewayConfig[] {
  const remoteMap = new Map<PaymentGatewayId, Partial<PaymentGatewayConfig>>();
  if (Array.isArray(remote)) {
    for (const item of remote) {
      if (item && isValidPaymentGatewayId(item.id)) {
        remoteMap.set(item.id, item);
      }
    }
  }

  return INITIAL_PAYMENT_GATEWAYS.map((base) => {
    const override = remoteMap.get(base.id);
    if (!override) return { ...base };
    return sanitizePaymentGatewayPayload(
      { ...base, ...override, id: base.id },
      override.updatedAt || base.updatedAt
    );
  }).sort((a, b) => a.displayOrder - b.displayOrder);
}

/**
 * Returns only Admin-enabled gateways sorted with default gateway first, then displayOrder.
 */
export function resolveCheckoutGateways(
  gateways: PaymentGatewayConfig[]
): PaymentGatewayConfig[] {
  return [...gateways]
    .filter((g) => g.enabled)
    .sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return a.displayOrder - b.displayOrder;
    });
}

/**
 * Marks a single enabled gateway as default and clears `isDefault` on all others.
 */
export function setDefaultPaymentGateway(
  gateways: PaymentGatewayConfig[],
  targetId: PaymentGatewayId,
  nowIso = new Date().toISOString()
): PaymentGatewayConfig[] {
  return gateways.map((g) => {
    if (g.id === targetId) {
      return sanitizePaymentGatewayPayload(
        { ...g, enabled: true, isDefault: true },
        nowIso
      );
    }
    if (g.isDefault) {
      return sanitizePaymentGatewayPayload({ ...g, isDefault: false }, nowIso);
    }
    return g;
  });
}
