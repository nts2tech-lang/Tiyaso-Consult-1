import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  FileCheck2,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { DigitalProductCover } from '../components/shop/DigitalProductCover';
import {
  ShopCartDrawer,
  type PaymentSessionFeedback,
} from '../components/shop/ShopCartDrawer';
import { ShopProductModal } from '../components/shop/ShopProductModal';
import { useAdvisory } from '../context/AdvisoryContext';
import { SHOP_CATEGORIES } from '../data/shopProducts';
import type {
  DigitalOrder,
  DigitalProduct,
  DigitalProductCategory,
} from '../types/advisory';
import { parseShopReturnQuery } from '../utils/paymentDownloads';
import { getPaymentGatewayLabel } from '../utils/paymentGateways';
import {
  computeCartTotals,
  computeDiscountPercent,
  filterAndSortDigitalProducts,
  formatInrPrice,
  getDigitalCategoryLabel,
  type ShopSortOption,
} from '../utils/shop';

export function ShopPage() {
  const {
    digitalProducts,
    shopCart,
    recentCustomerOrders,
    paymentGateways,
    siteConfig,
    addToShopCart,
    markCustomerOrderVerified,
    navigate,
  } = useAdvisory();

  const [selectedCategory, setSelectedCategory] = useState<
    DigitalProductCategory | 'all'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ShopSortOption>('featured');
  const [activeProduct, setActiveProduct] = useState<DigitalProduct | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [cartDrawerTab, setCartDrawerTab] = useState<'cart' | 'orders'>('cart');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [externalConfirmed, setExternalConfirmed] = useState<{
    order: DigitalOrder;
    paymentSession: PaymentSessionFeedback;
  } | null>(null);
  const handledReturnRef = useRef(false);

  // Verify redirect-based gateway returns (Cashfree, PhonePe, Instamojo, PayU)
  // and immediately unlock downloads on screen + trigger email delivery.
  useEffect(() => {
    if (handledReturnRef.current || typeof window === 'undefined') return;
    const parsedReturn = parseShopReturnQuery(window.location.search);
    if (!parsedReturn) return;
    handledReturnRef.current = true;

    const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
    window.history.replaceState({}, '', cleanUrl);

    const matchedOrder = recentCustomerOrders.find(
      (ord) =>
        ord.referenceCode.toLowerCase() === parsedReturn.orderRef.toLowerCase() ||
        ord.referenceCode.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase() ===
          parsedReturn.orderRef.toLowerCase()
    );
    if (!matchedOrder) {
      setCartDrawerTab('orders');
      setCartDrawerOpen(true);
      return;
    }

    const gatewayConfig = paymentGateways.find((g) => g.id === parsedReturn.gateway);
    const providerName = gatewayConfig?.name || getPaymentGatewayLabel(parsedReturn.gateway);
    const mode = gatewayConfig?.mode === 'live' ? 'live' : 'test';

    const orderDetails = {
      referenceCode: matchedOrder.referenceCode,
      customerName: matchedOrder.customerName,
      customerEmail: matchedOrder.customerEmail,
      totalAmount: matchedOrder.totalAmount,
      paymentMethod: matchedOrder.paymentMethod,
      paymentReference: parsedReturn.paymentId || matchedOrder.paymentReference || '',
      items: matchedOrder.items.map((item) => {
        const prod = digitalProducts.find((p) => p.id === item.productId);
        return {
          title: item.title,
          fileFormat: item.fileFormat,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          downloadUrl: prod?.downloadUrl || '',
        };
      }),
    };

    const verifyReturn = async () => {
      if (parsedReturn.status === 'failed') {
        setExternalConfirmed({
          order: matchedOrder,
          paymentSession: {
            provider: parsedReturn.gateway,
            providerName,
            flow: 'credentials_pending',
            message: `${providerName} reported that the payment was not completed. You can retry checkout anytime using order reference ${matchedOrder.referenceCode}.`,
          },
        });
        setCartDrawerOpen(true);
        return;
      }

      if (
        parsedReturn.gateway === 'cashfree' ||
        parsedReturn.gateway === 'phonepe' ||
        (parsedReturn.gateway === 'instamojo' && parsedReturn.paymentId)
      ) {
        try {
          const verifyResp = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              gatewayId: parsedReturn.gateway,
              orderId: matchedOrder.id,
              mode,
              ...(parsedReturn.gateway === 'cashfree'
                ? { cashfreeOrderId: parsedReturn.cashfreeOrderId || parsedReturn.orderRef }
                : {}),
              ...(parsedReturn.gateway === 'phonepe'
                ? { phonepeTransactionId: parsedReturn.orderRef.replace(/[^a-zA-Z0-9_-]/g, '') }
                : {}),
              ...(parsedReturn.gateway === 'instamojo'
                ? { instamojoPaymentId: parsedReturn.paymentId }
                : {}),
              orderDetails,
            }),
          });
          const data = (await verifyResp.json().catch(() => ({}))) as {
            ok?: boolean;
            verified?: boolean;
            paymentReference?: string;
            emailSent?: boolean;
            emailMessage?: string;
            downloadToken?: string;
            error?: string;
          };
          if (verifyResp.ok && data.verified) {
            const updated = await markCustomerOrderVerified(matchedOrder.id, {
              paymentReference: data.paymentReference,
              status: 'Payment Verified',
              emailSent: Boolean(data.emailSent),
            });
            setExternalConfirmed({
              order: updated || {
                ...matchedOrder,
                status: 'Payment Verified',
                paymentReference: data.paymentReference || matchedOrder.paymentReference,
              },
              paymentSession: {
                provider: parsedReturn.gateway,
                providerName,
                flow: 'verified',
                paymentReference: data.paymentReference,
                emailSent: Boolean(data.emailSent),
                emailMessage:
                  data.emailMessage ||
                  `Download links emailed to ${matchedOrder.customerEmail}.`,
                downloadToken: data.downloadToken,
                message: `Payment verified securely via ${providerName}. Your downloads are unlocked below.`,
              },
            });
            setCartDrawerOpen(true);
            return;
          }
          setExternalConfirmed({
            order: matchedOrder,
            paymentSession: {
              provider: parsedReturn.gateway,
              providerName,
              flow: 'credentials_pending',
              message:
                data.error ||
                `${providerName} payment is still pending settlement confirmation for ${matchedOrder.referenceCode}.`,
            },
          });
          setCartDrawerOpen(true);
          return;
        } catch {
          // Fall through to pending confirmation view
        }
      }

      setExternalConfirmed({
        order: matchedOrder,
        paymentSession: {
          provider: parsedReturn.gateway,
          providerName,
          flow: 'credentials_pending',
          message: `Returned from ${providerName} for order ${matchedOrder.referenceCode}. Once settlement is confirmed, your downloads unlock automatically.`,
        },
      });
      setCartDrawerOpen(true);
    };

    void verifyReturn();
  }, [recentCustomerOrders, paymentGateways, digitalProducts, markCustomerOrderVerified]);

  const publishedProducts = useMemo(
    () => digitalProducts.filter((p) => p.isPublished && p.isActive),
    [digitalProducts]
  );

  const visibleProducts = useMemo(
    () =>
      filterAndSortDigitalProducts(publishedProducts, {
        category: selectedCategory,
        searchQuery,
        sortBy,
      }),
    [publishedProducts, selectedCategory, searchQuery, sortBy]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: publishedProducts.length };
    for (const cat of SHOP_CATEGORIES) {
      if (cat.id !== 'all') {
        counts[cat.id] = publishedProducts.filter((p) => p.category === cat.id).length;
      }
    }
    return counts;
  }, [publishedProducts]);

  const cartTotals = useMemo(
    () => computeCartTotals(shopCart, publishedProducts),
    [shopCart, publishedProducts]
  );

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of shopCart) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [shopCart]);

  const handleQuickAdd = (productId: string) => {
    addToShopCart(productId, 1);
    setJustAddedId(productId);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === productId ? null : curr));
    }, 1400);
  };

  const handleBuyNow = (productId: string) => {
    if (!cartQtyMap.has(productId)) {
      addToShopCart(productId, 1);
    }
    setActiveProduct(null);
    setCartDrawerTab('cart');
    setCartDrawerOpen(true);
  };

  const openBagDrawer = (tab: 'cart' | 'orders' = 'cart') => {
    setCartDrawerTab(tab);
    setCartDrawerOpen(true);
  };

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen pb-28 sm:pb-20">
      {/* Compact App-Style Hero: Minimal Text + Single-Line Buttons */}
      <section
        data-testid="shop-hero-section"
        className="bg-[#061229] text-white border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5 lg:gap-8">
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#E0A82E]">
                TiyaSo Digital Store
              </p>
              <h1 className="font-serif text-xl sm:text-3xl lg:text-[32px] leading-tight text-white text-balance">
                PDFs, Legal Docs &amp; Software
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 truncate">
                Instant verified downloads · One-time payment (INR)
              </p>
            </div>

            <div
              data-testid="shop-hero-actions"
              className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-3 shrink-0"
            >
              <a
                href="#digital-catalog"
                className="h-10 sm:h-11 px-3 sm:px-5 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse Catalog</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => openBagDrawer('cart')}
                data-testid="shop-hero-bag-btn"
                className="h-10 sm:h-11 px-3 sm:px-5 rounded-xl border border-white/20 hover:border-[#E0A82E] bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E0A82E] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Bag ({cartTotals.itemCount})
                  {cartTotals.totalAmount > 0
                    ? ` · ${formatInrPrice(cartTotals.totalAmount)}`
                    : ''}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile-App Style Filter, Search & Bag Toolbar */}
      <section
        id="digital-catalog"
        className="sm:sticky sm:top-14 lg:top-16 z-30 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
          {/* Interactive Category Tabs */}
          <div
            role="tablist"
            aria-label="Digital product categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0 no-scrollbar"
          >
            {SHOP_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`h-8 sm:h-9 px-3 sm:px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#0B2559] text-white dark:bg-[#C8921F] dark:text-[#061229] shadow-xs'
                      : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{cat.shortLabel}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      active
                        ? 'text-white/80 dark:text-[#061229]/80'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    ({categoryCounts[cat.id] ?? 0})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Sort & Bag Controls */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search digital products"
                placeholder="Search PDFs, docs, software..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F1B33] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C8921F]"
              />
            </div>

            <select
              aria-label="Sort digital products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ShopSortOption)}
              className="h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F1B33] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C8921F] shrink-0"
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low–High</option>
              <option value="price_desc">Price: High–Low</option>
              <option value="newest">Newest</option>
            </select>

            {recentCustomerOrders.length > 0 && (
              <button
                type="button"
                onClick={() => openBagDrawer('orders')}
                className="h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1B33] hover:border-[#0B2559] dark:hover:border-[#E0A82E] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5 text-[#C8921F]" aria-hidden="true" />
                <span className="hidden sm:inline">Orders</span>
                <span className="tabular-nums">({recentCustomerOrders.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openBagDrawer('cart')}
              data-testid="shop-toolbar-bag-btn"
              className="hidden sm:inline-flex h-9 px-3.5 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">Bag ({cartTotals.itemCount})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Product Grid: 2x2 Mobile App Layout -> 3-Column Desktop Layout */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-8 lg:pt-10">
        {publishedProducts.length === 0 ? (
          <div
            data-testid="shop-empty-catalog"
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1B33] px-5 py-10 sm:p-16 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#0B2559]/5 dark:bg-[#E0A82E]/10 border border-[#0B2559]/10 dark:border-[#E0A82E]/20 flex items-center justify-center mx-auto">
              <ShoppingBag
                className="w-5 h-5 text-[#0B2559] dark:text-[#E0A82E]"
                aria-hidden="true"
              />
            </div>
            <div className="space-y-1.5 max-w-lg mx-auto">
              <h2 className="font-serif text-xl sm:text-3xl text-[#0B2559] dark:text-white">
                Digital Products Coming Soon
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Our verified catalog of PDF guides, editable legal &amp; compliance documents, templates, and institutional software is being updated.
              </p>
            </div>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="h-10 px-4 sm:px-5 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Request Custom Document</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/packages')}
                className="h-10 px-4 sm:px-5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0B2559] dark:hover:border-[#E0A82E] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Explore Packages
              </button>
            </div>
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1B33] p-8 sm:p-12 text-center space-y-3">
            <p className="text-base font-semibold text-[#0B2559] dark:text-white">
              No matching digital products found
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Try clearing your search term or switching back to All Products.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="h-10 px-4 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            data-testid="shop-products-grid"
            className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-7"
          >
            {visibleProducts.map((product) => {
              const discountPct = computeDiscountPercent(
                product.price,
                product.originalPrice
              );
              const inCartQty = cartQtyMap.get(product.id) ?? 0;
              const isJustAdded = justAddedId === product.id;

              return (
                <article
                  key={product.id}
                  data-testid={`shop-card-${product.id}`}
                  className="group bg-white dark:bg-[#0F1B33] rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden flex flex-col shadow-[0_2px_10px_-4px_rgba(11,37,89,0.08)] transition-all duration-200 sm:hover:-translate-y-0.5 sm:hover:shadow-lg dark:hover:shadow-black/30"
                >
                  {/* Visual Cover */}
                  <button
                    type="button"
                    onClick={() => setActiveProduct(product)}
                    aria-label={`Inspect details for ${product.title}`}
                    className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C8921F] cursor-pointer"
                  >
                    <DigitalProductCover product={product} />
                  </button>

                  {/* App-Compact Card Body */}
                  <div className="p-2.5 sm:p-4 lg:p-5 flex-1 flex flex-col">
                    {/* Quiet Unboxed Metadata Line */}
                    <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">
                        {getDigitalCategoryLabel(product.category)}
                        {product.fileSize ? ` · ${product.fileSize}` : ''}
                      </span>
                      {product.badgeText && (
                        <span className="hidden sm:inline font-semibold text-[#9A6E12] dark:text-[#E0A82E] shrink-0">
                          {product.badgeText}
                        </span>
                      )}
                    </div>

                    {/* Product Title */}
                    <h2 className="mt-1 sm:mt-1.5 font-serif text-[13px] sm:text-base lg:text-[18px] leading-snug text-[#0B2559] dark:text-white">
                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="text-left line-clamp-2 hover:text-[#1A4393] dark:hover:text-[#E0A82E] transition-colors focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {product.title}
                      </button>
                    </h2>

                    {/* Short Description (hidden on 2x2 mobile cards to keep app rhythm crisp) */}
                    <p className="hidden sm:line-clamp-2 mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {product.shortDescription}
                    </p>

                    {/* Format Spec Line */}
                    <p className="mt-1 sm:mt-2.5 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                      {product.fileFormat}
                    </p>

                    {/* Aligned Price & Actions Baseline */}
                    <div className="mt-auto pt-2.5 sm:pt-4 border-t border-slate-100 dark:border-slate-800/90 space-y-2 sm:space-y-3">
                      <div className="flex items-baseline justify-between gap-1.5">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-sm sm:text-lg lg:text-xl font-bold text-[#0B2559] dark:text-white tabular-nums">
                            {formatInrPrice(product.price)}
                          </span>
                          {product.originalPrice &&
                            product.originalPrice > product.price && (
                              <span className="text-[10px] sm:text-xs text-slate-400 line-through tabular-nums truncate">
                                {formatInrPrice(product.originalPrice)}
                              </span>
                            )}
                        </div>
                        {discountPct !== null && (
                          <span className="text-[10px] sm:text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                            {discountPct}% off
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(product.id)}
                          aria-label={`Add ${product.title} to cart`}
                          className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap active:scale-[0.98] cursor-pointer"
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Added</span>
                            </>
                          ) : inCartQty > 0 ? (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>In Bag ({inCartQty})</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Add to Cart</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveProduct(product)}
                          className="hidden sm:inline-flex h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#0B2559] dark:hover:border-[#E0A82E] text-slate-700 dark:text-slate-200 text-xs font-semibold items-center justify-center transition-colors whitespace-nowrap cursor-pointer"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Clean 3-Step Digital Delivery & Licensing Trust Section */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-10 sm:pt-14">
        <div className="rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#9A6E12] dark:text-[#E0A82E]">
                How Digital Delivery Works
              </p>
              <h2 className="font-serif text-xl sm:text-3xl text-[#0B2559] dark:text-white">
                Instant, Verified Access Built for Indian Organizations
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/packages')}
              className="text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] inline-flex items-center gap-1.5 hover:underline self-start md:self-auto whitespace-nowrap cursor-pointer"
            >
              <span>Need done-for-you consulting? View Packages</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 pt-6">
            <div className="space-y-1.5">
              <FileCheck2 className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                01. Choose Your Digital Kit
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Select editable legal documents, PDF compliance playbooks, preschool SOPs, financial models, or software tools tailored to your organization.
              </p>
            </div>
            <div className="space-y-1.5">
              <Download className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                02. Secure Online Gateway Checkout
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Pay securely through Admin-enabled Indian payment gateways including Razorpay, Cashfree, Paytm, PayU Money, PhonePe, or Instamojo.
              </p>
            </div>
            <div className="space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                03. Instant Screen &amp; Email Downloads
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Download links unlock directly on screen right after payment and are also dispatched immediately to your registered email.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C8921F] shrink-0" aria-hidden="true" />
              <span>
                Need bulk licenses or custom drafting for your Trust, School, or Company?
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap text-left sm:text-right cursor-pointer"
            >
              Contact Advisory Desk
            </button>
          </div>
        </div>
      </section>

      {/* Mobile App Floating Bag Bar (appears only when bag has items) */}
      {cartTotals.itemCount > 0 && !cartDrawerOpen && (
        <div
          data-testid="shop-mobile-floating-bag"
          className="sm:hidden fixed bottom-[70px] inset-x-3 z-40"
        >
          <button
            type="button"
            onClick={() => openBagDrawer('cart')}
            className="w-full h-12 px-4 rounded-2xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] shadow-[0_12px_28px_-8px_rgba(6,18,41,0.55)] flex items-center justify-between gap-3 active:scale-[0.98] transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShoppingBag className="w-4 h-4 text-[#E0A82E] dark:text-[#061229] shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold tabular-nums truncate">
                {cartTotals.itemCount} item{cartTotals.itemCount === 1 ? '' : 's'} ·{' '}
                {formatInrPrice(cartTotals.totalAmount)}
              </span>
            </div>
            <span className="text-xs font-bold inline-flex items-center gap-1 shrink-0">
              <span>View Bag</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      {/* Modals & Slide-Over Cart */}
      <ShopProductModal
        product={activeProduct}
        siteConfig={siteConfig}
        inCartQty={activeProduct ? (cartQtyMap.get(activeProduct.id) ?? 0) : 0}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleQuickAdd}
        onBuyNow={handleBuyNow}
      />

      <ShopCartDrawer
        isOpen={cartDrawerOpen}
        initialTab={cartDrawerTab}
        externalConfirmed={externalConfirmed}
        onClearExternalConfirmed={() => setExternalConfirmed(null)}
        onClose={() => setCartDrawerOpen(false)}
      />
    </div>
  );
}
