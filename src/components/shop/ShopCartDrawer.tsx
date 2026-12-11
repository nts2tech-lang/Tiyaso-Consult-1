import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileDown,
  Lock,
  Mail,
  Minus,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import type { DigitalOrder, PaymentGatewayId } from '../../types/advisory';
import {
  buildDownloadReceiptText,
  isOrderUnlockedForDownload,
  resolveOrderDownloadItems,
} from '../../utils/paymentDownloads';
import {
  getPaymentGatewayLabel,
  resolveCheckoutGateways,
  validateGatewayCheckoutUrl,
} from '../../utils/paymentGateways';
import {
  computeCartTotals,
  formatInrPrice,
  validateShopCheckoutInput,
} from '../../utils/shop';

export interface PaymentSessionFeedback {
  provider: PaymentGatewayId;
  providerName: string;
  flow:
    | 'razorpay_checkout'
    | 'cashfree_checkout'
    | 'form_post'
    | 'redirect'
    | 'hosted_link'
    | 'paytm_ready'
    | 'credentials_pending'
    | 'verified';
  redirectUrl?: string;
  message?: string;
  paymentReference?: string;
  emailSent?: boolean;
  emailMessage?: string;
  downloadToken?: string;
}

interface ShopCartDrawerProps {
  isOpen: boolean;
  initialTab?: 'cart' | 'orders';
  externalConfirmed?: {
    order: DigitalOrder;
    paymentSession: PaymentSessionFeedback;
  } | null;
  onClearExternalConfirmed?: () => void;
  onClose: () => void;
}

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  Cashfree?: (config: { mode: 'sandbox' | 'production' }) => {
    checkout: (opts: { paymentSessionId: string; redirectTarget: string }) => Promise<unknown>;
  };
}

function loadCheckoutScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load payment gateway checkout script.'));
    document.head.appendChild(script);
  });
}

