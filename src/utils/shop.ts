import type {
  DigitalCartItem,
  DigitalDeliveryMethod,
  DigitalOrder,
  DigitalOrderItem,
  DigitalOrderStatus,
  DigitalPaymentMethod,
  DigitalProduct,
  DigitalProductCategory,
  VerticalSlug,
} from '../types/advisory';
import {
  PAYMENT_GATEWAY_IDS,
  getPaymentGatewayLabel,
  isValidPaymentGatewayId,
} from './paymentGateways';
import { slugify, validateSafeUrl } from './validators';

export type ShopSortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

const VALID_CATEGORIES: readonly DigitalProductCategory[] = [
  'pdf',
  'documents',
  'software',
  'templates',
];

const VALID_DELIVERY_METHODS: readonly DigitalDeliveryMethod[] = [
  'instant_download',
  'email_and_whatsapp',
];

const VALID_PAYMENT_METHODS: readonly DigitalPaymentMethod[] = PAYMENT_GATEWAY_IDS;

const VALID_ORDER_STATUSES: readonly DigitalOrderStatus[] = [
  'Pending Payment',
  'Payment Verified',
  'Delivered',
  'Cancelled',
];

const VALID_VERTICALS: readonly VerticalSlug[] = [
  'business-growth',
  'play-school',
  'election-campaign',
  'ngo-growth',
];

export function getDigitalCategoryLabel(category: DigitalProductCategory): string {
  switch (category) {
    case 'pdf':
      return 'PDF Guide';
    case 'documents':
      return 'Documents';
    case 'software':
      return 'Software';
    case 'templates':
      return 'Templates';
  }
}

export function formatInrPrice(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  if (safe === 0) return 'Free';
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function computeDiscountPercent(
  price: number,
  originalPrice: number | null | undefined
): number | null {
  if (
    typeof originalPrice !== 'number' ||
    !Number.isFinite(originalPrice) ||
    originalPrice <= price ||
    originalPrice <= 0
  ) {
    return null;
  }
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
  return pct > 0 ? pct : null;
}

export function filterAndSortDigitalProducts(
  products: DigitalProduct[],
  options: {
    category?: DigitalProductCategory | 'all';
    searchQuery?: string;
    sortBy?: ShopSortOption;
    includeUnpublished?: boolean;
  } = {}
): DigitalProduct[] {
  const {
    category = 'all',
    searchQuery = '',
    sortBy = 'featured',
    includeUnpublished = false,
  } = options;

  const q = searchQuery.trim().toLowerCase();

  const filtered = products.filter((item) => {
    if (!includeUnpublished && (!item.isPublished || !item.isActive)) {
      return false;
    }
    if (category !== 'all' && item.category !== category) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      item.title,
      item.shortDescription,
      item.fullDescription,
      item.fileFormat,
      item.category,
      item.badgeText,
      ...item.previewHighlights,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sortBy) {
      case 'price_asc':
        return a.price - b.price || a.displayOrder - b.displayOrder;
      case 'price_desc':
        return b.price - a.price || a.displayOrder - b.displayOrder;
      case 'newest':
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          a.displayOrder - b.displayOrder
        );
      case 'featured':
      default:
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return a.displayOrder - b.displayOrder;
    }
  });

  return sorted;
}

export interface ResolvedCartLine {
  product: DigitalProduct;
  quantity: number;
  lineTotal: number;
  lineSavings: number;
}

export interface CartTotals {
  lines: ResolvedCartLine[];
  itemCount: number;
  subtotal: number;
  totalSavings: number;
  totalAmount: number;
}

export function addItemToCart(
  cart: DigitalCartItem[],
  productId: string,
  delta = 1
): DigitalCartItem[] {
  const cleanId = productId.trim();
  if (!cleanId) return cart;
  const existing = cart.find((c) => c.productId === cleanId);
  if (existing) {
    const nextQty = Math.min(20, Math.max(0, existing.quantity + delta));
    if (nextQty <= 0) {
      return cart.filter((c) => c.productId !== cleanId);
    }
    return cart.map((c) =>
      c.productId === cleanId ? { ...c, quantity: nextQty } : c
    );
  }
  if (delta <= 0) return cart;
  return [...cart, { productId: cleanId, quantity: Math.min(20, delta) }];
}

