import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Compass, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { fetchAuthConfig, fetchPublicSiteSettings, loginAdmin } from '../../lib/api';
import { AdminLangToggle, useAdminI18n } from '../../locales/adminI18n';
import { AuthConfigResponse, BrandingSettings } from '../../types/cms';
import { clampLogoHeight, resolveDarkSurfaceLogo } from '../../utils/branding';
import { navigateTo } from '../../utils/router';

interface AdminLoginProps {
  branding?: BrandingSettings;
  companyName?: string;
  onSuccess: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({
  branding,
  companyName,
  onSuccess,
}) => {
  const { t } = useAdminI18n();
  const [authCfg, setAuthCfg] = useState<AuthConfigResponse | null>(null);
  const [liveBranding, setLiveBranding] = useState<BrandingSettings | undefined>(branding);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLiveBranding(branding);
  }, [branding]);

  useEffect(() => {
    fetchAuthConfig()
      .then((cfg) => {
        setAuthCfg(cfg);
        if (cfg.defaultLocalEmail) {
          setEmail(cfg.defaultLocalEmail);
        }
      })
      .catch(() => {});

    fetchPublicSiteSettings()
      .then((s) => {
        if (s?.branding) setLiveBranding(s.branding);
      })
      .catch(() => {});
  }, []);

  const effectiveBranding = liveBranding || branding;
  const loginLogoUrl = resolveDarkSurfaceLogo(effectiveBranding);
  const loginLogoHeight = Math.min(56, clampLogoHeight(effectiveBranding?.logoHeightPx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await loginAdmin(email.trim(), password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.login.authFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#0B0D0E] px-4 py-12 text-white">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigateTo('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 transition hover:text-[#DFBD69]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t.login.backToStorefront}
          </button>
          <AdminLangToggle />
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-white text-[#0B0D0E] shadow-2xl">
          <div className="border-b border-[#D4AF37]/20 bg-[#16191D] px-6 py-5 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {loginLogoUrl ? (
                  <div>
                    <img
                      data-testid="admin-login-brand-logo"
                      src={loginLogoUrl}
                      alt={companyName || 'Marijuana Packaging Master'}
                      style={{ height: `${loginLogoHeight}px` }}
                      className="mb-1.5 w-auto max-w-[220px] object-contain"
                    />
                    <h1 className="font-heading text-base font-bold tracking-[-0.02em] text-white">
                      {t.login.title}
                    </h1>
                  </div>
                ) : (
                  <>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#0B0D0E] text-[#DFBD69]">
                      <Compass className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold tracking-wider text-[#DFBD69]">
                        {t.login.eyebrow}
                      </div>
                      <h1 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
                        {t.login.title}
                      </h1>
                    </div>
                  </>
                )}
              </div>
              <Lock className="h-5 w-5 shrink-0 text-[#DFBD69]" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            {authCfg && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B0D0E]">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  {t.login.authLabel}:{' '}
                  {authCfg.authMode === 'supabase' ? t.login.authSupabase : t.login.authLocal}
                </span>
                <span className="text-zinc-500">
                  {t.login.storageLabel}: {authCfg.storageMode} · {t.login.mailLabel}:{' '}
                  {authCfg.emailMode}
                </span>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-medium text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                {t.login.emailLabel}
              </span>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.login.emailPlaceholder}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                {t.login.passwordLabel}
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.login.passwordPlaceholder}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            {authCfg?.authMode === 'local' && authCfg.defaultLocalEmail && (
              <div className="rounded-xl border border-[#D4AF37]/30 bg-[#FAFAFA] p-3 text-xs text-zinc-700">
                <div className="font-bold text-[#0B0D0E]">{t.login.localDevTitle}</div>
                <div className="mt-1">
                  {t.login.localDevDefaultPw}{' '}
                  <span className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-semibold text-[#0B0D0E]">
                    mpm-factory-admin
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(authCfg.defaultLocalEmail || 'admin@marijuanapackagingmaster.com');
                    setPassword('mpm-factory-admin');
                  }}
                  className="mt-2 font-semibold text-[#9A7209] underline"
                >
                  {t.login.fillLocalCreds}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-3 text-sm font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#0B0D0E]" />
                  <span>{t.login.signingIn}</span>
                </>
              ) : (
                <span>{t.login.signInBtn}</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
