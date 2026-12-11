import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Inbox,
  Mail,
  MessageCircle,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import type {
  DigitalDeliveryMethod,
  DigitalOrder,
  DigitalOrderStatus,
  DigitalProduct,
  DigitalProductCategory,
  VerticalSlug,
} from '../../types/advisory';
import { hasPermission } from '../../utils/rbac';
import { buildWhatsAppUrl } from '../../utils/seo';
import { getPaymentGatewayLabel } from '../../utils/paymentGateways';
import {
  computeDiscountPercent,
  formatInrPrice,
  getDigitalCategoryLabel,
  validateDigitalProductInput,
} from '../../utils/shop';
import { slugify } from '../../utils/validators';
import { DigitalProductCover } from '../shop/DigitalProductCover';
import { PaymentGatewaysPanel } from './PaymentGatewaysPanel';

const COVER_IMAGE_PRESETS = [
  {
    label: 'NGO Registration & CSR Kit',
    url: '/src/assets/images/shop_ngo_kit_1796963438769.jpg',
  },
  {
    label: 'Play School SOP & Curriculum',
    url: '/src/assets/images/shop_playschool_kit_1796963438899.jpg',
  },
  {
    label: 'Business Legal & MCA Vault',
    url: '/src/assets/images/shop_business_vault_1796963440728.jpg',
  },
  {
    label: 'School & NGO ERP Software',
    url: '/src/assets/images/shop_erp_software_1796963440933.jpg',
  },
  {
    label: 'Startup Pitch & Financial Model',
    url: '/src/assets/images/shop_pitch_model_1796963441889.jpg',
  },
  {
    label: 'Editorial Monograph Jacket (No Photo)',
    url: '',
  },
];

const ORDER_STATUSES: DigitalOrderStatus[] = [
  'Pending Payment',
  'Payment Verified',
  'Delivered',
  'Cancelled',
];

function createEmptyProduct(nextOrder: number): DigitalProduct {
  const now = new Date().toISOString();
  return {
    id: `prod-digital-${Date.now()}`,
    title: '',
    slug: '',
    category: 'pdf',
    vertical: 'ngo-growth',
    shortDescription: '',
    fullDescription: '',
    price: 999,
    originalPrice: 1999,
    currency: 'INR',
    fileFormat: 'PDF + Editable DOCX',
    fileSize: '12 MB',
    version: 'v1.0 (2026 Edition)',
    licenseType: 'Single Organization Commercial License',
    deliveryMethod: 'email_and_whatsapp',
    downloadUrl: '',
    coverImage: COVER_IMAGE_PRESETS[0].url,
    previewHighlights: [
      'Ready-to-use statutory templates & filing checklist',
      'Instant digital access after order verification',
    ],
    systemRequirements: '',
    badgeText: '',
    featured: false,
    isPublished: true,
    isActive: true,
    displayOrder: nextOrder,
    createdAt: now,
    updatedAt: now,
  };
}

