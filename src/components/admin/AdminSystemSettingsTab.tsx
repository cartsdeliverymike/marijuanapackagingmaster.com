import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react';
import {
  saveAdminSystemSettings,
  testAdminSystemConnection,
} from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import {
  ConnectionTestResult,
  MaskedSystemSettings,
  SecretSource,
} from '../../types/cms';

interface AdminSystemSettingsTabProps {
  settings: MaskedSystemSettings | null;
  onRefresh: () => Promise<void>;
}

type ProviderId = 'gemini' | 'openai' | 'resend';

export const AdminSystemSettingsTab: React.FC<AdminSystemSettingsTabProps> = ({
  settings,
  onRefresh,
}) => {
  const { lang, t } = useAdminI18n();

  const [geminiKey, setGeminiKey] = useState<string>('');
  const [geminiModel, setGeminiModel] = useState<string>('gemini-2.5-flash');
  const [clearGemini, setClearGemini] = useState<boolean>(false);

  const [openaiKey, setOpenaiKey] = useState<string>('');
  const [openaiModel, setOpenaiModel] = useState<string>('gpt-4o-mini');
  const [clearOpenai, setClearOpenai] = useState<boolean>(false);

  const [resendKey, setResendKey] = useState<string>('');
  const [resendFrom, setResendFrom] = useState<string>(
    'MPM Engineering Desk <onboarding@resend.dev>'
  );
  const [notifyEmail, setNotifyEmail] = useState<string>(
    'sales@marijuanapackagingmaster.com'
  );
  const [clearResend, setClearResend] = useState<boolean>(false);

  const [revealMap, setRevealMap] = useState<Record<ProviderId, boolean>>({
    gemini: false,
    openai: false,
    resend: false,
  });
  const [testingProvider, setTestingProvider] = useState<ProviderId | null>(null);
  const [testResults, setTestResults] = useState<
    Partial<Record<ProviderId, ConnectionTestResult>>
  >({});

  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setGeminiKey(settings.geminiApiKeyMasked || '');
    setGeminiModel(settings.geminiVisionModel || 'gemini-2.5-flash');
    setClearGemini(false);

    setOpenaiKey(settings.openaiApiKeyMasked || '');
    setOpenaiModel(settings.openaiVisionModel || 'gpt-4o-mini');
    setClearOpenai(false);

    setResendKey(settings.resendApiKeyMasked || '');
    setResendFrom(
      settings.resendFromEmail || 'MPM Engineering Desk <onboarding@resend.dev>'
    );
    setNotifyEmail(
      settings.inquiryNotifyEmail || 'sales@marijuanapackagingmaster.com'
    );
    setClearResend(false);
  }, [settings]);

  const sourceBadge = (source: SecretSource) => {
    if (source === 'admin') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
          <ShieldCheck className="h-3 w-3" />
          {t.systemSettings.sourceAdmin}
        </span>
      );
    }
    if (source === 'env') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
          {t.systemSettings.sourceEnv}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
        {t.systemSettings.sourceNone}
      </span>
    );
  };

  const handleTest = async (provider: ProviderId) => {
    setErrorMsg(null);
    setTestingProvider(provider);
    try {
      const apiKey =
        provider === 'gemini'
          ? clearGemini
            ? ''
            : geminiKey
          : provider === 'openai'
          ? clearOpenai
            ? ''
            : openaiKey
          : clearResend
          ? ''
          : resendKey;

      const model =
        provider === 'gemini'
          ? geminiModel
          : provider === 'openai'
          ? openaiModel
          : undefined;

      const result = await testAdminSystemConnection({
        provider,
        apiKey,
        model,
      });
      setTestResults((prev) => ({ ...prev, [provider]: result }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setTestingProvider(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setToastMsg(null);
    setSaving(true);
    try {
      await saveAdminSystemSettings({
        geminiApiKey: geminiKey,
        clearGeminiKey: clearGemini,
        geminiVisionModel: geminiModel,
        openaiApiKey: openaiKey,
        clearOpenaiKey: clearOpenai,
        openaiVisionModel: openaiModel,
        resendApiKey: resendKey,
        clearResendKey: clearResend,
        resendFromEmail: resendFrom,
        inquiryNotifyEmail: notifyEmail,
      });
      await onRefresh();
      setToastMsg(t.systemSettings.savedToast);
      window.setTimeout(() => setToastMsg(null), 5000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save system settings.');
    } finally {
      setSaving(false);
    }
  };

  const renderTestFeedback = (provider: ProviderId) => {
    const res = testResults[provider];
    if (!res) return null;
    const msg = lang === 'zh' ? res.messageZh : res.messageEn;
    return (
      <div
        data-testid={`test-result-${provider}`}
        className={`mt-2.5 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
          res.ok
            ? 'border-emerald-500/35 bg-emerald-50 text-emerald-900'
            : 'border-rose-500/35 bg-rose-50 text-rose-900'
        }`}
      >
        {res.ok ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        )}
        <div className="min-w-0 flex-1">
          <div>{msg}</div>
          {res.errorCode && (
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wide opacity-75">
              CODE: {res.errorCode} · SOURCE: {res.source}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderKeyInputRow = ({
    provider,
    label,
    placeholder,
    value,
    onChange,
    isCleared,
    hasAdminStored,
    onClearOverride,
    inputTestId,
    testBtnTestId,
    clearBtnTestId,
  }: {
    provider: ProviderId;
    label: string;
    placeholder: string;
    value: string;
    onChange: (next: string) => void;
    isCleared: boolean;
    hasAdminStored: boolean;
    onClearOverride: () => void;
    inputTestId: string;
    testBtnTestId: string;
    clearBtnTestId: string;
  }) => {
    const showingMaskedValue = value.includes('•');
    const isTesting = testingProvider === provider;

    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-700">
            {label}
          </span>
          {(hasAdminStored || value) && !isCleared && (
            <button
              type="button"
              data-testid={clearBtnTestId}
              onClick={onClearOverride}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.systemSettings.clearOverrideBtn}</span>
            </button>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px] flex-1">
            <input
              type={showingMaskedValue || revealMap[provider] ? 'text' : 'password'}
              data-testid={inputTestId}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              autoComplete="off"
              className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] py-2.5 pl-3 pr-10 font-mono text-xs text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
            />
            {!showingMaskedValue && value && (
              <button
                type="button"
                onClick={() =>
                  setRevealMap((p) => ({ ...p, [provider]: !p[provider] }))
                }
                aria-label="Toggle key visibility"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#0B0D0E]"
              >
                {revealMap[provider] ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid={testBtnTestId}
            disabled={isTesting}
            onClick={() => void handleTest(provider)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#0B0D0E] bg-[#0B0D0E] px-3.5 py-2.5 text-xs font-bold text-[#DFBD69] transition hover:bg-[#16191D] disabled:opacity-60"
          >
            {isTesting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{t.systemSettings.testingBtn}</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5" />
                <span>{t.systemSettings.testBtn}</span>
              </>
            )}
          </button>
        </div>

        {isCleared ? (
          <p className="mt-1.5 text-[11px] font-medium text-amber-700">
            {t.systemSettings.clearedPendingHint}
          </p>
        ) : showingMaskedValue ? (
          <p className="mt-1.5 text-[11px] text-zinc-500">
            {t.systemSettings.maskedHint}
          </p>
        ) : null}

        {renderTestFeedback(provider)}
      </div>
    );
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Top Dark Luxury Banner */}
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B0D0E] p-5 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold text-[#DFBD69]">
              <KeyRound className="h-4 w-4" />
              <span>{t.systemSettings.badgeEyebrow}</span>
            </div>
            <h2 className="mt-1 font-heading text-lg font-bold tracking-[-0.02em] text-white">
              {t.systemSettings.pageTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-300">
              {t.systemSettings.pageDesc}
            </p>
          </div>
          {settings?.updatedAt && (
            <div className="rounded-xl border border-white/10 bg-[#16191D] px-3 py-2 text-[11px] text-zinc-300">
              <div>{t.systemSettings.lastUpdatedPrefix}:</div>
              <div className="font-bold text-[#DFBD69]">
                {settings.updatedBy || 'Super Admin'} ·{' '}
                {new Date(settings.updatedAt).toLocaleString()}
              </div>
            </div>
          )}
        </div>

        {/* Priority Explainer Strip */}
        <div className="mt-4 rounded-xl border border-[#D4AF37]/30 bg-[#16191D] px-4 py-3 text-xs">
          <div className="font-bold text-[#DFBD69]">
            {t.systemSettings.priorityBannerTitle}
          </div>
          <div className="mt-1 text-[11px] leading-relaxed text-zinc-300">
            {t.systemSettings.priorityBannerDesc}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
          {errorMsg}
        </div>
      )}

      {toastMsg && (
        <div
          data-testid="system-settings-saved-toast"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-50 p-3 text-xs font-bold text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. Google Gemini Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B0D0E] text-[#DFBD69]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-sm font-bold text-[#0B0D0E]">
                {t.systemSettings.geminiTitle}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-600">
                {t.systemSettings.geminiDesc}
              </p>
            </div>
          </div>
          {sourceBadge(settings?.geminiSource || 'none')}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            {renderKeyInputRow({
              provider: 'gemini',
              label: t.systemSettings.geminiKeyLabel,
              placeholder: t.systemSettings.geminiKeyPh,
              value: geminiKey,
              onChange: (next) => {
                setClearGemini(false);
                setGeminiKey(next);
              },
              isCleared: clearGemini,
              hasAdminStored: Boolean(settings?.hasAdminGeminiKey),
              onClearOverride: () => {
                setClearGemini(true);
                setGeminiKey('');
              },
              inputTestId: 'input-gemini-key',
              testBtnTestId: 'test-conn-gemini',
              clearBtnTestId: 'clear-gemini-key',
            })}
          </div>

          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-700">
              {t.systemSettings.geminiModelLabel}
            </span>
            <input
              type="text"
              value={geminiModel}
              onChange={(e) => setGeminiModel(e.target.value)}
              placeholder="gemini-2.5-flash"
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2.5 text-xs font-semibold text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* 2. OpenAI Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B0D0E] text-[#DFBD69]">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-sm font-bold text-[#0B0D0E]">
                {t.systemSettings.openaiTitle}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-600">
                {t.systemSettings.openaiDesc}
              </p>
            </div>
          </div>
          {sourceBadge(settings?.openaiSource || 'none')}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            {renderKeyInputRow({
              provider: 'openai',
              label: t.systemSettings.openaiKeyLabel,
              placeholder: t.systemSettings.openaiKeyPh,
              value: openaiKey,
              onChange: (next) => {
                setClearOpenai(false);
                setOpenaiKey(next);
              },
              isCleared: clearOpenai,
              hasAdminStored: Boolean(settings?.hasAdminOpenaiKey),
              onClearOverride: () => {
                setClearOpenai(true);
                setOpenaiKey('');
              },
              inputTestId: 'input-openai-key',
              testBtnTestId: 'test-conn-openai',
              clearBtnTestId: 'clear-openai-key',
            })}
          </div>

          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-700">
              {t.systemSettings.openaiModelLabel}
            </span>
            <input
              type="text"
              value={openaiModel}
              onChange={(e) => setOpenaiModel(e.target.value)}
              placeholder="gpt-4o-mini"
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2.5 text-xs font-semibold text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* 3. Resend Email API Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B0D0E] text-[#DFBD69]">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading text-sm font-bold text-[#0B0D0E]">
                {t.systemSettings.resendTitle}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-600">
                {t.systemSettings.resendDesc}
              </p>
            </div>
          </div>
          {sourceBadge(settings?.resendSource || 'none')}
        </div>

        <div className="mt-4 space-y-4">
          {renderKeyInputRow({
            provider: 'resend',
            label: t.systemSettings.resendKeyLabel,
            placeholder: t.systemSettings.resendKeyPh,
            value: resendKey,
            onChange: (next) => {
              setClearResend(false);
              setResendKey(next);
            },
            isCleared: clearResend,
            hasAdminStored: Boolean(settings?.hasAdminResendKey),
            onClearOverride: () => {
              setClearResend(true);
              setResendKey('');
            },
            inputTestId: 'input-resend-key',
            testBtnTestId: 'test-conn-resend',
            clearBtnTestId: 'clear-resend-key',
          })}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-700">
                {t.systemSettings.resendFromLabel}
              </span>
              <input
                type="text"
                value={resendFrom}
                onChange={(e) => setResendFrom(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-700">
                {t.systemSettings.notifyEmailLabel}
              </span>
              <input
                type="email"
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          data-testid="save-system-settings-btn"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-6 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105 disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.systemSettings.savingBtn}</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>{t.systemSettings.saveBtn}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