function submitHiddenGatewayForm(actionUrl: string, fields: Record<string, string>): void {
  if (validateGatewayCheckoutUrl(actionUrl) !== null) {
    throw new Error('Blocked unsafe payment gateway form URL.');
  }
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = actionUrl;
  form.style.display = 'none';
  for (const [key, value] of Object.entries(fields)) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

function triggerTextFileDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ShopCartDrawer({
  isOpen,
  initialTab = 'cart',
  externalConfirmed = null,
  onClearExternalConfirmed,
  onClose,
}: ShopCartDrawerProps) {
  const {
    digitalProducts,
    shopCart,
    recentCustomerOrders,
    paymentGateways,
    siteConfig,
    updateShopCartQuantity,
    removeFromShopCart,
    submitDigitalOrder,
    markCustomerOrderVerified,
  } = useAdvisory();

  const drawerRef = useRef<HTMLDivElement>(null);
  const [drawerTab, setDrawerTab] = useState<'cart' | 'orders'>(initialTab);
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [confirmedOrder, setConfirmedOrder] = useState<DigitalOrder | null>(null);
  const [paymentSession, setPaymentSession] = useState<PaymentSessionFeedback | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  const enabledGateways = useMemo(
    () => resolveCheckoutGateways(paymentGateways),
    [paymentGateways]
  );

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [city, setCity] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentGatewayId>(
    () => enabledGateways[0]?.id ?? 'razorpay'
  );
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (externalConfirmed) {
      setDrawerTab('cart');
      setStep('confirmed');
      setConfirmedOrder(externalConfirmed.order);
      setPaymentSession(externalConfirmed.paymentSession);
      return;
    }
    setDrawerTab(initialTab);
  }, [isOpen, initialTab, externalConfirmed]);

  useEffect(() => {
    if (enabledGateways.length === 0) return;
    if (!enabledGateways.some((gw) => gw.id === paymentMethod)) {
      setPaymentMethod(enabledGateways[0].id);
    }
  }, [enabledGateways, paymentMethod]);

  useDialogA11y({
    isOpen,
    onClose,
    containerRef: drawerRef,
  });

  const totals = useMemo(
    () => computeCartTotals(shopCart, digitalProducts),
    [shopCart, digitalProducts]
  );

  const buildOrderEmailPayload = (order: DigitalOrder, paymentReference = '') => ({
    referenceCode: order.referenceCode,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    totalAmount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    paymentReference: paymentReference || order.paymentReference || '',
    items: order.items.map((item) => {
      const prod = digitalProducts.find((p) => p.id === item.productId);
      return {
        title: item.title,
        fileFormat: item.fileFormat,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        downloadUrl: prod?.downloadUrl || item.downloadUrl || '',
      };
    }),
  });

  if (!isOpen) return null;

  const selectedGateway =
    enabledGateways.find((g) => g.id === paymentMethod) ?? enabledGateways[0] ?? null;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (totals.totalAmount > 0 && !selectedGateway) {
      setFormError(
        'No online payment gateway is currently enabled. Enable Razorpay, Cashfree, Paytm, PayU Money, PhonePe, or Instamojo in Admin -> Payment Gateways.'
      );
      return;
    }

    const activeGatewayId: PaymentGatewayId = selectedGateway?.id ?? 'razorpay';
    const validationErr = validateShopCheckoutInput(
      {
        customerName,
        customerEmail,
        customerPhone,
        organization,
        city,
        paymentMethod: activeGatewayId,
        paymentReference: '',
        notes,
      },
      totals
    );
    if (validationErr) {
      setFormError(validationErr);
      return;
    }

    setSubmitting(true);
    setPaymentSession(null);

    try {
      const { order } = await submitDigitalOrder({
        customerName,
        customerEmail,
        customerPhone,
        organization,
        city,
        paymentMethod: activeGatewayId,
        paymentReference: '',
        notes,
      });

      setConfirmedOrder(order);

      if (order.totalAmount > 0 && selectedGateway) {
        const productSummary = order.items
          .map((item) => item.title)
          .join(', ')
          .slice(0, 140);

        const sessionResp = await fetch('/api/payments/create-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gatewayId: selectedGateway.id,
            mode: selectedGateway.mode,
            orderId: order.id,
            referenceCode: order.referenceCode,
            amountInr: order.totalAmount,
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            productSummary: productSummary || `Digital Order ${order.referenceCode}`,
            checkoutUrl: selectedGateway.checkoutUrl || '',
          }),
        });

        const sessionData = (await sessionResp.json().catch(() => ({}))) as {
          ok?: boolean;
          provider?: PaymentGatewayId;
          flow?: PaymentSessionFeedback['flow'];
          keyId?: string;
          razorpayOrderId?: string;
          amountPaise?: number;
          currency?: string;
          paymentSessionId?: string;
          environment?: 'sandbox' | 'production';
          actionUrl?: string;
          fields?: Record<string, string>;
          redirectUrl?: string;
          message?: string;
          error?: string;
        };

        if (!sessionResp.ok || !sessionData.ok) {
          setPaymentSession({
            provider: selectedGateway.id,
            providerName: selectedGateway.name,
            flow: 'credentials_pending',
            message:
              sessionData.error ||
              `${selectedGateway.name} checkout could not be initialized right now. Your order ${order.referenceCode} has been saved.`,
          });
        } else if (
          sessionData.flow === 'razorpay_checkout' &&
          sessionData.keyId &&
          sessionData.razorpayOrderId
        ) {
          setPaymentSession({
            provider: 'razorpay',
            providerName: selectedGateway.name,
            flow: 'razorpay_checkout',
            message: `Razorpay payment order ${sessionData.razorpayOrderId} initialized.`,
          });
          try {
            await loadCheckoutScript('https://checkout.razorpay.com/v1/checkout.js');
            const win = window as RazorpayWindow;
            if (win.Razorpay) {
              const rzp = new win.Razorpay({
                key: sessionData.keyId,
                amount: sessionData.amountPaise,
                currency: sessionData.currency || 'INR',
                name: siteConfig.brandName || 'TiyaSo Advisory',
                description: `Digital Order ${order.referenceCode}`,
                order_id: sessionData.razorpayOrderId,
                prefill: {
                  name: order.customerName,
                  email: order.customerEmail,
                  contact: order.customerPhone,
                },
                theme: { color: '#0B2559' },
                handler: async (response: RazorpayHandlerResponse) => {
                  try {
                    const verifyRes = await fetch('/api/payments/verify', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        gatewayId: 'razorpay',
                        orderId: order.id,
                        mode: selectedGateway.mode,
                        razorpayOrderId: response.razorpay_order_id,
                        razorpayPaymentId: response.razorpay_payment_id,
                        razorpaySignature: response.razorpay_signature,
                        orderDetails: buildOrderEmailPayload(
                          order,
                          response.razorpay_payment_id
                        ),
                      }),
                    });
                    const verifyData = (await verifyRes.json().catch(() => ({}))) as {
                      ok?: boolean;
                      verified?: boolean;
                      paymentReference?: string;
                      emailSent?: boolean;
                      emailMessage?: string;
                      downloadToken?: string;
                      error?: string;
                    };
                    if (verifyRes.ok && verifyData.verified) {
                      const updated = await markCustomerOrderVerified(order.id, {
                        paymentReference: verifyData.paymentReference,
                        status: 'Payment Verified',
                        emailSent: Boolean(verifyData.emailSent),
                      });
                      if (updated) {
                        setConfirmedOrder(updated);
                      } else {
                        setConfirmedOrder((prev) =>
                          prev
                            ? {
                                ...prev,
                                status: 'Payment Verified',
                                paymentReference:
                                  verifyData.paymentReference || prev.paymentReference,
                              }
                            : prev
                        );
                      }
                      setPaymentSession({
                        provider: 'razorpay',
                        providerName: selectedGateway.name,
                        flow: 'verified',
                        paymentReference: verifyData.paymentReference,
                        emailSent: Boolean(verifyData.emailSent),
                        emailMessage:
                          verifyData.emailMessage ||
                          `Download links emailed to ${order.customerEmail}.`,
                        downloadToken: verifyData.downloadToken,
                        message: `Payment verified securely via Razorpay (${verifyData.paymentReference}). Your downloads are unlocked below.`,
                      });
                    } else {
                      setPaymentSession({
                        provider: 'razorpay',
                        providerName: selectedGateway.name,
                        flow: 'credentials_pending',
                        message:
                          verifyData.error ||
                          'Payment captured; awaiting signature verification confirmation.',
                      });
                    }
                  } catch {
                    setPaymentSession({
                      provider: 'razorpay',
                      providerName: selectedGateway.name,
                      flow: 'credentials_pending',
                      message:
                        'Unable to reach verification endpoint. Please quote your order reference if payment was debited.',
                    });
                  }
                },
              });
              rzp.open();
            }
          } catch {
            setPaymentSession({
              provider: 'razorpay',
              providerName: selectedGateway.name,
              flow: 'credentials_pending',
              message:
                'Razorpay checkout script could not load in this browser. Your order has been recorded.',
            });
          }
        } else if (
          sessionData.flow === 'cashfree_checkout' &&
          sessionData.paymentSessionId
        ) {
          setPaymentSession({
            provider: 'cashfree',
            providerName: selectedGateway.name,
            flow: 'cashfree_checkout',
            message: 'Launching Cashfree secure checkout...',
          });
          try {
            await loadCheckoutScript('https://sdk.cashfree.com/js/v3/cashfree.js');
            const win = window as RazorpayWindow;
            if (win.Cashfree) {
              const cashfree = win.Cashfree({
                mode: sessionData.environment === 'production' ? 'production' : 'sandbox',
              });
              await cashfree.checkout({
                paymentSessionId: sessionData.paymentSessionId,
                redirectTarget: '_self',
              });
            }
          } catch {
            setPaymentSession({
              provider: 'cashfree',
              providerName: selectedGateway.name,
              flow: 'credentials_pending',
              message:
                'Cashfree checkout script could not load in this browser. Your order has been recorded.',
            });
          }
        } else if (
          sessionData.flow === 'form_post' &&
          sessionData.actionUrl &&
          sessionData.fields
        ) {
          setPaymentSession({
            provider: selectedGateway.id,
            providerName: selectedGateway.name,
            flow: 'form_post',
            message: `Redirecting to ${selectedGateway.name} secure payment page...`,
          });
          submitHiddenGatewayForm(sessionData.actionUrl, sessionData.fields);
        } else if (
          (sessionData.flow === 'redirect' || sessionData.flow === 'hosted_link') &&
          sessionData.redirectUrl &&
          validateGatewayCheckoutUrl(sessionData.redirectUrl) === null
        ) {
          setPaymentSession({
            provider: selectedGateway.id,
            providerName: selectedGateway.name,
            flow: sessionData.flow,
            redirectUrl: sessionData.redirectUrl,
            message:
              sessionData.message ||
              `Your ${selectedGateway.name} payment link is ready. Click below to complete payment securely.`,
          });
        } else {
          setPaymentSession({
            provider: selectedGateway.id,
            providerName: selectedGateway.name,
            flow: sessionData.flow || 'credentials_pending',
            message:
              sessionData.message ||
              `Order ${order.referenceCode} recorded for ${selectedGateway.name}.`,
          });
        }
      } else if (order.totalAmount === 0) {
        const verifiedFree = await markCustomerOrderVerified(order.id, {
          paymentReference: 'FREE-INSTANT-ACCESS',
          status: 'Delivered',
          emailSent: false,
        });
        if (verifiedFree) {
          setConfirmedOrder(verifiedFree);
        }
        try {
          const emailResp = await fetch('/api/payments/free-order-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: order.id,
              orderDetails: buildOrderEmailPayload(order, 'FREE-INSTANT-ACCESS'),
            }),
          });
          const emailData = (await emailResp.json().catch(() => ({}))) as {
            ok?: boolean;
            emailSent?: boolean;
            emailMessage?: string;
            downloadToken?: string;
          };
          setPaymentSession({
            provider: activeGatewayId,
            providerName: 'Free Instant Download',
            flow: 'verified',
            paymentReference: 'FREE-INSTANT-ACCESS',
            emailSent: Boolean(emailData.emailSent),
            emailMessage:
              emailData.emailMessage ||
              `Your downloads are ready on screen below and queued for ${order.customerEmail}.`,
            downloadToken: emailData.downloadToken,
            message: 'Free digital order confirmed. Your files are unlocked immediately.',
          });
        } catch {
          setPaymentSession({
            provider: activeGatewayId,
            providerName: 'Free Instant Download',
            flow: 'verified',
            paymentReference: 'FREE-INSTANT-ACCESS',
            emailSent: false,
            emailMessage:
              'Your files are unlocked on screen below. Download directly right now.',
            message: 'Free digital order confirmed. Your files are unlocked immediately.',
          });
        }
      }

      setStep('confirmed');
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setOrganization('');
      setCity('');
      setNotes('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to complete your order right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendDownloadEmail = async (order: DigitalOrder) => {
    if (!paymentSession?.downloadToken) return;
    setResendingEmail(true);
    try {
      const resp = await fetch('/api/payments/resend-download-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          downloadToken: paymentSession.downloadToken,
          orderDetails: buildOrderEmailPayload(
            order,
            paymentSession.paymentReference || order.paymentReference
          ),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        emailSent?: boolean;
        emailMessage?: string;
        error?: string;
      };
      setPaymentSession((prev) =>
        prev
          ? {
              ...prev,
              emailSent: Boolean(data.emailSent),
              emailMessage:
                data.emailMessage ||
                data.error ||
                (data.emailSent
                  ? `Download links re-sent to ${order.customerEmail}.`
                  : 'Unable to re-send email right now.'),
            }
          : prev
      );
    } catch {
      setPaymentSession((prev) =>
        prev
          ? {
              ...prev,
              emailSent: false,
              emailMessage: 'Unable to reach email server right now. Use direct downloads above.',
            }
          : prev
      );
    } finally {
      setResendingEmail(false);
    }
  };

  const renderDownloadLinksForOrder = (
    order: DigitalOrder,
    options?: { isVerifiedSession?: boolean; showEmailBanner?: boolean }
  ) => {
    const unlocked = isOrderUnlockedForDownload(order, Boolean(options?.isVerifiedSession));
    const resolvedItems = resolveOrderDownloadItems(
      order,
      digitalProducts,
      Boolean(options?.isVerifiedSession)
    );
    const unlockedItems = resolvedItems.filter((item) => item.unlocked);
    const directFiles = unlockedItems.filter((item) => Boolean(item.downloadUrl));

    if (!unlocked && directFiles.length === 0) {
      return (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-3.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Instant on-screen download buttons and your download email to{' '}
            <strong>{order.customerEmail}</strong> unlock automatically as soon as payment is verified.
          </span>
        </div>
      );
    }

    const handleDownloadReceipt = () => {
      const receiptText = buildDownloadReceiptText(
        order,
        resolvedItems,
        siteConfig.brandName || 'TiyaSo Advisory Consultation'
      );
      triggerTextFileDownload(`${order.referenceCode}-receipt-access.txt`, receiptText);
    };

    return (
      <div
        data-testid={`order-downloads-${order.id}`}
        className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold">
              Your Downloads Are Ready ({unlockedItems.length} item{unlockedItems.length === 1 ? '' : 's'})
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
            Unlocked
          </span>
        </div>

        <div className="space-y-2">
          {directFiles.map((dl) => (
            <a
              key={`${order.id}-${dl.productId}`}
              href={dl.downloadUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Download: {dl.title}</span>
            </a>
          ))}

          {directFiles.length < unlockedItems.length && (
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {directFiles.length === 0
                ? `Your digital package is prepared for ${order.customerEmail}. Download your verified Access Pass below; our desk also dispatches customized files directly to your email & WhatsApp.`
                : 'Any customized/manual-license item without a direct link above will also be sent directly to your email & WhatsApp.'}
            </p>
          )}

          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="w-full h-9 px-3.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0B1528] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Download Order Receipt &amp; Access Pass</span>
          </button>
        </div>

        {options?.showEmailBanner && (
          <div className="pt-2.5 border-t border-emerald-200/80 dark:border-emerald-900/60 space-y-2">
            <div className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200">
              <Mail
                className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="leading-relaxed">
                {paymentSession?.emailMessage ||
                  `Download copy sent to ${order.customerEmail}. Check your inbox and spam folder.`}
              </span>
            </div>
            {paymentSession?.downloadToken && (
              <button
                type="button"
                disabled={resendingEmail}
                onClick={() => void handleResendDownloadEmail(order)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${resendingEmail ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {resendingEmail
                    ? 'Sending Download Email...'
                    : `Resend Download Email to ${order.customerEmail}`}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
      setPaymentSession(null);
      onClearExternalConfirmed?.();
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-cart-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full bg-white dark:bg-[#0B1528] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="shop-cart-drawer-title"
              className="font-serif text-xl text-[#0B2559] dark:text-white"
            >
              {drawerTab === 'orders'
                ? 'My Digital Orders'
                : step === 'confirmed'
                  ? paymentSession?.flow === 'verified'
                    ? 'Payment Verified'
                    : 'Order Created'
                  : step === 'checkout'
                    ? 'Online Gateway Checkout'
                    : 'Your Shopping Bag'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {drawerTab === 'orders'
                ? `${recentCustomerOrders.length} recent order(s) on this device`
                : step === 'confirmed' && confirmedOrder
                  ? `Ref ${confirmedOrder.referenceCode} · ${formatInrPrice(confirmedOrder.totalAmount)}`
                  : totals.itemCount === 0
                    ? 'Your shopping bag is currently empty'
                    : `${totals.itemCount} item(s) · ${formatInrPrice(totals.totalAmount)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-[#081021] border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDrawerTab('cart');
              if (step === 'confirmed') setStep('cart');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              drawerTab === 'cart'
                ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            Shopping Bag ({totals.itemCount})
          </button>
          <button
            type="button"
            onClick={() => setDrawerTab('orders')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              drawerTab === 'orders'
                ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            My Orders ({recentCustomerOrders.length})
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {drawerTab === 'orders' ? (
            recentCustomerOrders.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <Receipt
                  className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No recent orders yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Orders you place from the Digital Shop will appear here with their reference number, payment gateway, and delivery links.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentCustomerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/50 dark:bg-[#0F1B33]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                          {ord.referenceCode}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {new Date(ord.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {' · '}
                          {getPaymentGatewayLabel(ord.paymentMethod)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {ord.status}
                      </span>
                    </div>

                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200 border-t border-slate-200 dark:border-slate-700/80 pt-2.5">
                      {ord.items.map((item) => (
                        <li
                          key={`${ord.id}-${item.productId}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate">
                            {item.title} × {item.quantity}
                          </span>
                          <span className="font-medium tabular-nums shrink-0">
                            {formatInrPrice(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between text-xs font-semibold text-[#0B2559] dark:text-white border-t border-slate-200 dark:border-slate-700/80 pt-2.5">
                      <span>Total</span>
                      <span className="tabular-nums">{formatInrPrice(ord.totalAmount)}</span>
                    </div>

                    {renderDownloadLinksForOrder(ord)}
                  </div>
                ))}
              </div>
            )
          ) : step === 'confirmed' && confirmedOrder ? (
            <div className="space-y-5" data-testid="shop-order-confirmed">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 space-y-2.5">
                <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <h3 className="text-base font-semibold">
                    {paymentSession?.flow === 'verified'
                      ? `Payment Verified · ${confirmedOrder.referenceCode}`
                      : `Order ${confirmedOrder.referenceCode} Recorded`}
                  </h3>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  Thank you, <span className="font-semibold">{confirmedOrder.customerName}</span>.
                  Your digital order has been created via{' '}
                  <span className="font-semibold">
                    {getPaymentGatewayLabel(confirmedOrder.paymentMethod)}
                  </span>{' '}
                  for delivery to{' '}
                  <span className="font-semibold">{confirmedOrder.customerEmail}</span>.
                </p>
                {paymentSession?.paymentReference && (
                  <p className="text-xs font-mono text-emerald-800 dark:text-emerald-300">
                    Gateway Payment ID: {paymentSession.paymentReference}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Order Receipt Summary
                  </h4>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                    <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                    {getPaymentGatewayLabel(confirmedOrder.paymentMethod)}
                  </span>
                </div>
                <ul className="space-y-2 text-sm">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 leading-snug">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.fileFormat} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold text-[#0B2559] dark:text-white tabular-nums shrink-0">
                        {formatInrPrice(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-base font-semibold text-[#0B2559] dark:text-white">
                  <span>Total Payable</span>
                  <span className="tabular-nums">
                    {formatInrPrice(confirmedOrder.totalAmount)}
                  </span>
                </div>
              </div>

              {renderDownloadLinksForOrder(confirmedOrder, {
                isVerifiedSession: paymentSession?.flow === 'verified',
                showEmailBanner:
                  paymentSession?.flow === 'verified' ||
                  confirmedOrder.totalAmount === 0 ||
                  confirmedOrder.status === 'Payment Verified' ||
                  confirmedOrder.status === 'Delivered',
              })}

              {confirmedOrder.totalAmount > 0 && paymentSession && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F1B33] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0B2559] dark:text-white">
                    <ShieldCheck className="w-4 h-4 text-[#C8921F] shrink-0" aria-hidden="true" />
                    <span>{paymentSession.providerName} Checkout Status</span>
                  </div>
                  {paymentSession.message && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {paymentSession.message}
                    </p>
                  )}
                  {paymentSession.redirectUrl &&
                    validateGatewayCheckoutUrl(paymentSession.redirectUrl) === null && (
                      <a
                        href={paymentSession.redirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-11 px-4 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <span>Pay Now on {paymentSession.providerName}</span>
                        <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setStep('cart');
                  setConfirmedOrder(null);
                  setPaymentSession(null);
                  onClose();
                }}
                className="w-full h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Continue Browsing Digital Shop
              </button>
            </div>
          ) : totals.lines.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag
                className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Your shopping bag is empty
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Add PDF playbooks, editable legal documents, software tools, or financial templates to proceed.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 h-10 px-5 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
              >
                Explore Products
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form onSubmit={handleCheckoutSubmit} className="space-y-4" noValidate>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {totals.itemCount} Digital Item(s)
                </span>
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline"
                >
                  Edit Bag
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300"
                >
                  {formError}
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="shop-checkout-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    id="shop-checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Rajesh Kumar"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8921F]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="shop-checkout-email"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
                    >
                      Delivery Email *
                    </label>
                    <input
                      id="shop-checkout-email"
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@organization.in"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8921F]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="shop-checkout-phone"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="shop-checkout-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8921F]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="shop-checkout-org"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
                    >
                      Organization / School / NGO
                    </label>
                    <input
                      id="shop-checkout-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Optional"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8921F]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="shop-checkout-city"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
                    >
                      City
                    </label>
                    <input
                      id="shop-checkout-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., New Delhi"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8921F]"
                    />
                  </div>
                </div>

                {totals.totalAmount > 0 && (
                  <fieldset className="space-y-2 pt-1">
                    <legend className="text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#C8921F]" aria-hidden="true" />
                      <span>Select Online Payment Gateway *</span>
                    </legend>
                    {enabledGateways.length === 0 ? (
                      <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          No payment gateway is currently active. Store administrators can enable Razorpay, Cashfree, Paytm, PayU Money, PhonePe, or Instamojo in Admin -&gt; Payment Gateways.
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2">
                        {enabledGateways.map((gw) => {
                          const isSelected = paymentMethod === gw.id;
                          return (
                            <label
                              key={gw.id}
                              className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                                isSelected
                                  ? 'border-[#0B2559] dark:border-[#E0A82E] bg-slate-50 dark:bg-[#0F1B33]'
                                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="paymentMethod"
                                value={gw.id}
                                checked={isSelected}
                                onChange={() => setPaymentMethod(gw.id)}
                                className="mt-0.5 accent-[#0B2559] dark:accent-[#C8921F]"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                    {gw.name}
                                  </span>
                                  {gw.mode === 'test' && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                                      Sandbox
                                    </span>
                                  )}
                                </div>
                                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {gw.checkoutDescription}
                                </span>
                                {gw.supportedModes.length > 0 && (
                                  <span className="block text-[10px] font-medium text-slate-400 dark:text-slate-500 mt-1">
                                    {gw.supportedModes.join(' · ')}
                                  </span>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </fieldset>
                )}

                <div>
                  <label
                    htmlFor="shop-checkout-notes"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
                  >
                    Customization or GST Invoice Note (Optional)
                  </label>
                  <textarea
                    id="shop-checkout-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add GSTIN or specific format request if needed"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8921F]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-sm font-semibold text-[#0B2559] dark:text-white">
                  <span>Order Total</span>
                  <span className="text-lg tabular-nums">
                    {formatInrPrice(totals.totalAmount)}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={submitting || (totals.totalAmount > 0 && enabledGateways.length === 0)}
                  className="w-full h-11 px-5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? 'Initiating Secure Payment...'
                      : totals.totalAmount > 0 && selectedGateway
                        ? `Pay ${formatInrPrice(totals.totalAmount)} via ${selectedGateway.name}`
                        : `Complete Free Download · ${formatInrPrice(totals.totalAmount)}`}
                  </span>
                  {!submitting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {totals.lines.map(({ product, quantity, lineTotal }) => (
                <div
                  key={product.id}
                  className="flex items-start gap-3.5 pb-4 border-b border-slate-200 dark:border-slate-800"
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[#0B2559] dark:text-white leading-snug">
                      {product.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {product.fileFormat}
                      {product.fileSize ? ` · ${product.fileSize}` : ''}
                    </p>
                    <div className="pt-1.5 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          onClick={() => updateShopCartQuantity(product.id, quantity - 1)}
                          aria-label={`Decrease quantity of ${product.title}`}
                          className="w-7 h-7 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateShopCartQuantity(product.id, quantity + 1)}
                          aria-label={`Increase quantity of ${product.title}`}
                          className="w-7 h-7 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromShopCart(product.id)}
                        aria-label={`Remove ${product.title} from bag`}
                        className="h-7 px-2 rounded-md text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 inline-flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[#0B2559] dark:text-white tabular-nums">
                      {formatInrPrice(lineTotal)}
                    </p>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <p className="text-[11px] text-slate-400 line-through tabular-nums">
                        {formatInrPrice(product.originalPrice * quantity)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Cart Footer */}
        {drawerTab === 'cart' && step === 'cart' && totals.lines.length > 0 && (
          <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#081021] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatInrPrice(totals.subtotal)}</span>
              </div>
              {totals.totalSavings > 0 && (
                <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Bundle / Launch Savings</span>
                  <span className="tabular-nums">−{formatInrPrice(totals.totalSavings)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-base font-semibold text-[#0B2559] dark:text-white pt-1.5 border-t border-slate-200 dark:border-slate-800">
                <span>Total</span>
                <span className="tabular-nums">{formatInrPrice(totals.totalAmount)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full h-11 px-5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
