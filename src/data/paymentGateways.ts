import type { PaymentGatewayConfig, PaymentGatewayId } from '../types/advisory';

export interface PaymentGatewayEnvSpec {
  id: PaymentGatewayId;
  providerName: string;
  shortCode: string;
  brandAccent: string;
  requiredEnvVars: string[];
  optionalEnvVars?: string[];
  dashboardUrl: string;
  webhookPath: string;
  setupHint: string;
}

export const PAYMENT_GATEWAY_ENV_SPECS: Record<PaymentGatewayId, PaymentGatewayEnvSpec> = {
  razorpay: {
    id: 'razorpay',
    providerName: 'Razorpay',
    shortCode: 'RZP',
    brandAccent: '#2563EB',
    requiredEnvVars: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'],
    dashboardUrl: 'https://dashboard.razorpay.com/app/website-app-settings/api-keys',
    webhookPath: '/api/payments/verify',
    setupHint: 'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets for native Checkout modal & server HMAC verification.',
  },
  cashfree: {
    id: 'cashfree',
    providerName: 'Cashfree Payments',
    shortCode: 'CF',
    brandAccent: '#7C3AED',
    requiredEnvVars: ['CASHFREE_APP_ID', 'CASHFREE_SECRET_KEY'],
    dashboardUrl: 'https://merchant.cashfree.com/merchants/pg/developers/api-keys',
    webhookPath: '/api/payments/verify',
    setupHint: 'Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY in Settings → Secrets for Cashfree PG v3 Order Sessions.',
  },
  paytm: {
    id: 'paytm',
    providerName: 'Paytm Payment Gateway',
    shortCode: 'PTM',
    brandAccent: '#0284C7',
    requiredEnvVars: ['PAYTM_MID', 'PAYTM_MERCHANT_KEY'],
    optionalEnvVars: ['PAYTM_WEBSITE'],
    dashboardUrl: 'https://dashboard.paytm.com/next/apikeys',
    webhookPath: '/api/payments/verify',
    setupHint: 'Add PAYTM_MID and PAYTM_MERCHANT_KEY in Settings → Secrets (optional PAYTM_WEBSITE, defaults to DEFAULT / WEBSTAGING).',
  },
  payu: {
    id: 'payu',
    providerName: 'PayU Money',
    shortCode: 'PYU',
    brandAccent: '#16A34A',
    requiredEnvVars: ['PAYU_MERCHANT_KEY', 'PAYU_MERCHANT_SALT'],
    dashboardUrl: 'https://onboarding.payu.in/app/account/developer',
    webhookPath: '/api/payments/verify',
    setupHint: 'Add PAYU_MERCHANT_KEY and PAYU_MERCHANT_SALT in Settings → Secrets for server-signed SHA-512 PayU checkout.',
  },
  phonepe: {
    id: 'phonepe',
    providerName: 'PhonePe Business',
    shortCode: 'PPE',
    brandAccent: '#6D28D9',
    requiredEnvVars: ['PHONEPE_MERCHANT_ID', 'PHONEPE_SALT_KEY'],
    optionalEnvVars: ['PHONEPE_SALT_INDEX'],
    dashboardUrl: 'https://business.phonepe.com/',
    webhookPath: '/api/payments/verify',
    setupHint: 'Add PHONEPE_MERCHANT_ID and PHONEPE_SALT_KEY in Settings → Secrets (optional PHONEPE_SALT_INDEX, defaults to 1).',
  },
  instamojo: {
    id: 'instamojo',
    providerName: 'Instamojo',
    shortCode: 'IMO',
    brandAccent: '#D97706',
    requiredEnvVars: ['INSTAMOJO_API_KEY', 'INSTAMOJO_AUTH_TOKEN'],
    dashboardUrl: 'https://www.instamojo.com/integrations/',
    webhookPath: '/api/payments/verify',
    setupHint: 'Add INSTAMOJO_API_KEY and INSTAMOJO_AUTH_TOKEN in Settings → Secrets for instant payment request links.',
  },
};

const GATEWAY_DEFAULT_TS = '2026-12-10T10:00:00.000Z';

export const INITIAL_PAYMENT_GATEWAYS: PaymentGatewayConfig[] = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    tagline: 'India’s leading payment gateway for UPI, Cards, NetBanking & EMI',
    checkoutDescription: 'Pay securely via UPI, Credit/Debit Cards, NetBanking & Wallets powered by Razorpay.',
    supportedModes: ['UPI', 'Credit/Debit Cards', 'NetBanking', 'Wallets'],
    enabled: true,
    isDefault: true,
    mode: 'test',
    checkoutUrl: '',
    displayOrder: 1,
    updatedAt: GATEWAY_DEFAULT_TS,
  },
  {
    id: 'cashfree',
    name: 'Cashfree Payments',
    tagline: 'Instant settlements with UPI Intent, Cards & 60+ NetBanking banks',
    checkoutDescription: 'Pay instantly via UPI, Cards, or NetBanking with Cashfree Payments.',
    supportedModes: ['UPI', 'Cards', 'NetBanking', 'Wallets'],
    enabled: false,
    isDefault: false,
    mode: 'test',
    checkoutUrl: '',
    displayOrder: 2,
    updatedAt: GATEWAY_DEFAULT_TS,
  },
  {
    id: 'paytm',
    name: 'Paytm Payment Gateway',
    tagline: 'Accept Paytm Wallet, UPI, RuPay & all major Indian cards',
    checkoutDescription: 'Pay seamlessly using Paytm UPI, Paytm Wallet, Cards, or NetBanking.',
    supportedModes: ['Paytm UPI', 'Paytm Wallet', 'Cards', 'NetBanking'],
    enabled: false,
    isDefault: false,
    mode: 'test',
    checkoutUrl: '',
    displayOrder: 3,
    updatedAt: GATEWAY_DEFAULT_TS,
  },
  {
    id: 'payu',
    name: 'PayU Money',
    tagline: 'Trusted enterprise gateway supporting Cards, UPI, EMI & Wallets',
    checkoutDescription: 'Complete payment securely via PayU Money using Cards, UPI, or NetBanking.',
    supportedModes: ['Cards', 'UPI', 'NetBanking', 'EMI'],
    enabled: false,
    isDefault: false,
    mode: 'test',
    checkoutUrl: '',
    displayOrder: 4,
    updatedAt: GATEWAY_DEFAULT_TS,
  },
  {
    id: 'phonepe',
    name: 'PhonePe Business',
    tagline: 'High-conversion UPI & digital payment gateway by PhonePe',
    checkoutDescription: 'Fast checkout via PhonePe UPI, Debit/Credit Cards, and NetBanking.',
    supportedModes: ['PhonePe UPI', 'Cards', 'NetBanking'],
    enabled: false,
    isDefault: false,
    mode: 'test',
    checkoutUrl: '',
    displayOrder: 5,
    updatedAt: GATEWAY_DEFAULT_TS,
  },
  {
    id: 'instamojo',
    name: 'Instamojo',
    tagline: 'Quick checkout & hosted payment links built for digital products',
    checkoutDescription: 'Pay securely via Instamojo using UPI, Cards, or NetBanking.',
    supportedModes: ['UPI', 'Cards', 'NetBanking', 'Wallets'],
    enabled: false,
    isDefault: false,
    mode: 'test',
    checkoutUrl: '',
    displayOrder: 6,
    updatedAt: GATEWAY_DEFAULT_TS,
  },
];