export function setCartItemQuantity(
  cart: DigitalCartItem[],
  productId: string,
  quantity: number
): DigitalCartItem[] {
  const cleanQty = Math.round(quantity);
  if (cleanQty <= 0) {
    return cart.filter((c) => c.productId !== productId);
  }
  const capped = Math.min(20, cleanQty);
  const exists = cart.some((c) => c.productId === productId);
  if (!exists) {
    return [...cart, { productId, quantity: capped }];
  }
  return cart.map((c) =>
    c.productId === productId ? { ...c, quantity: capped } : c
  );
}

export function removeItemFromCart(
  cart: DigitalCartItem[],
  productId: string
): DigitalCartItem[] {
  return cart.filter((c) => c.productId !== productId);
}

export function computeCartTotals(
  cart: DigitalCartItem[],
  products: DigitalProduct[]
): CartTotals {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const lines: ResolvedCartLine[] = [];
  let itemCount = 0;
  let subtotal = 0;
  let totalSavings = 0;

  for (const entry of cart) {
    const product = productMap.get(entry.productId);
    if (!product || !product.isActive || !product.isPublished) continue;
    const qty = Math.min(20, Math.max(1, Math.round(entry.quantity || 1)));
    const lineTotal = product.price * qty;
    const unitSavings =
      product.originalPrice && product.originalPrice > product.price
        ? product.originalPrice - product.price
        : 0;
    const lineSavings = unitSavings * qty;

    lines.push({ product, quantity: qty, lineTotal, lineSavings });
    itemCount += qty;
    subtotal += lineTotal;
    totalSavings += lineSavings;
  }

  return {
    lines,
    itemCount,
    subtotal,
    totalSavings,
    totalAmount: subtotal,
  };
}

export interface ShopCheckoutFormInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  organization: string;
  city: string;
  paymentMethod: DigitalPaymentMethod;
  paymentReference: string;
  notes: string;
}

export function validateShopCheckoutInput(
  input: ShopCheckoutFormInput,
  cartTotals: CartTotals
): string | null {
  if (cartTotals.lines.length === 0) {
    return 'Your cart is empty. Add at least one digital product before checkout.';
  }
  const name = input.customerName.trim();
  if (name.length < 2 || name.length > 120) {
    return 'Please enter your full name (2 to 120 characters).';
  }
  if (/^\d+$/.test(name)) {
    return 'Please enter a valid full name without digits only.';
  }
  const email = input.customerEmail.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return 'Please enter a valid email address for digital file delivery.';
  }
  const phoneDigits = input.customerPhone.replace(/\D/g, '');
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return 'Please enter a valid 10-digit WhatsApp / phone number.';
  }
  if (!isValidPaymentGatewayId(input.paymentMethod)) {
    return 'Please select an enabled online payment gateway (Razorpay, Cashfree, Paytm, PayU Money, PhonePe, or Instamojo).';
  }
  return null;
}

export function validateDigitalProductInput(
  product: Partial<DigitalProduct>
): string | null {
  const title = (product.title || '').trim();
  if (title.length < 3 || title.length > 140) {
    return 'Product title must be between 3 and 140 characters.';
  }
  if (!product.category || !VALID_CATEGORIES.includes(product.category)) {
    return 'Select a valid product category (PDF, Documents, Software, or Templates).';
  }
  const shortDesc = (product.shortDescription || '').trim();
  if (shortDesc.length < 15 || shortDesc.length > 400) {
    return 'Short description must be between 15 and 400 characters.';
  }
  if (typeof product.price !== 'number' || !Number.isFinite(product.price) || product.price < 0 || product.price > 10000000) {
    return 'Price must be 0 (Free) or a valid positive amount in INR.';
  }
  if (
    product.originalPrice !== null &&
    product.originalPrice !== undefined &&
    (!Number.isFinite(product.originalPrice) || product.originalPrice < 0)
  ) {
    return 'Original MRP must be a valid positive number or left blank.';
  }
  const fileFormat = (product.fileFormat || '').trim();
  if (fileFormat.length < 2 || fileFormat.length > 80) {
    return 'File format is required (e.g., PDF, DOCX + PDF, Desktop Utility).';
  }
  const dlUrl = (product.downloadUrl || '').trim();
  if (dlUrl && !validateSafeUrl(dlUrl)) {
    return 'Download URL must be a valid https:// or http:// link.';
  }
  return null;
}

