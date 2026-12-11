import type {
  DigitalOrder,
  DigitalProduct,
  PaymentGatewayId,
} from '../types/advisory';
import { getPaymentGatewayLabel, isValidPaymentGatewayId } from './paymentGateways';
import { formatInrPrice } from './shop';
import { validateSafeUrl } from './validators';

export interface OrderDownloadItem {
  productId: string;
  title: string;
  fileFormat: string;
  fileSize: string;
  licenseType: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  downloadUrl: string;
  hasDirectFile: boolean;
  unlocked: boolean;
}

export interface EmailDownloadItemInput {
  title: string;
  fileFormat: string;
  quantity: number;
  unitPrice: number;
  downloadUrl?: string;
}

export interface DigitalDownloadEmailParams {
  brandName?: string;
  supportEmail?: string;
  supportPhone?: string;
  customerName: string;
  customerEmail: string;
  referenceCode: string;
  paymentMethod: string;
  paymentReference?: string;
  totalAmount: number;
  items: EmailDownloadItemInput[];
  shopUrl?: string;
}

export interface ShopReturnQuery {
  gateway: PaymentGatewayId;
  orderRef: string;
  cashfreeOrderId?: string;
  paymentId?: string;
  status?: 'success' | 'failed' | 'pending';
}

export function escapeEmailHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates that a download URL is a safe public http(s) link and blocks
 * javascript:/data: schemes and private/loopback hostnames.
 */
