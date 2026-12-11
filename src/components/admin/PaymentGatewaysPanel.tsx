import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  CreditCard,
  ExternalLink,
  FlaskConical,
  KeyRound,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import { PAYMENT_GATEWAY_ENV_SPECS } from '../../data/paymentGateways';
import type {
  PaymentGatewayConfig,
  PaymentGatewayId,
  PaymentGatewayMode,
} from '../../types/advisory';
import type { ServerGatewaySecretStatus } from '../../utils/paymentCrypto';
import { validatePaymentGatewayInput } from '../../utils/paymentGateways';
import { hasPermission } from '../../utils/rbac';

export function PaymentGatewaysPanel() {
  const {
    paymentGateways,
    activeRole,
    adminSessionMode,
    firebaseUser,
    savePaymentGateway,
    togglePaymentGatewayEnabled,
    setDefaultGateway,
    syncPaymentGatewaysToCloud,
    fetchPaymentGatewayServerStatus,
    testPaymentGatewayConnection,
  } = useAdvisory();

  const canManage = hasPermission(activeRole, 'manage_services');
  const isCloudAdmin =
    adminSessionMode === 'firebase' && Boolean(firebaseUser?.emailVerified);

  const [serverStatuses, setServerStatuses] = useState<
    Record<string, ServerGatewaySecretStatus>
  >({});
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [testingId, setTestingId] = useState<PaymentGatewayId | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [editingGateway, setEditingGateway] = useState<PaymentGatewayConfig | null>(
    null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [savingGateway, setSavingGateway] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadServerStatuses = async () => {
    setLoadingStatus(true);
    try {
      const list = await fetchPaymentGatewayServerStatus();
      const map: Record<string, ServerGatewaySecretStatus> = {};
      for (const item of list) {
        map[item.id] = item;
      }
      setServerStatuses(map);
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void loadServerStatuses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const enabledList = paymentGateways.filter((g) => g.enabled);
    const defaultGw =
      enabledList.find((g) => g.isDefault) || enabledList[0] || null;
    const connectedSecrets = Object.values(serverStatuses).filter(
      (s) => s.credentialsConfigured
    ).length;
    return {
      total: paymentGateways.length,
      enabledCount: enabledList.length,
      defaultName: defaultGw ? defaultGw.name : 'None enabled',
      connectedSecrets,
    };
  }, [paymentGateways, serverStatuses]);

  const handleToggleEnabled = async (gw: PaymentGatewayConfig) => {
    setStatusMessage(null);
    try {
      const res = await togglePaymentGatewayEnabled(gw.id);
      setStatusMessage({
        type: 'success',
        text: `${gw.name} ${!gw.enabled ? 'enabled' : 'disabled'} on /shop checkout.${
          res.syncedToCloud ? ' Synced live to Cloud Firestore.' : ' Saved locally (connect Google Admin Sync to publish live).'
        }`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update gateway status.',
      });
    }
  };

  const handleToggleMode = async (gw: PaymentGatewayConfig) => {
    setStatusMessage(null);
    const nextMode: PaymentGatewayMode = gw.mode === 'live' ? 'test' : 'live';
    try {
      const res = await savePaymentGateway({ ...gw, mode: nextMode });
      setStatusMessage({
        type: 'success',
        text: `${gw.name} switched to ${nextMode.toUpperCase()} mode.${
          res.syncedToCloud ? ' Synced to Cloud Firestore.' : ' Saved locally.'
        }`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to switch gateway mode.',
      });
    }
  };

  const handleSetDefault = async (gw: PaymentGatewayConfig) => {
    setStatusMessage(null);
    try {
      const res = await setDefaultGateway(gw.id);
      setStatusMessage({
        type: 'success',
        text: `${gw.name} is now the default checkout gateway.${
          res.syncedToCloud ? ' Synced live to Cloud Firestore.' : ' Saved locally.'
        }`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to set default gateway.',
      });
    }
  };

  const handleTestConnection = async (gw: PaymentGatewayConfig) => {
    setTestingId(gw.id);
    setStatusMessage(null);
    try {
      const result = await testPaymentGatewayConnection(gw.id, gw.mode);
      setStatusMessage({
        type: 'success',
        text: result.message,
      });
      await loadServerStatuses();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gateway connection check failed.',
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleSyncToCloud = async () => {
    setSyncingCloud(true);
    setStatusMessage(null);
    try {
      const count = await syncPaymentGatewaysToCloud();
      setStatusMessage({
        type: 'success',
        text: `Synced all ${count} payment gateway configurations live to Cloud Firestore.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Cloud sync failed. Connect Google Admin Sync first.',
      });
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGateway) return;

    const validationError = validatePaymentGatewayInput(editingGateway);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError(null);
    setSavingGateway(true);
    setStatusMessage(null);
    try {
      const res = await savePaymentGateway({
        ...editingGateway,
        updatedAt: new Date().toISOString(),
      });
      setEditingGateway(null);
      setStatusMessage({
        type: 'success',
        text: `Saved ${editingGateway.name} checkout configuration.${
          res.syncedToCloud ? ' Synced live to Cloud Firestore.' : ' Saved locally.'
        }`,
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save gateway configuration.'
      );
    } finally {
      setSavingGateway(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-payment-gateways-panel">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white">
            Payment Gateway Integrations
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Enable and manage Razorpay, Cashfree, Paytm, PayU Money, PhonePe, and Instamojo for /shop checkout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadServerStatuses()}
            disabled={loadingStatus}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Secret Status</span>
          </button>

          {canManage && isCloudAdmin && (
            <button
              type="button"
              onClick={() => void handleSyncToCloud()}
              disabled={syncingCloud}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95 disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{syncingCloud ? 'Syncing...' : 'Sync Gateways to Cloud'}</span>
            </button>
          )}
        </div>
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
            aria-label="Dismiss status message"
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
            label: 'Enabled on Checkout',
            value: `${stats.enabledCount} / ${stats.total}`,
            sub: 'Visible to /shop buyers',
          },
          {
            label: 'Default Gateway',
            value: stats.defaultName,
            sub: 'Pre-selected at checkout',
          },
          {
            label: 'Server Secrets Ready',
            value: `${stats.connectedSecrets} / ${stats.total}`,
            sub: 'Loaded from Settings → Secrets',
          },
          {
            label: 'Manual Modes',
            value: 'Removed',
            sub: 'Gateway-only online checkout',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className="text-base sm:text-lg font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] tabular-nums mt-0.5 truncate">
              {kpi.value}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {kpi.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Server-Side Secret Security Notice */}
      <div className="p-4 rounded-xl bg-slate-100/90 dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex items-start gap-3">
        <ShieldCheck
          className="w-5 h-5 text-[#0B2559] dark:text-[#E0A82E] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p className="font-semibold text-slate-900 dark:text-white">
            Server-Side API Key Security (Zero Browser Exposure)
          </p>
          <p>
            Secret API keys, merchant salts, and signing tokens are never entered in browser forms or saved in Firestore. Add each gateway&rsquo;s environment variables in{' '}
            <strong className="text-slate-900 dark:text-white">
              Settings → Secrets
            </strong>{' '}
            (or server <code className="font-mono text-[11px]">.env</code>), then toggle the gateway on below. You can also attach an official{' '}
            <strong className="text-slate-900 dark:text-white">
              Hosted Payment Page URL
            </strong>{' '}
            per gateway via <em>Configure</em>.
          </p>
        </div>
      </div>

      {/* 6 Supported Payment Gateway Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {[...paymentGateways]
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((gw) => {
            const spec = PAYMENT_GATEWAY_ENV_SPECS[gw.id];
            const serverStatus = serverStatuses[gw.id];
            const secretsReady = Boolean(serverStatus?.credentialsConfigured);
            const hasHostedLink = Boolean(gw.checkoutUrl?.trim());

            return (
              <div
                key={gw.id}
                data-testid={`gateway-card-${gw.id}`}
                className={`p-5 rounded-xl bg-white dark:bg-[#0F1B33] border transition-colors flex flex-col justify-between gap-4 ${
                  gw.enabled
                    ? 'border-[#0B2559]/40 dark:border-[#E0A82E]/50'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row: Emblem, Name & Enable Toggle */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-lg text-white font-mono text-xs font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: spec.brandAccent }}
                        aria-hidden="true"
                      >
                        {spec.shortCode}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                            {gw.name}
                          </h3>
                          {gw.isDefault && gw.enabled && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A6E12] dark:text-[#E0A82E]">
                              <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {gw.tagline}
                        </p>
                      </div>
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={gw.enabled}
                        aria-label={`Enable ${gw.name} on checkout`}
                        onClick={() => void handleToggleEnabled(gw)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] ${
                          gw.enabled
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            gw.enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Operational Metadata Line */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                    <span
                      className={
                        gw.enabled
                          ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                          : 'font-medium text-slate-500 dark:text-slate-400'
                      }
                    >
                      {gw.enabled ? 'Active on /shop' : 'Disabled'}
                    </span>
                    <span>·</span>
                    <span className="font-mono uppercase font-semibold text-slate-700 dark:text-slate-200">
                      {gw.mode === 'live' ? 'Live Mode' : 'Test Mode'}
                    </span>
                    <span>·</span>
                    <span
                      className={
                        secretsReady
                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                          : hasHostedLink
                            ? 'text-sky-700 dark:text-sky-400 font-medium'
                            : 'text-amber-700 dark:text-amber-400 font-medium'
                      }
                    >
                      {secretsReady
                        ? `Server Secrets Connected (${serverStatus.keyPreview})`
                        : hasHostedLink
                          ? 'Hosted Payment Link Configured'
                          : 'Awaiting Server Secrets'}
                    </span>
                  </div>

                  {/* Checkout Description Preview */}
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {gw.checkoutDescription}
                  </p>

                  {/* Required Server Secrets Reference */}
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#081021] border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                        <KeyRound className="w-3 h-3 text-[#C8921F]" aria-hidden="true" />
                        Server Secret Variables
                      </span>
                      <a
                        href={spec.dashboardUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#0B2559] dark:text-[#E0A82E] hover:underline font-medium"
                      >
                        <span>Merchant Portal</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {spec.requiredEnvVars.map((envName) => {
                        const isSet =
                          serverStatus &&
                          !serverStatus.missingEnvVars.includes(envName);
                        return (
                          <code
                            key={envName}
                            className={`px-2 py-0.5 rounded font-mono text-[10px] border ${
                              isSet
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                                : 'bg-white dark:bg-[#0F1B33] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {envName}
                          </code>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Action Row */}
                {canManage && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGateway({ ...gw });
                          setFormError(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Configure</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleMode(gw)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          Switch to {gw.mode === 'live' ? 'Test' : 'Live'}
                        </span>
                      </button>

                      {!gw.isDefault && (
                        <button
                          type="button"
                          onClick={() => void handleSetDefault(gw)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Star className="w-3 h-3" aria-hidden="true" />
                          <span>Set Default</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={testingId === gw.id}
                      onClick={() => void handleTestConnection(gw)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-[#0B2559] text-white text-xs font-medium disabled:opacity-60"
                    >
                      <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {testingId === gw.id ? 'Testing...' : 'Verify API'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
      </div>

      {/* Configure Gateway Modal */}
      {editingGateway && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="configure-gateway-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
          onClick={() => setEditingGateway(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-[#0F1B33] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3
                id="configure-gateway-title"
                className="text-base font-semibold text-[#0B2559] dark:text-white"
              >
                Configure {PAYMENT_GATEWAY_ENV_SPECS[editingGateway.id].providerName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingGateway(null)}
                aria-label="Close gateway configuration modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4 text-xs">
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 font-medium"
                >
                  {formError}
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Checkout Display Name *
                </label>
                <input
                  type="text"
                  required
                  value={editingGateway.name}
                  onChange={(e) =>
                    setEditingGateway({ ...editingGateway, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Checkout Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingGateway.checkoutDescription}
                  onChange={(e) =>
                    setEditingGateway({
                      ...editingGateway,
                      checkoutDescription: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Environment Mode
                  </label>
                  <select
                    value={editingGateway.mode}
                    onChange={(e) =>
                      setEditingGateway({
                        ...editingGateway,
                        mode: e.target.value as PaymentGatewayMode,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                  >
                    <option value="test">Test / Sandbox Mode</option>
                    <option value="live">Live / Production Mode</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                    Checkout Order Priority
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editingGateway.displayOrder}
                    onChange={(e) =>
                      setEditingGateway({
                        ...editingGateway,
                        displayOrder: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
                  Hosted Payment Page URL (Optional, https:// only)
                </label>
                <input
                  type="url"
                  value={editingGateway.checkoutUrl}
                  onChange={(e) =>
                    setEditingGateway({
                      ...editingGateway,
                      checkoutUrl: e.target.value,
                    })
                  }
                  placeholder="https://pages.razorpay.com/your-store-link"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081021] text-slate-900 dark:text-white"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Optional fallback redirect link if you prefer a gateway-hosted payment page before configuring API secrets.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#081021] border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">API Credentials:</strong>{' '}
                {PAYMENT_GATEWAY_ENV_SPECS[editingGateway.id].setupHint}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={editingGateway.enabled}
                    onChange={(e) =>
                      setEditingGateway({
                        ...editingGateway,
                        enabled: e.target.checked,
                        isDefault: e.target.checked ? editingGateway.isDefault : false,
                      })
                    }
                    className="accent-[#0B2559] dark:accent-[#C8921F]"
                  />
                  <span>Enable on /shop Checkout</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={editingGateway.isDefault}
                    onChange={(e) =>
                      setEditingGateway({
                        ...editingGateway,
                        enabled: e.target.checked ? true : editingGateway.enabled,
                        isDefault: e.target.checked,
                      })
                    }
                    className="accent-[#0B2559] dark:accent-[#C8921F]"
                  />
                  <span>Set as Default Gateway</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingGateway(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGateway}
                  className="px-4 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] font-semibold disabled:opacity-60"
                >
                  {savingGateway ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