function cleanStr(value: unknown, maxLength: number, fallback = ''): string {
  const raw = typeof value === 'string' ? value.trim() : fallback;
  return raw.slice(0, maxLength);
}

/**
 * Produces a strict Firestore-compliant DigitalProduct payload matching
 * `firebase-blueprint.json` and `firestore.rules` (`isValidDigitalProduct`) verbatim.
 */
export function sanitizeDigitalProductPayload(
  product: DigitalProduct,
  updatedAtIso = product.updatedAt || new Date().toISOString()
): DigitalProduct {
  const safeId =
    product.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) ||
    `prod-${Date.now()}`;
  const rawTitle = cleanStr(product.title, 140);
  const title = rawTitle.length >= 3 ? rawTitle : 'Digital Product';
  const rawSlug = slugify(product.slug || title || safeId) || `product-${Date.now()}`;
  const safeSlug = rawSlug.slice(0, 160);
  const shortDescRaw = cleanStr(product.shortDescription, 400);
  const shortDescription =
    shortDescRaw.length >= 15
      ? shortDescRaw
      : `${title} — digital download from TiyaSo Advisory.`.slice(0, 400);

  const safePrice = Number.isFinite(product.price)
    ? Math.min(10000000, Math.max(0, Math.round(product.price)))
    : 0;
  const safeOriginalPrice =
    typeof product.originalPrice === 'number' &&
    Number.isFinite(product.originalPrice) &&
    product.originalPrice > 0
      ? Math.min(10000000, Math.round(product.originalPrice))
      : null;

  const rawDl = cleanStr(product.downloadUrl, 600);
  const safeDownloadUrl = rawDl && validateSafeUrl(rawDl) ? rawDl : '';

  const out: DigitalProduct = {
    id: safeId,
    title,
    slug: safeSlug.length >= 3 ? safeSlug : `prod-${Date.now()}`,
    category: VALID_CATEGORIES.includes(product.category)
      ? product.category
      : 'pdf',
    shortDescription,
    fullDescription: cleanStr(product.fullDescription, 3000) || shortDescription,
    price: safePrice,
    originalPrice: safeOriginalPrice,
    currency: cleanStr(product.currency, 10, 'INR') || 'INR',
    fileFormat: cleanStr(product.fileFormat, 80, 'PDF') || 'PDF',
    fileSize: cleanStr(product.fileSize, 40),
    version: cleanStr(product.version, 40),
    licenseType:
      cleanStr(product.licenseType, 100, 'Single Organization License') ||
      'Single Organization License',
    deliveryMethod: VALID_DELIVERY_METHODS.includes(product.deliveryMethod)
      ? product.deliveryMethod
      : 'email_and_whatsapp',
    downloadUrl: safeDownloadUrl,
    previewHighlights: Array.isArray(product.previewHighlights)
      ? product.previewHighlights
          .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
          .map((h) => h.trim().slice(0, 220))
          .slice(0, 20)
      : [],
    systemRequirements: cleanStr(product.systemRequirements, 260),
    coverImage:
      typeof product.coverImage === 'string'
        ? product.coverImage.trim().slice(0, 450000)
        : '',
    badgeText: cleanStr(product.badgeText, 40),
    featured: Boolean(product.featured),
    isPublished: Boolean(product.isPublished),
    isActive: Boolean(product.isActive),
    displayOrder: Math.min(
      500,
      Math.max(1, Math.round(Number(product.displayOrder) || 1))
    ),
    createdAt: cleanStr(product.createdAt, 64) || updatedAtIso,
    updatedAt: cleanStr(updatedAtIso, 64) || new Date().toISOString(),
  };

  if (
    product.vertical &&
    (VALID_VERTICALS as readonly string[]).includes(product.vertical)
  ) {
    out.vertical = product.vertical;
  }

  return out;
}