export function isSafePublicDownloadUrl(raw: string | undefined | null): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.length > 600) return false;
  if (!validateSafeUrl(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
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
      return false;
    }
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Determines whether a digital order is unlocked for instant on-screen downloads.
 * Free orders (totalAmount === 0), verified payments, and delivered orders unlock immediately.
 */
export function isOrderUnlockedForDownload(
  order: Pick<DigitalOrder, 'totalAmount' | 'status'>,
  isVerifiedSession = false
): boolean {
  if (order.status === 'Cancelled') return false;
  if (order.totalAmount <= 0) return true;
  if (isVerifiedSession) return true;
  return order.status === 'Payment Verified' || order.status === 'Delivered';
}

/**
 * Resolves every purchased item in an order with its validated download link
 * and unlock status for on-screen download cards and email delivery.
 */
export function resolveOrderDownloadItems(
  order: DigitalOrder,
  products: DigitalProduct[],
  isVerifiedSession = false
): OrderDownloadItem[] {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const orderUnlocked = isOrderUnlockedForDownload(order, isVerifiedSession);

  return order.items.map((item) => {
    const prod = productMap.get(item.productId);
    const rawUrl = prod?.downloadUrl?.trim() || item.downloadUrl?.trim() || '';
    const safeUrl = isSafePublicDownloadUrl(rawUrl) ? rawUrl : '';
    const itemUnlocked =
      order.status !== 'Cancelled' && (orderUnlocked || item.unitPrice <= 0);

    return {
      productId: item.productId,
      title: prod?.title || item.title,
      fileFormat: prod?.fileFormat || item.fileFormat,
      fileSize: prod?.fileSize || '',
      licenseType: prod?.licenseType || 'Single Organization License',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      downloadUrl: itemUnlocked ? safeUrl : '',
      hasDirectFile: Boolean(safeUrl),
      unlocked: itemUnlocked,
    };
  });
}

/**
 * Generates a plain-text Order Receipt & Digital Access Certificate that buyers
 * can download directly from the screen right after checkout/payment verification.
 */
export function buildDownloadReceiptText(
  order: DigitalOrder,
  items: OrderDownloadItem[],
  brandName = 'TiyaSo Advisory Consultation'
): string {
  const gatewayLabel = getPaymentGatewayLabel(order.paymentMethod);
  const lines: string[] = [
    '============================================================',
    `${brandName.toUpperCase()} — DIGITAL ORDER RECEIPT & ACCESS PASS`,
    '============================================================',
    `Order Reference : ${order.referenceCode}`,
    `Order Status    : ${order.status}`,
    `Date            : ${new Date(order.createdAt).toLocaleString('en-IN')}`,
    `Customer Name   : ${order.customerName}`,
    `Delivery Email  : ${order.customerEmail}`,
    `Phone           : ${order.customerPhone}`,
  ];

  if (order.organization) {
    lines.push(`Organization    : ${order.organization}`);
  }
  lines.push(`Payment Gateway : ${gatewayLabel}`);
  if (order.paymentReference) {
    lines.push(`Payment ID / Ref: ${order.paymentReference}`);
  }
  lines.push(`Total Paid      : ${formatInrPrice(order.totalAmount)}`);
  lines.push('');
  lines.push('PURCHASED DIGITAL PRODUCTS & DOWNLOAD LINKS');
  lines.push('------------------------------------------------------------');

  items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.title} (${item.fileFormat}${item.fileSize ? ` · ${item.fileSize}` : ''}) x${item.quantity} — ${formatInrPrice(item.lineTotal)}`
    );
    lines.push(`   License : ${item.licenseType}`);
    if (item.unlocked && item.downloadUrl) {
      lines.push(`   Download: ${item.downloadUrl}`);
    } else if (item.unlocked) {
      lines.push(
        '   Download: Delivery via Email & WhatsApp Desk (quote Order Reference above)'
      );
    } else {
      lines.push('   Download: Unlocks automatically once payment is verified');
    }
    lines.push('');
  });

  lines.push('============================================================');
  lines.push('Thank you for choosing TiyaSo Advisory Consultation (Tiyaso Pvt Ltd).');
  return lines.join('\n');
}

/**
 * Builds both plain-text and HTML-escaped branded Digital Product Download Email
 * payloads for Resend delivery after payment verification or Admin fulfillment.
 */
export function buildDigitalDownloadEmailContent(
  params: DigitalDownloadEmailParams
): { subject: string; text: string; html: string; downloadableCount: number } {
  const brand = (params.brandName || 'TiyaSo Advisory Consultation').trim();
  const gatewayLabel = getPaymentGatewayLabel(params.paymentMethod);
  const safeRef = params.referenceCode.trim();
  const safeCustomerName = params.customerName.trim() || 'Valued Client';
  const safePaymentRef = (params.paymentReference || '').trim();
  const safeShopUrl = isSafePublicDownloadUrl(params.shopUrl)
    ? params.shopUrl!.trim()
    : '';

  const normalizedItems = params.items.map((item) => {
    const validUrl = isSafePublicDownloadUrl(item.downloadUrl)
      ? item.downloadUrl!.trim()
      : '';
    return {
      title: item.title.trim() || 'Digital Product',
      fileFormat: item.fileFormat.trim() || 'Digital File',
      quantity: Math.max(1, Math.round(item.quantity || 1)),
      unitPrice: Math.max(0, Math.round(item.unitPrice || 0)),
      downloadUrl: validUrl,
    };
  });

  const downloadableCount = normalizedItems.filter((i) => Boolean(i.downloadUrl)).length;
  const subject = `Your Digital Downloads Are Ready (${safeRef}) | ${brand}`.slice(0, 180);

  const textLines: string[] = [
    `Dear ${safeCustomerName},`,
    '',
    `Thank you for your order with ${brand}. Your payment has been confirmed and your digital order is ready.`,
    '',
    `Order Reference : ${safeRef}`,
    `Payment Gateway : ${gatewayLabel}`,
    safePaymentRef ? `Payment ID      : ${safePaymentRef}` : '',
    `Total Amount    : ${formatInrPrice(params.totalAmount)}`,
    '',
    'Your Purchased Digital Products:',
    ...normalizedItems.map((item, idx) => {
      const base = `${idx + 1}. ${item.title} (${item.fileFormat}) x${item.quantity} — ${formatInrPrice(item.unitPrice * item.quantity)}`;
      return item.downloadUrl
        ? `${base}\n   Direct Download Link: ${item.downloadUrl}`
        : `${base}\n   Fulfillment: Our advisory desk will share your customized files directly on this email / WhatsApp.`;
    }),
    '',
    safeShopUrl ? `Re-open Digital Store: ${safeShopUrl}` : '',
    params.supportEmail || params.supportPhone
      ? `Need assistance? Contact ${[params.supportEmail, params.supportPhone].filter(Boolean).join(' · ')}`
      : '',
    '',
    'Warm regards,',
    `${brand} · Tiyaso Pvt Ltd`,
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  const itemsHtml = normalizedItems
    .map((item) => {
      const safeTitle = escapeEmailHtmlText(item.title);
      const safeFormat = escapeEmailHtmlText(item.fileFormat);
      const priceStr = escapeEmailHtmlText(
        formatInrPrice(item.unitPrice * item.quantity)
      );
      const downloadAction = item.downloadUrl
        ? `<div style="margin-top:10px;">
             <a href="${escapeEmailHtmlText(item.downloadUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:9px 16px;background:#059669;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;border-radius:6px;">
               Download File
             </a>
           </div>`
        : `<div style="margin-top:8px;font-size:12px;color:#475569;">
             Our desk will share your license/file package directly on this email &amp; WhatsApp.
           </div>`;

      return `<div style="padding:14px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:10px;background:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div>
            <div style="font-size:14px;font-weight:600;color:#0b2559;">${safeTitle}</div>
            <div style="font-size:12px;color:#64748b;margin-top:2px;">${safeFormat} · Qty ${item.quantity} · ${priceStr}</div>
          </div>
        </div>
        ${downloadAction}
      </div>`;
    })
    .join('');

  const paymentMetaHtml = safePaymentRef
    ? `<div style="font-size:12px;color:#334155;margin-top:4px;">Payment ID: <strong style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escapeEmailHtmlText(safePaymentRef)}</strong></div>`
    : '';

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#061229;padding:22px 24px;border-bottom:3px solid #c8921f;">
        <div style="font-size:11px;font-weight:600;color:#e0a82e;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">${escapeEmailHtmlText(brand)} · Digital Store</div>
        <div style="font-size:20px;font-weight:700;color:#ffffff;">Your Digital Downloads Are Ready</div>
      </div>
      <div style="padding:24px;">
        <p style="margin:0 0 12px;color:#334155;font-size:14px;line-height:1.6;">
          Dear <strong>${escapeEmailHtmlText(safeCustomerName)}</strong>,
        </p>
        <p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:1.6;">
          Thank you for your purchase. Your payment via <strong>${escapeEmailHtmlText(gatewayLabel)}</strong> is confirmed, and your digital files are ready below.
        </p>
        <div style="margin:0 0 18px;padding:14px 16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;">
          <div style="font-size:11px;font-weight:600;color:#64748b;margin-bottom:4px;">Order Reference Code</div>
          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:16px;font-weight:700;color:#0b2559;">${escapeEmailHtmlText(safeRef)}</div>
          <div style="font-size:12px;color:#334155;margin-top:6px;">Total Paid: <strong>${escapeEmailHtmlText(formatInrPrice(params.totalAmount))}</strong></div>
          ${paymentMetaHtml}
        </div>
        <div style="font-size:12px;font-weight:700;color:#0b2559;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;">
          Purchased Files
        </div>
        ${itemsHtml}
        <p style="margin:18px 0 0;color:#475569;font-size:12px;line-height:1.6;">
          Please save this email for future re-downloads. Quote order reference <strong>${escapeEmailHtmlText(safeRef)}</strong> if you need customization or GST invoice support.
        </p>
      </div>
      <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
        ${escapeEmailHtmlText(brand)} · Powered by Tiyaso Pvt Ltd
      </div>
    </div>
  </body>
</html>`;

  return {
    subject,
    text: textLines.join('\n'),
    html,
    downloadableCount,
  };
}