export function ShopManagementPanel() {
  const {
    digitalProducts,
    digitalOrders,
    siteConfig,
    activeRole,
    saveDigitalProduct,
    deleteDigitalProduct,
    toggleDigitalProductPublish,
    syncDigitalProductsToCloud,
    updateDigitalOrderStatus,
    deleteDigitalOrder,
    sendDigitalOrderDownloadEmail,
  } = useAdvisory();

  const canManage = hasPermission(activeRole, 'manage_services');
  const [subTab, setSubTab] = useState<'products' | 'orders' | 'gateways'>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DigitalProductCategory | 'all'>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<DigitalOrderStatus | 'all'>('all');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [emailingOrderId, setEmailingOrderId] = useState<string | null>(null);

  // Editor modal state
  const [editingProduct, setEditingProduct] = useState<DigitalProduct | null>(null);
  const [highlightsDraft, setHighlightsDraft] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  const handleConfirmDeleteProduct = async (product: DigitalProduct) => {
    setDeletingId(product.id);
    setStatusMessage(null);
    try {
      await deleteDigitalProduct(product.id);
      setConfirmDeleteProductId(null);
      setStatusMessage({
        type: 'success',
        text: `Deleted "${product.title}" from the Digital Shop.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to delete digital product right now.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleConfirmDeleteOrder = async (order: DigitalOrder) => {
    setDeletingId(order.id);
    setStatusMessage(null);
    try {
      await deleteDigitalOrder(order.id);
      setConfirmDeleteOrderId(null);
      setStatusMessage({
        type: 'success',
        text: `Deleted order ${order.referenceCode}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to delete digital order right now.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleSendOrderDownloadEmail = async (order: DigitalOrder) => {
    setEmailingOrderId(order.id);
    setStatusMessage(null);
    try {
      const res = await sendDigitalOrderDownloadEmail(order);
      setStatusMessage({
        type: res.emailSent ? 'success' : 'error',
        text: res.message,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to send download email right now.',
      });
    } finally {
      setEmailingOrderId(null);
    }
  };

  const productById = useMemo(() => {
    const map = new Map<string, DigitalProduct>();
    for (const p of digitalProducts) {
      map.set(p.id, p);
    }
    return map;
  }, [digitalProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...digitalProducts]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .filter((p) => {
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.fileFormat.toLowerCase().includes(q)
        );
      });
  }, [digitalProducts, categoryFilter, searchQuery]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...digitalOrders]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .filter((order) => {
        if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) {
          return false;
        }
        if (!q) return true;
        return (
          order.referenceCode.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.customerEmail.toLowerCase().includes(q) ||
          order.customerPhone.toLowerCase().includes(q) ||
          order.items.some((i) => i.title.toLowerCase().includes(q))
        );
      });
  }, [digitalOrders, orderStatusFilter, searchQuery]);

  const stats = useMemo(() => {
    const liveProducts = digitalProducts.filter((p) => p.isPublished && p.isActive).length;
    const pendingOrders = digitalOrders.filter((o) => o.status === 'Pending Payment').length;
    const verifiedRevenue = digitalOrders
      .filter((o) => o.status === 'Payment Verified' || o.status === 'Delivered')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return {
      totalProducts: digitalProducts.length,
      liveProducts,
      totalOrders: digitalOrders.length,
      pendingOrders,
      verifiedRevenue,
    };
  }, [digitalProducts, digitalOrders]);

  const openCreateModal = () => {
    const nextOrder =
      digitalProducts.reduce((max, p) => Math.max(max, p.displayOrder), 0) + 1;
    const draft = createEmptyProduct(nextOrder);
    setEditingProduct(draft);
    setHighlightsDraft(draft.previewHighlights.join('\n'));
    setFormError(null);
  };

  const openEditModal = (product: DigitalProduct) => {
    setEditingProduct({ ...product });
    setHighlightsDraft(product.previewHighlights.join('\n'));
    setFormError(null);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const highlights = highlightsDraft
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const candidate: DigitalProduct = {
      ...editingProduct,
      slug: editingProduct.slug.trim()
        ? slugify(editingProduct.slug)
        : slugify(editingProduct.title),
      previewHighlights: highlights,
      updatedAt: new Date().toISOString(),
    };

    const validationError = validateDigitalProductInput(candidate);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError(null);
    setSavingProduct(true);
    setStatusMessage(null);
    try {
      await saveDigitalProduct(candidate);
      setEditingProduct(null);
      setStatusMessage({
        type: 'success',
        text: `Saved "${candidate.title}" to the Digital Shop catalog.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to save digital product.',
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSyncToCloud = async () => {
    setSyncingCloud(true);
    setStatusMessage(null);
    try {
      const count = await syncDigitalProductsToCloud();
      setStatusMessage({
        type: 'success',
        text:
          count > 0
            ? `Synced ${count} digital products live to Cloud Firestore.`
            : 'No digital products to sync yet. Add a product first.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Cloud sync failed. Ensure Google Admin Sync is connected.',
      });
    } finally {
      setSyncingCloud(false);
    }
  };

  const buildOrderDeliveryWhatsAppUrl = (order: DigitalOrder): string | null => {
    const itemLines = order.items.map((item, idx) => {
      const liveProd = productById.get(item.productId);
      const link = liveProd?.downloadUrl?.trim();
      return link
        ? `${idx + 1}. ${item.title} (${item.fileFormat}) — Download: ${link}`
        : `${idx + 1}. ${item.title} (${item.fileFormat})`;
    });
    const message = [
      `Namaste ${order.customerName},`,
      `Your TiyaSo Digital Shop order ${order.referenceCode} (${formatInrPrice(order.totalAmount)}) is verified!`,
      '',
      'Your Digital Product Access:',
      ...itemLines,
      '',
      `For any installation or document customization support, reply here or email ${siteConfig.contactEmail}.`,
    ].join('\n');
    return buildWhatsAppUrl(order.customerPhone, message);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white">
            Digital Shop &amp; Orders Manager
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Publish PDFs, editable compliance documents, software suites, and fulfill customer orders.
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSyncToCloud()}
              disabled={syncingCloud}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{syncingCloud ? 'Syncing...' : 'Sync Catalog to Cloud'}</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Digital Product</span>
            </button>
          </div>
        )}
      </div>

      {/* Status Toast */}
      {statusMessage && (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {statusMessage.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Live Digital Products',
            value: `${stats.liveProducts} / ${stats.totalProducts}`,
            sub: 'Published on /shop',
          },
          {
            label: 'Total Shop Orders',
            value: String(stats.totalOrders),
            sub: `${stats.pendingOrders} awaiting payment check`,
          },
          {
            label: 'Verified Revenue',
            value: formatInrPrice(stats.verifiedRevenue),
            sub: 'Verified & delivered orders',
          },
          {
            label: 'Draft / Hidden',
            value: String(Math.max(0, stats.totalProducts - stats.liveProducts)),
            sub: 'Unpublished or inactive items',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className="text-lg sm:text-xl font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] tabular-nums mt-0.5">
              {kpi.value}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Sub-Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#0F1B33] p-3 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSubTab('products');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              subTab === 'products'
                ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Products ({digitalProducts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('orders');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              subTab === 'orders'
                ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Orders ({digitalOrders.length}
              {stats.pendingOrders > 0 ? ` · ${stats.pendingOrders} pending` : ''})
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSubTab('gateways');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              subTab === 'gateways'
                ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Payment Gateways</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                subTab === 'products'
                  ? 'Search products...'
                  : 'Search order ref, buyer, phone...'
              }
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081021] text-xs text-slate-900 dark:text-white"
            />
          </div>

          {subTab === 'products' ? (
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as DigitalProductCategory | 'all')
              }
              aria-label="Filter products by category"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081021] text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              <option value="pdf">PDF Guides</option>
              <option value="documents">Documents</option>
              <option value="software">Software</option>
              <option value="templates">Templates</option>
            </select>
          ) : (
            <select
              value={orderStatusFilter}
              onChange={(e) =>
                setOrderStatusFilter(e.target.value as DigitalOrderStatus | 'all')
              }
              aria-label="Filter orders by status"
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081021] text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* PRODUCTS SUB-TAB */}
      {subTab === 'products' && (
        <div className="space-y-3">
          {digitalProducts.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3">
              <p className="text-sm font-semibold text-[#0B2559] dark:text-white">
                No digital products added yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Click &ldquo;Add Digital Product&rdquo; to publish your first PDF guide, editable document bundle, template, or software tool to /shop.
              </p>
              {canManage && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Digital Product</span>
                </button>
              )}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              No digital products match your filter.
            </div>
          ) : (
            filteredProducts.map((product) => {
              const discount = computeDiscountPercent(
                product.price,
                product.originalPrice
              );
              return (
                <div
                  key={product.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                >
                  <div className="w-full sm:w-28 shrink-0 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                    <DigitalProductCover product={product} />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                        {getDigitalCategoryLabel(product.category)}
                      </span>
                      <span>·</span>
                      <span>{product.fileFormat}</span>
                      <span>·</span>
                      <span>{product.fileSize}</span>
                      {product.featured && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-medium">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            Featured
                          </span>
                        </>
                      )}
                      <span>·</span>
                      <span
                        className={
                          product.isPublished
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                            : 'text-slate-400 font-medium'
                        }
                      >
                        {product.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                      {product.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {product.shortDescription}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <span className="font-mono font-bold text-[#0B2559] dark:text-[#E0A82E] tabular-nums">
                        {formatInrPrice(product.price)}
                      </span>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <span className="font-mono text-slate-400 line-through tabular-nums">
                          {formatInrPrice(product.originalPrice)}
                        </span>
                      )}
                      {discount && (
                        <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          Save {discount}%
                        </span>
                      )}
                      {product.downloadUrl ? (
                        <a
                          href={product.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#0B2559] dark:text-[#E0A82E] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          Download link set
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          Manual Email/WhatsApp fulfillment
                        </span>
                      )}
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        title="Edit product"
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setStatusMessage(null);
                          try {
                            await toggleDigitalProductPublish(product.id);
                            setStatusMessage({
                              type: 'success',
                              text: `"${product.title}" is now ${product.isPublished ? 'hidden (draft)' : 'published live'}.`,
                            });
                          } catch (err) {
                            setStatusMessage({
                              type: 'error',
                              text:
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to update product visibility.',
                            });
                          }
                        }}
                        title={product.isPublished ? 'Unpublish' : 'Publish'}
                        aria-label={`${product.isPublished ? 'Unpublish' : 'Publish'} ${product.title}`}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {product.isPublished ? (
                          <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        )}
                      </button>
                      {confirmDeleteProductId === product.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deletingId === product.id}
                            onClick={() => void handleConfirmDeleteProduct(product)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            {deletingId === product.id ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === product.id}
                            onClick={() => setConfirmDeleteProductId(null)}
                            className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProductId(product.id)}
                          title="Delete product"
                          aria-label={`Delete ${product.title}`}
                          className="p-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ORDERS SUB-TAB */}
      {subTab === 'orders' && (
        <div className="space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              No digital product orders recorded yet. Orders submitted from /shop will appear here.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const deliveryWaUrl = buildOrderDeliveryWhatsAppUrl(order);
              return (
                <div
                  key={order.id}
                  className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0B2559] dark:text-[#E0A82E]">
                          {order.referenceCode}
                        </span>
                        <span className="text-[11px] text-slate-400">·</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {new Date(order.createdAt).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] text-slate-400">·</span>
                        <span className="text-[11px] uppercase tracking-wide text-slate-600 dark:text-slate-300 font-medium">
                          {getPaymentGatewayLabel(order.paymentMethod)}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                        {order.customerName}
                        {order.organization ? ` · ${order.organization}` : ''}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {order.customerEmail} · {order.customerPhone}
                        {order.city ? ` · ${order.city}` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-[#0B2559] dark:text-[#E0A82E] tabular-nums mr-1">
                        {formatInrPrice(order.totalAmount)}
                      </span>
                      {canManage && (
                        <select
                          value={order.status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value as DigitalOrderStatus;
                            setStatusMessage(null);
                            try {
                              await updateDigitalOrderStatus(order.id, nextStatus);
                              setStatusMessage({
                                type: 'success',
                                text: `Updated order ${order.referenceCode} status to ${nextStatus}.`,
                              });
                            } catch (err) {
                              setStatusMessage({
                                type: 'error',
                                text:
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to update order status.',
                              });
                            }
                          }}
                          aria-label={`Order status for ${order.referenceCode}`}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081021] text-xs font-medium text-slate-800 dark:text-slate-100"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          disabled={emailingOrderId === order.id}
                          onClick={() => void handleSendOrderDownloadEmail(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-medium disabled:opacity-60 cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {emailingOrderId === order.id
                              ? 'Emailing...'
                              : 'Email Downloads'}
                          </span>
                        </button>
                      )}
                      {deliveryWaUrl && (
                        <a
                          href={deliveryWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {canManage &&
                        (confirmDeleteOrderId === order.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === order.id}
                              onClick={() => void handleConfirmDeleteOrder(order)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
                            >
                              {deletingId === order.id ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === order.id}
                              onClick={() => setConfirmDeleteOrderId(null)}
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOrderId(order.id)}
                            aria-label={`Delete order ${order.referenceCode}`}
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Ordered Items */}
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {order.items.map((item) => (
                      <li
                        key={`${order.id}-${item.productId}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <FileText
                            className="w-3.5 h-3.5 text-[#C8921F] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">
                            {item.title}
                          </span>
                          <span className="text-slate-400 shrink-0">
                            × {item.quantity} ({item.fileFormat})
                          </span>
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatInrPrice(item.unitPrice * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {(order.paymentReference || order.notes) && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                      {order.paymentReference && (
                        <span>
                          UTR / Ref:{' '}
                          <strong className="font-mono text-slate-700 dark:text-slate-200">
                            {order.paymentReference}
                          </strong>
                        </span>
                      )}
                      {order.notes && <span>Notes: {order.notes}</span>}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* PAYMENT GATEWAYS SUB-TAB */}
      {subTab === 'gateways' && <PaymentGatewaysPanel />}

      {/* ADD / EDIT PRODUCT MODAL */}
      {editingProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-digital-product-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0F1B33] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3
                id="edit-digital-product-title"
                className="text-base font-semibold text-[#0B2559] dark:text-white"
              >
                {digitalProducts.some((p) => p.id === editingProduct.id)
                  ? 'Edit Digital Product'
                  : 'Add New Digital Product'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="Close product form"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 font-medium"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.title}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        title: e.target.value,
                      })
                    }
                    placeholder="e.g., NGO 12A, 80G & CSR-1 Complete Filing Kit"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Category *
                  </label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as DigitalProductCategory,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  >
                    <option value="pdf">PDF Guide</option>
                    <option value="documents">Documents</option>
                    <option value="software">Software</option>
                    <option value="templates">Templates</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Advisory Vertical
                  </label>
                  <select
                    value={editingProduct.vertical ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        vertical: e.target.value
                          ? (e.target.value as VerticalSlug)
                          : undefined,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  >
                    <option value="">All Verticals / General</option>
                    <option value="ngo-growth">NGO Growth &amp; CSR</option>
                    <option value="business-growth">Business Growth</option>
                    <option value="play-school">Play School Setup</option>
                    <option value="election-campaign">Election Campaign</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Selling Price (INR ₹, 0 = Free) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    required
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Original MRP (Optional, for discount %)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    value={editingProduct.originalPrice ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPrice: e.target.value
                          ? Math.max(0, Number(e.target.value))
                          : null,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    File Format *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.fileFormat}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        fileFormat: e.target.value,
                      })
                    }
                    placeholder="e.g., PDF + DOCX + XLSX"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    File Size *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.fileSize}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        fileSize: e.target.value,
                      })
                    }
                    placeholder="e.g., 18.4 MB"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Version / Edition
                  </label>
                  <input
                    type="text"
                    value={editingProduct.version}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        version: e.target.value,
                      })
                    }
                    placeholder="v2.4 (2026)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Delivery Method
                  </label>
                  <select
                    value={editingProduct.deliveryMethod}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        deliveryMethod: e.target.value as DigitalDeliveryMethod,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  >
                    <option value="email_and_whatsapp">
                      Email &amp; WhatsApp Delivery
                    </option>
                    <option value="instant_download">
                      Instant Download Link
                    </option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Download URL (Google Drive / Direct PDF / ZIP link — optional)
                  </label>
                  <input
                    type="url"
                    value={editingProduct.downloadUrl}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        downloadUrl: e.target.value,
                      })
                    }
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Cover Image Preset or URL
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={
                        COVER_IMAGE_PRESETS.some(
                          (p) => p.url === editingProduct.coverImage
                        )
                          ? editingProduct.coverImage
                          : '__custom__'
                      }
                      onChange={(e) => {
                        if (e.target.value !== '__custom__') {
                          setEditingProduct({
                            ...editingProduct,
                            coverImage: e.target.value,
                          });
                        }
                      }}
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                    >
                      {COVER_IMAGE_PRESETS.map((preset) => (
                        <option key={preset.label} value={preset.url}>
                          {preset.label}
                        </option>
                      ))}
                      <option value="__custom__">Custom Image URL</option>
                    </select>
                    <input
                      type="text"
                      value={editingProduct.coverImage}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          coverImage: e.target.value,
                        })
                      }
                      placeholder="/src/assets/images/... or https://..."
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Short Description (Card Summary) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={editingProduct.shortDescription}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        shortDescription: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Full Description (Product Details Modal) *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={editingProduct.fullDescription}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        fullDescription: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    What&apos;s Included (One bullet point per line)
                  </label>
                  <textarea
                    rows={4}
                    value={highlightsDraft}
                    onChange={(e) => setHighlightsDraft(e.target.value)}
                    placeholder="Editable Trust Deed & Society MoA templates&#10;12A & 80G Form 10A filing walkthrough&#10;CSR-1 Board Resolution templates"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Badge Text (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.badgeText}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        badgeText: e.target.value,
                      })
                    }
                    placeholder="Bestseller / Most Popular / New"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    License Type
                  </label>
                  <input
                    type="text"
                    value={editingProduct.licenseType}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        licenseType: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.isPublished}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          isPublished: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300"
                    />
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      Published on /shop
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.featured}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          featured: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300"
                    />
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      Featured Bestseller
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-4 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] font-semibold disabled:opacity-60"
                >
                  {savingProduct ? 'Saving...' : 'Save Digital Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