/**
 * Produces a strict Firestore-compliant DigitalOrder payload matching
 * `firebase-blueprint.json` and `firestore.rules` (`isValidDigitalOrder`) verbatim.
 */
export function sanitizeDigitalOrderPayload(
  order: DigitalOrder,
  updatedAtIso = order.updatedAt || new Date().toISOString()
): DigitalOrder {
  const safeId =
    order.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) ||
    `ord-${Date.now()}`;
  const items: DigitalOrderItem[] = (Array.isArray(order.items) ? order.items : [])
    .slice(0, 25)
    .map((item) => {
      const qty = Math.min(20, Math.max(1, Math.round(Number(item.quantity) || 1)));
      const unitPrice = Math.min(
        10000000,
        Math.max(0, Math.round(Number(item.unitPrice) || 0))
      );
      const rawDownloadUrl =
        typeof item.downloadUrl === 'string' ? item.downloadUrl.trim().slice(0, 600) : '';
      return {
        productId: cleanStr(item.productId, 128, 'prod'),
        title: cleanStr(item.title, 140, 'Digital Product'),
        category: VALID_CATEGORIES.includes(item.category) ? item.category : 'pdf',
        fileFormat: cleanStr(item.fileFormat, 80, 'PDF'),
        unitPrice,
        quantity: qty,
        lineTotal: unitPrice * qty,
        ...(rawDownloadUrl ? { downloadUrl: rawDownloadUrl } : {}),
      };
    });

  const computedSubtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const discountAmount = Math.min(
    computedSubtotal,
    Math.max(0, Math.round(Number(order.discountAmount) || 0))
  );
  const totalAmount = Math.max(0, computedSubtotal - discountAmount);

  return {
    id: safeId,
    referenceCode: cleanStr(order.referenceCode, 40) || `TSO-${Date.now()}`,
    customerName: cleanStr(order.customerName, 120),
    customerEmail: cleanStr(order.customerEmail, 160),
    customerPhone: cleanStr(order.customerPhone, 24),
    organization: cleanStr(order.organization, 160),
    city: cleanStr(order.city, 80),
    items,
    subtotal: computedSubtotal,
    discountAmount,
    totalAmount,
    currency: cleanStr(order.currency, 10, 'INR') || 'INR',
    paymentMethod: VALID_PAYMENT_METHODS.includes(order.paymentMethod)
      ? order.paymentMethod
      : 'razorpay',
    paymentReference: cleanStr(order.paymentReference, 120),
    notes: cleanStr(order.notes, 1500),
    status: VALID_ORDER_STATUSES.includes(order.status)
      ? order.status
      : 'Pending Payment',
    createdAt: cleanStr(order.createdAt, 64) || updatedAtIso,
    updatedAt: cleanStr(updatedAtIso, 64) || new Date().toISOString(),
  };
}

export function buildOrderWhatsAppMessage(order: DigitalOrder): string {
  const itemLines = order.items
    .map(
      (i, idx) =>
        `${idx + 1}. ${i.title} (${i.fileFormat}) x${i.quantity} — ${formatInrPrice(i.lineTotal)}`
    )
    .join('\n');
  const paymentLabel = getPaymentGatewayLabel(order.paymentMethod);

  return [
    `Hello TiyaSo Advisory Digital Shop,`,
    `Order Reference: ${order.referenceCode}`,
    `Buyer: ${order.customerName} (${order.customerEmail}, ${order.customerPhone})`,
    order.organization ? `Organization: ${order.organization}` : '',
    `Payment Gateway: ${paymentLabel}${order.paymentReference ? ` | Payment ID: ${order.paymentReference}` : ''}`,
    `Total Amount: ${formatInrPrice(order.totalAmount)}`,
    `Items:`,
    itemLines,
    `Thank you for your digital order.`,
  ]
    .filter(Boolean)
    .join('\n');
}