/**
 * Parses payment gateway redirect return query parameters on /shop so buyers
 * returning from Cashfree, PayU, PhonePe, or Instamojo immediately unlock
 * their downloads on screen and receive their download email.
 */
export function parseShopReturnQuery(search: string): ShopReturnQuery | null {
  if (!search || search.length < 4) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawGateway = (params.get('gateway') || '').trim().toLowerCase();
  if (!isValidPaymentGatewayId(rawGateway)) return null;

  const ref = (params.get('ref') || params.get('order_id') || '').trim();
  const cashfreeOrderId = (params.get('order_id') || '').trim() || undefined;
  const paymentId =
    (params.get('payment_id') || params.get('payment_request_id') || params.get('mihpayid') || '').trim() ||
    undefined;
  const rawStatus = (
    params.get('status') ||
    params.get('payment_status') ||
    ''
  )
    .trim()
    .toLowerCase();

  let status: 'success' | 'failed' | 'pending' | undefined;
  if (rawStatus === 'success' || rawStatus === 'credit' || rawStatus === 'paid') {
    status = 'success';
  } else if (rawStatus === 'failed' || rawStatus === 'failure' || rawStatus === 'cancelled') {
    status = 'failed';
  } else if (rawStatus) {
    status = 'pending';
  }

  if (!ref && !cashfreeOrderId && !paymentId) return null;
  return {
    gateway: rawGateway,
    orderRef: ref || cashfreeOrderId || '',
    cashfreeOrderId,
    paymentId,
    status,
  };
}
