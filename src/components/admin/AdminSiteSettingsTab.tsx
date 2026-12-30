import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Factory,
  Film,
  Globe2,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { UniversalDropzone } from '../UniversalDropzone';
import { FactoryTourItem } from '../../data/factoryTour';
import { FaqEntry } from '../../data/faq';
import { saveAdminSiteSettings, uploadAdminMedia } from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import { containsChinese } from '../../locales/packagingGlossary';
import {
  DEFAULT_BRANDING,
  DEFAULT_SECTION_VISIBILITY,
  MediaAsset,
  PublishStatus,
  SectionVisibility,
  SiteSettings,
} from '../../types/cms';
import {
  clampLogoHeight,
  resolveDarkSurfaceLogo,
  resolveLightSurfaceLogo,
} from '../../utils/branding';
import { computeHeroOverlay } from '../../utils/heroOverlay';
import { navigateTo } from '../../utils/router';
import { PublishStatusSwitch } from './PublishStatusSwitch';

interface AdminSiteSettingsTabProps {
  settings: SiteSettings;
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
}

const SPAN_OPTIONS = [
  { value: 'md:col-span-2 md:row-span-2', label: 'Hero 2×2 (Featured Large)' },
  { value: 'md:col-span-1 md:row-span-2', label: 'Tall 1×2 (Vertical)' },
  { value: 'md:col-span-2 md:row-span-1', label: 'Wide 2×1 (Banner)' },
  { value: 'md:col-span-1 md:row-span-1', label: 'Standard 1×1 (Square)' },
];

export const AdminSiteSettingsTab: React.FC<AdminSiteSettingsTabProps> = ({
  settings,
  mediaAssets,
  onRefresh,
}) => {
  const { lang, t } = useAdminI18n();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadFileName, setUploadFileName] = useState<string | null>(null);
  const [uploadFileSize, setUploadFileSize] = useState<number | null>(null);
  const [togglingSection, setTogglingSection] = useState<keyof SectionVisibility | null>(null);
  const [libraryPickerTarget, setLibraryPickerTarget] = useState<{
    kind: 'image' | 'video';
    target: string;
  } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const videoAssets = useMemo(
    () => mediaAssets.filter((a) => a.kind === 'video'),
    [mediaAssets]
  );
  const imageAssets = useMemo(
    () => mediaAssets.filter((a) => a.kind === 'image'),
    [mediaAssets]
  );

  const cjkErrors = useMemo(() => {
    const flagged: string[] = [];
    const heroFields: [string, string][] = [
      [t.siteSettings.heroFactoryBadge, draft.hero.factoryBadgeLabel],
      [t.siteSettings.heroEyebrow, draft.hero.eyebrow],
      [t.siteSettings.heroHeadline, draft.hero.headline],
      [t.siteSettings.heroSubheadline, draft.hero.subheadline],
      [t.siteSettings.heroPrimaryCta, draft.hero.primaryCtaLabel],
      [t.siteSettings.heroSecondaryCta, draft.hero.secondaryCtaLabel],
    ];
    for (const [label, val] of heroFields) {
      if (containsChinese(val)) flagged.push(label);
    }

    const contactFields: [string, string][] = [
      [t.siteSettings.companyNameLabel, draft.contact.companyName],
      [t.siteSettings.defaultMoqLabel, draft.contact.defaultMoq],
      [t.siteSettings.defaultLeadTimeLabel, draft.contact.defaultLeadTimeDays],
      [t.siteSettings.factoryLocationLabel, draft.contact.factoryLocation],
    ];
    for (const [label, val] of contactFields) {
      if (containsChinese(val)) flagged.push(label);
    }

    draft.factoryTour.forEach((st, idx) => {
      if (
        containsChinese(st.stationCode) ||
        containsChinese(st.title) ||
        containsChinese(st.subtitle) ||
        containsChinese(st.caption) ||
        containsChinese(st.metricLabel) ||
        containsChinese(st.metricValue) ||
        st.specs.some((sp) => containsChinese(sp))
      ) {
        flagged.push(`Factory Station #${idx + 1}`);
      }
    });

    draft.faqs.forEach((f, idx) => {
      if (containsChinese(f.tag) || containsChinese(f.question) || containsChinese(f.answer)) {
        flagged.push(`FAQ #${idx + 1}`);
      }
    });

    return flagged;
  }, [draft, t.siteSettings]);

  const handleUploadAsset = async (
    file: File,
    targetKey: string,
    applyUrl: (url: string) => void
  ) => {
    setErrorMsg(null);
    setUploadingTarget(targetKey);
    setUploadProgress(0);
    setUploadFileName(file.name);
    setUploadFileSize(file.size);
    try {
      const asset = await uploadAdminMedia(file, (pct) => setUploadProgress(pct));
      applyUrl(asset.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingTarget(null);
      setUploadProgress(0);
      setUploadFileName(null);
      setUploadFileSize(null);
    }
  };

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);
    if (cjkErrors.length > 0) {
      setErrorMsg(`${t.siteSettings.cjkWarning} (${cjkErrors.join(', ')})`);
      return;
    }

    setSaving(true);
    try {
      const updated = await saveAdminSiteSettings(draft);
      setDraft(updated);
      setSavedNotice(true);
      await onRefresh();
      window.setTimeout(() => setSavedNotice(false), 4500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const updateStation = (index: number, patch: Partial<FactoryTourItem>) => {
    setDraft((prev) => ({
      ...prev,
      factoryTour: prev.factoryTour.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const addStation = () => {
    const nextNum = draft.factoryTour.length + 1;
    const newStation: FactoryTourItem = {
      id: `station-${Date.now()}`,
      stationCode: `STATION 0${nextNum} // WORKSHOP`,
      title: 'Custom Finishing & Die-Cutting Bay',
      subtitle: 'Automated Hot Foil & Quality Control',
      caption:
        'Describe equipment tolerance, capacity, and export packaging quality checks for this production zone.',
      metricLabel: 'Capacity',
      metricValue: '60,000 Units/Day',
      mediaType: 'image',
      imageUrl: '/media/factory-printing.jpg',
      videoUrl: '',
      gridSpanClass: 'md:col-span-1 md:row-span-1',
      specs: [
        'PFAS-free soy and aqueous coating station',
        'Automated die-cut registration inspection',
      ],
    };
    setDraft((prev) => ({
      ...prev,
      factoryTour: [...prev.factoryTour, newStation],
    }));
  };

  const removeStation = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      factoryTour: prev.factoryTour.filter((_, idx) => idx !== index),
    }));
  };

  const updateFaq = (index: number, patch: Partial<FaqEntry>) => {
    setDraft((prev) => ({
      ...prev,
      faqs: prev.faqs.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    }));
  };

  const addFaq = () => {
    const nextFaq: FaqEntry = {
      id: `faq-${Date.now()}`,
      tag: 'CUSTOMIZATION',
      question: 'Can we combine standard folding cartons with CR tubes in one shipment?',
      answer:
        'Yes. We consolidate standard retail cartons, rigid gift boxes, and certified CR primary containers onto mixed 48x40 GMA export pallets to minimize freight cost.',
      status: 'draft',
    };
    setDraft((prev) => ({
      ...prev,
      faqs: [...prev.faqs, nextFaq],
    }));
  };

  const sectionVisibility: SectionVisibility = {
    ...DEFAULT_SECTION_VISIBILITY,
    ...(draft.sectionVisibility || {}),
  };

  const handleToggleSection = async (key: keyof SectionVisibility, nextVisible: boolean) => {
    const nextVis: SectionVisibility = {
      ...sectionVisibility,
      [key]: nextVisible,
    };
    setDraft((prev) => ({ ...prev, sectionVisibility: nextVis }));
    setTogglingSection(key);
    setErrorMsg(null);
    try {
      const updated = await saveAdminSiteSettings({
        ...draft,
        sectionVisibility: nextVis,
      });
      setDraft(updated);
      setSavedNotice(true);
      await onRefresh();
      window.setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update section visibility');
    } finally {
      setTogglingSection(null);
    }
  };

  const removeFaq = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, idx) => idx !== index),
    }));
  };

  const branding = {
    ...DEFAULT_BRANDING,
    ...(draft.branding || {}),
    logoHeightPx: clampLogoHeight(draft.branding?.logoHeightPx),
  };

  const applyLibraryUrl = (url: string) => {
    if (!libraryPickerTarget) return;
    const { target } = libraryPickerTarget;
    if (target === 'hero-video') {
      setDraft((prev) => ({ ...prev, hero: { ...prev.hero, videoUrl: url } }));
    } else if (target === 'hero-poster') {
      setDraft((prev) => ({ ...prev, hero: { ...prev.hero, posterUrl: url } }));
    } else if (target === 'branding-logo') {
      setDraft((prev) => ({
        ...prev,
        branding: { ...DEFAULT_BRANDING, ...(prev.branding || {}), logoUrl: url },
      }));
    } else if (target === 'branding-logo-light') {
      setDraft((prev) => ({
        ...prev,
        branding: { ...DEFAULT_BRANDING, ...(prev.branding || {}), logoLightUrl: url },
      }));
    } else if (target === 'branding-favicon') {
      setDraft((prev) => ({
        ...prev,
        branding: { ...DEFAULT_BRANDING, ...(prev.branding || {}), faviconUrl: url },
      }));
    } else if (target.startsWith('station-image-')) {
      const idx = Number(target.replace('station-image-', ''));
      updateStation(idx, { imageUrl: url });
    } else if (target.startsWith('station-video-')) {
      const idx = Number(target.replace('station-video-', ''));
      updateStation(idx, { videoUrl: url });
    }
    setLibraryPickerTarget(null);
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      {/* Top Save Bar */}
      <div className="sticky top-[57px] z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#0B0D0E] px-5 py-4 text-white shadow-lg">
        <div>
          <h2 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
            {t.siteSettings.pageTitle}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-300">{t.siteSettings.pageDesc}</p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{saving ? t.siteSettings.saving : t.siteSettings.saveAllBtn}</span>
        </button>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{t.siteSettings.savedToast}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {cjkErrors.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/50 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <div>{t.siteSettings.cjkWarning}</div>
            <div className="mt-1 text-[11px] font-bold text-rose-700">
              {cjkErrors.join(' · ')}
            </div>
          </div>
        </div>
      )}

      {/* Optional Media Library Modal Drawer inline */}
      {libraryPickerTarget && (
        <div className="rounded-2xl border-2 border-[#D4AF37] bg-white p-4 shadow-xl">
          <div className="mb-3 flex items-center justify-between text-xs font-bold text-[#0B0D0E]">
            <span>
              {libraryPickerTarget.kind === 'video'
                ? t.products.librarySelectVideo
                : t.products.librarySelectImage}
            </span>
            <button
              type="button"
              onClick={() => setLibraryPickerTarget(null)}
              className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs text-zinc-600 hover:text-[#0B0D0E]"
            >
              {t.products.close}
            </button>
          </div>
          <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-4 md:grid-cols-6">
            {(libraryPickerTarget.kind === 'video' ? videoAssets : imageAssets).map((asset) => (
              <button
                key={asset.url}
                type="button"
                onClick={() => applyLibraryUrl(asset.url)}
                className="overflow-hidden rounded-xl border border-zinc-200 p-2 text-left transition hover:border-[#DFBD69]"
              >
                {asset.kind === 'image' ? (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="h-16 w-full rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-full items-center justify-center rounded-lg bg-[#0B0D0E] text-[#DFBD69]">
                    <Film className="h-5 w-5" />
                  </div>
                )}
                <div className="mt-1.5 truncate text-[10px] font-semibold text-[#0B0D0E]">
                  {asset.name}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 0: GLOBAL STOREFRONT MODULE VISIBILITY CONTROLS */}
      <section
        data-testid="admin-section-visibility"
        className="rounded-2xl border border-[#D4AF37]/35 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-[#9A7209]" />
            <div>
              <h3 className="font-heading text-base font-bold text-[#0B0D0E]">
                {t.siteSettings.visibilityTitle}
              </h3>
              <p className="text-xs text-zinc-500">{t.siteSettings.visibilityDesc}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {(
            [
              {
                key: 'headerPersonaSwitcher',
                title: t.siteSettings.modules.headerPersonaSwitcherTitle,
                desc: t.siteSettings.modules.headerPersonaSwitcherDesc,
              },
              {
                key: 'retailRigid',
                title: t.siteSettings.modules.retailRigidTitle,
                desc: t.siteSettings.modules.retailRigidDesc,
              },
              {
                key: 'crPackaging',
                title: t.siteSettings.modules.crPackagingTitle,
                desc: t.siteSettings.modules.crPackagingDesc,
              },
              {
                key: 'printFinishes',
                title: t.siteSettings.modules.printFinishesTitle,
                desc: t.siteSettings.modules.printFinishesDesc,
              },
              {
                key: 'studio3D',
                title: t.siteSettings.modules.studio3DTitle,
                desc: t.siteSettings.modules.studio3DDesc,
              },
              {
                key: 'cadDielineLab',
                title: t.siteSettings.modules.cadDielineLabTitle,
                desc: t.siteSettings.modules.cadDielineLabDesc,
              },
              {
                key: 'factoryTour',
                title: t.siteSettings.modules.factoryTourTitle,
                desc: t.siteSettings.modules.factoryTourDesc,
              },
              {
                key: 'roiCalculator',
                title: t.siteSettings.modules.roiCalculatorTitle,
                desc: t.siteSettings.modules.roiCalculatorDesc,
              },
              {
                key: 'personaSection',
                title: t.siteSettings.modules.personaSectionTitle,
                desc: t.siteSettings.modules.personaSectionDesc,
              },
              {
                key: 'technicalArchive',
                title: t.siteSettings.modules.technicalArchiveTitle,
                desc: t.siteSettings.modules.technicalArchiveDesc,
              },
              {
                key: 'complianceMatrix',
                title: t.siteSettings.modules.complianceMatrixTitle,
                desc: t.siteSettings.modules.complianceMatrixDesc,
              },
              {
                key: 'blogInsights',
                title: t.siteSettings.modules.blogInsightsTitle,
                desc: t.siteSettings.modules.blogInsightsDesc,
              },
              {
                key: 'faqSection',
                title: t.siteSettings.modules.faqSectionTitle,
                desc: t.siteSettings.modules.faqSectionDesc,
              },
            ] as { key: keyof SectionVisibility; title: string; desc: string }[]
          ).map((mod) => {
            const visible = sectionVisibility[mod.key] !== false;
            return (
              <div
                key={mod.key}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                  visible
                    ? 'border-emerald-200 bg-emerald-50/35'
                    : 'border-zinc-200 bg-zinc-50/80'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-[#0B0D0E]">{mod.title}</div>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-600">{mod.desc}</p>
                </div>
                <div className="flex items-center justify-between border-t border-zinc-200/70 pt-2.5">
                  <PublishStatusSwitch
                    size="md"
                    status={visible ? 'published' : 'draft'}
                    busy={togglingSection === mod.key}
                    testId={`visibility-switch-${mod.key}`}
                    publishedLabel={t.siteSettings.visibleBadge}
                    draftLabel={t.siteSettings.hiddenBadge}
                    onChange={(next) =>
                      void handleToggleSection(mod.key, next === 'published')
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 0B: BRAND LOGO & BROWSER FAVICON CONFIGURATION */}
      <section
        data-testid="admin-branding-section"
        className="rounded-2xl border border-[#D4AF37]/35 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#9A7209]" />
            <h3 className="font-heading text-base font-bold text-[#0B0D0E]">
              {t.siteSettings.brandingTitle}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">{t.siteSettings.brandingDesc}</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {/* 1. Primary Brand Logo */}
          <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0B0D0E]">
                {t.siteSettings.primaryLogoLabel}
              </span>
              <button
                type="button"
                onClick={() =>
                  setLibraryPickerTarget({ kind: 'image', target: 'branding-logo' })
                }
                className="shrink-0 text-[11px] font-semibold text-[#9A7209] hover:underline"
              >
                {t.products.pickFromLibrary}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">{t.siteSettings.primaryLogoHint}</p>

            <input
              type="text"
              value={branding.logoUrl}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  branding: { ...DEFAULT_BRANDING, ...(p.branding || {}), logoUrl: e.target.value },
                }))
              }
              placeholder="/uploads/brand-logo.svg"
              className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
            />

            <div className="mt-2 space-y-2">
              <UniversalDropzone
                testId="branding-logo-dropzone"
                inputTestId="branding-logo-input"
                variant="light"
                lang={lang}
                compact
                accept="image/svg+xml,.svg,image/png,image/webp,image/avif"
                maxSizeBytes={8 * 1024 * 1024}
                maxSizeLabel="8 MB"
                uploading={uploadingTarget === 'branding-logo'}
                progress={uploadProgress}
                activeFileName={uploadingTarget === 'branding-logo' ? uploadFileName : null}
                activeFileSizeBytes={uploadingTarget === 'branding-logo' ? uploadFileSize : null}
                title={t.siteSettings.uploadLogoBtn}
                subtitle="SVG, PNG, WEBP, AVIF (max 8 MB)"
                onFilesSelected={(files) => {
                  if (files[0]) {
                    void handleUploadAsset(files[0], 'branding-logo', (url) =>
                      setDraft((p) => ({
                        ...p,
                        branding: { ...DEFAULT_BRANDING, ...(p.branding || {}), logoUrl: url },
                      }))
                    );
                  }
                }}
              />

              {branding.logoUrl && (
                <button
                  type="button"
                  data-testid="branding-logo-clear"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      branding: { ...DEFAULT_BRANDING, ...(p.branding || {}), logoUrl: '' },
                    }))
                  }
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-rose-700"
                >
                  {t.siteSettings.clearAssetBtn}
                </button>
              )}
            </div>
          </div>

          {/* 2. Optional Light / Inverted Logo */}
          <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0B0D0E]">
                {t.siteSettings.lightLogoLabel}
              </span>
              <button
                type="button"
                onClick={() =>
                  setLibraryPickerTarget({ kind: 'image', target: 'branding-logo-light' })
                }
                className="shrink-0 text-[11px] font-semibold text-[#9A7209] hover:underline"
              >
                {t.products.pickFromLibrary}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">{t.siteSettings.lightLogoHint}</p>

            <input
              type="text"
              value={branding.logoLightUrl}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  branding: {
                    ...DEFAULT_BRANDING,
                    ...(p.branding || {}),
                    logoLightUrl: e.target.value,
                  },
                }))
              }
              placeholder="/uploads/brand-logo-white.svg"
              className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
            />

            <div className="mt-2 space-y-2">
              <UniversalDropzone
                testId="branding-logo-light-dropzone"
                inputTestId="branding-logo-light-input"
                variant="light"
                lang={lang}
                compact
                accept="image/svg+xml,.svg,image/png,image/webp,image/avif"
                maxSizeBytes={8 * 1024 * 1024}
                maxSizeLabel="8 MB"
                uploading={uploadingTarget === 'branding-logo-light'}
                progress={uploadProgress}
                activeFileName={
                  uploadingTarget === 'branding-logo-light' ? uploadFileName : null
                }
                activeFileSizeBytes={
                  uploadingTarget === 'branding-logo-light' ? uploadFileSize : null
                }
                title={t.siteSettings.uploadLogoBtn}
                subtitle="SVG, PNG, WEBP, AVIF (max 8 MB)"
                onFilesSelected={(files) => {
                  if (files[0]) {
                    void handleUploadAsset(files[0], 'branding-logo-light', (url) =>
                      setDraft((p) => ({
                        ...p,
                        branding: {
                          ...DEFAULT_BRANDING,
                          ...(p.branding || {}),
                          logoLightUrl: url,
                        },
                      }))
                    );
                  }
                }}
              />

              {branding.logoLightUrl && (
                <button
                  type="button"
                  data-testid="branding-logo-light-clear"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      branding: { ...DEFAULT_BRANDING, ...(p.branding || {}), logoLightUrl: '' },
                    }))
                  }
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-rose-700"
                >
                  {t.siteSettings.clearAssetBtn}
                </button>
              )}
            </div>
          </div>

          {/* 3. Browser Tab Favicon */}
          <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0B0D0E]">
                {t.siteSettings.faviconLabel}
              </span>
              <button
                type="button"
                onClick={() =>
                  setLibraryPickerTarget({ kind: 'image', target: 'branding-favicon' })
                }
                className="shrink-0 text-[11px] font-semibold text-[#9A7209] hover:underline"
              >
                {t.products.pickFromLibrary}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">{t.siteSettings.faviconHint}</p>

            <input
              type="text"
              value={branding.faviconUrl}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  branding: {
                    ...DEFAULT_BRANDING,
                    ...(p.branding || {}),
                    faviconUrl: e.target.value,
                  },
                }))
              }
              placeholder="/uploads/favicon.svg"
              className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
            />

            <div className="mt-2 space-y-2">
              <UniversalDropzone
                testId="branding-favicon-dropzone"
                inputTestId="branding-favicon-input"
                variant="light"
                lang={lang}
                compact
                accept="image/svg+xml,.svg,image/png,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
                maxSizeBytes={2 * 1024 * 1024}
                maxSizeLabel="2 MB"
                uploading={uploadingTarget === 'branding-favicon'}
                progress={uploadProgress}
                activeFileName={uploadingTarget === 'branding-favicon' ? uploadFileName : null}
                activeFileSizeBytes={
                  uploadingTarget === 'branding-favicon' ? uploadFileSize : null
                }
                title={t.siteSettings.uploadFaviconBtn}
                subtitle="ICO, SVG, PNG, WEBP (max 2 MB)"
                onFilesSelected={(files) => {
                  if (files[0]) {
                    void handleUploadAsset(files[0], 'branding-favicon', (url) =>
                      setDraft((p) => ({
                        ...p,
                        branding: { ...DEFAULT_BRANDING, ...(p.branding || {}), faviconUrl: url },
                      }))
                    );
                  }
                }}
              />

              {branding.faviconUrl && (
                <button
                  type="button"
                  data-testid="branding-favicon-clear"
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      branding: { ...DEFAULT_BRANDING, ...(p.branding || {}), faviconUrl: '' },
                    }))
                  }
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 hover:border-rose-300 hover:text-rose-700"
                >
                  {t.siteSettings.clearAssetBtn}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Logo Height Slider + Dual Surface Live Previews */}
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-[#D4AF37]/35 bg-[#FAFAFA] p-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B0D0E]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#9A7209]" />
                {t.siteSettings.logoHeightLabel}
              </span>
              <span
                data-testid="branding-logo-height-value"
                className="rounded-md bg-[#0B0D0E] px-2 py-0.5 text-xs font-bold tabular-nums text-[#DFBD69]"
              >
                {branding.logoHeightPx}px
              </span>
            </div>

            <input
              type="range"
              min={32}
              max={80}
              step={1}
              data-testid="branding-logo-height-slider"
              value={branding.logoHeightPx}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  branding: {
                    ...DEFAULT_BRANDING,
                    ...(p.branding || {}),
                    logoHeightPx: clampLogoHeight(Number(e.target.value)),
                  },
                }))
              }
              className="mt-3 h-2 w-full cursor-pointer accent-[#B8860B]"
            />

            <div className="mt-1.5 flex justify-between text-[10px] font-semibold tabular-nums text-zinc-500">
              <span>32px (Compact)</span>
              <span>40px (Default)</span>
              <span>80px (Bold)</span>
            </div>

            {/* Miniature Browser Tab Preview */}
            <div className="mt-4 border-t border-zinc-200 pt-3">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {t.siteSettings.browserTabPreview}
              </div>
              <div className="inline-flex max-w-full items-center gap-2 rounded-t-lg border border-b-0 border-zinc-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0B0D0E] shadow-sm">
                {branding.faviconUrl ? (
                  <img
                    src={branding.faviconUrl}
                    alt="Favicon preview"
                    className="h-4 w-4 shrink-0 object-contain"
                  />
                ) : (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#0F241D] text-[9px] font-bold text-[#DFBD69]">
                    M
                  </span>
                )}
                <span className="truncate">
                  {draft.contact.companyName || 'Marijuana Packaging Master'}
                </span>
              </div>
            </div>
          </div>

          {/* Dark vs Light Surface Live Logo Previews */}
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            <div className="flex flex-col justify-between rounded-xl border border-[#C5A059]/35 bg-[#0F241D] p-4 text-white">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFBD69]">
                {t.siteSettings.darkSurfacePreview}
              </div>
              <div className="my-3 flex min-h-[84px] items-center">
                {resolveDarkSurfaceLogo(branding) ? (
                  <img
                    src={resolveDarkSurfaceLogo(branding)}
                    alt="Dark header logo preview"
                    style={{ height: `${branding.logoHeightPx}px` }}
                    className="w-auto max-w-full object-contain"
                  />
                ) : (
                  <div>
                    <div className="font-heading text-sm font-bold text-white">
                      {draft.contact.companyName || 'MARIJUANA PACKAGING MASTER'}
                    </div>
                    <div className="text-[10.5px] text-zinc-300">
                      {t.siteSettings.fallbackTextNote}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-[#F5F2EB] p-4 text-[#0F241D]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#9A7209]">
                {t.siteSettings.lightSurfacePreview}
              </div>
              <div className="my-3 flex min-h-[84px] items-center">
                {resolveLightSurfaceLogo(branding) ? (
                  <img
                    src={resolveLightSurfaceLogo(branding)}
                    alt="Light paper logo preview"
                    style={{ height: `${branding.logoHeightPx}px` }}
                    className="w-auto max-w-full object-contain"
                  />
                ) : (
                  <div>
                    <div className="font-heading text-sm font-bold text-[#0F241D]">
                      {draft.contact.companyName || 'MARIJUANA PACKAGING MASTER'}
                    </div>
                    <div className="text-[10.5px] text-zinc-500">
                      {t.siteSettings.fallbackTextNote}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: HERO SETTINGS */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 border-b border-zinc-100 pb-3">
          <Layers className="h-4 w-4 text-[#9A7209]" />
          <h3 className="font-heading text-base font-bold text-[#0B0D0E]">
            {t.siteSettings.sectionHero}
          </h3>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Media Pickers */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#0B0D0E]">
                <span className="inline-flex items-center gap-1.5">
                  <Film className="h-3.5 w-3.5 text-[#9A7209]" />
                  {t.siteSettings.heroVideoUrl}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLibraryPickerTarget({ kind: 'video', target: 'hero-video' })
                  }
                  className="text-[11px] font-semibold text-[#9A7209] hover:underline"
                >
                  {t.products.pickFromLibrary}
                </button>
              </div>
              <video
                src={draft.hero.videoUrl || '/media/factory-hero.mp4'}
                poster={draft.hero.posterUrl}
                muted
                playsInline
                controls
                className="mt-2.5 h-36 w-full rounded-lg bg-[#0B0D0E] object-cover"
              />
              <div className="mt-2.5 space-y-2">
                <UniversalDropzone
                  testId="hero-video-dropzone"
                  inputTestId="hero-video-input"
                  variant="light"
                  lang={lang}
                  compact
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  maxSizeBytes={100 * 1024 * 1024}
                  maxSizeLabel="100 MB"
                  uploading={uploadingTarget === 'hero-video'}
                  progress={uploadProgress}
                  activeFileName={uploadingTarget === 'hero-video' ? uploadFileName : null}
                  activeFileSizeBytes={uploadingTarget === 'hero-video' ? uploadFileSize : null}
                  title={t.siteSettings.uploadVideoBtn}
                  subtitle="MP4, WebM, MOV (max 100 MB · FFmpeg auto-transcodes)"
                  onFilesSelected={(files) => {
                    if (files[0]) {
                      void handleUploadAsset(files[0], 'hero-video', (url) =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, videoUrl: url } }))
                      );
                    }
                  }}
                />
                <input
                  type="text"
                  value={draft.hero.videoUrl}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, hero: { ...p.hero, videoUrl: e.target.value } }))
                  }
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Hero Overlay Opacity Slider (0% - 90%) + Live Miniature Preview */}
            {(() => {
              const overlayPreview = computeHeroOverlay(draft.hero.overlayOpacity);
              return (
                <div className="rounded-xl border border-[#D4AF37]/35 bg-white p-3.5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B0D0E]">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#9A7209]" />
                      {t.siteSettings.heroOverlayOpacity}
                    </span>
                    <span
                      data-testid="hero-overlay-value-badge"
                      className="rounded-full bg-[#0B0D0E] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#DFBD69]"
                    >
                      {overlayPreview.pct}%
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                    {t.siteSettings.heroOverlayHint}
                  </p>

                  <div className="mt-2.5 flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={90}
                      step={1}
                      aria-label={t.siteSettings.heroOverlayOpacity}
                      data-testid="hero-overlay-slider"
                      value={overlayPreview.pct}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          hero: {
                            ...p.hero,
                            overlayOpacity: Number(e.target.value),
                          },
                        }))
                      }
                      className="h-2 flex-1 cursor-pointer accent-[#B8860B]"
                    />
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-zinc-500">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, overlayOpacity: 0 } }))
                      }
                      className="hover:text-[#0B0D0E]"
                    >
                      {t.siteSettings.heroOverlayBright}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, overlayOpacity: 35 } }))
                      }
                      className="text-[#9A7209] hover:underline"
                    >
                      {t.siteSettings.heroOverlayRecommended}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, overlayOpacity: 90 } }))
                      }
                      className="hover:text-[#0B0D0E]"
                    >
                      {t.siteSettings.heroOverlayDark}
                    </button>
                  </div>

                  {/* Live Miniature Hero Preview */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      <span>{t.siteSettings.heroOverlayPreviewLabel}</span>
                      <span className="tabular-nums text-[#9A7209]">
                        {overlayPreview.pct}% Left-Dark → Right-Clear
                      </span>
                    </div>
                    <div
                      data-testid="hero-miniature-preview"
                      className="relative h-36 w-full overflow-hidden rounded-lg border border-[#D4AF37]/30 bg-[#0B0D0E]"
                    >
                      <video
                        src={draft.hero.videoUrl || '/media/factory-hero.mp4'}
                        poster={draft.hero.posterUrl || '/media/factory-hero-poster.jpg'}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="absolute inset-0 h-full w-full object-cover opacity-100"
                      />
                      <div
                        aria-hidden="true"
                        style={{ background: overlayPreview.horizontalGradient }}
                        className="absolute inset-0 transition-all duration-150"
                      />
                      <div
                        aria-hidden="true"
                        style={{ background: overlayPreview.bottomGradient }}
                        className="pointer-events-none absolute inset-0"
                      />
                      <div className="relative z-10 flex h-full max-w-[72%] flex-col justify-center p-3">
                        <div className="truncate text-[8px] font-semibold uppercase tracking-widest text-[#DFBD69] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                          {draft.hero.eyebrow}
                        </div>
                        <div className="mt-1 line-clamp-2 font-heading text-xs font-bold leading-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                          {draft.hero.headline}
                        </div>
                        <div className="mt-2 inline-flex w-fit items-center rounded bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-2 py-0.5 text-[8px] font-bold text-[#0B0D0E] shadow">
                          {draft.hero.primaryCtaLabel} →
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#0B0D0E]">
                <span className="inline-flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-[#9A7209]" />
                  {t.siteSettings.heroPosterUrl}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLibraryPickerTarget({ kind: 'image', target: 'hero-poster' })
                  }
                  className="text-[11px] font-semibold text-[#9A7209] hover:underline"
                >
                  {t.products.pickFromLibrary}
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-3">
                <img
                  src={draft.hero.posterUrl || '/media/factory-hero-poster.jpg'}
                  alt="Hero poster preview"
                  className="h-16 w-24 shrink-0 rounded-lg border border-zinc-200 object-cover"
                />
                <div className="flex flex-1 flex-col gap-2">
                  <UniversalDropzone
                    testId="hero-poster-dropzone"
                    inputTestId="hero-poster-input"
                    variant="light"
                    lang={lang}
                    compact
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    maxSizeBytes={8 * 1024 * 1024}
                    maxSizeLabel="8 MB"
                    uploading={uploadingTarget === 'hero-poster'}
                    progress={uploadProgress}
                    activeFileName={uploadingTarget === 'hero-poster' ? uploadFileName : null}
                    activeFileSizeBytes={uploadingTarget === 'hero-poster' ? uploadFileSize : null}
                    title={t.siteSettings.uploadPosterBtn}
                    subtitle="JPG, PNG, WEBP (max 8 MB)"
                    onFilesSelected={(files) => {
                      if (files[0]) {
                        void handleUploadAsset(files[0], 'hero-poster', (url) =>
                          setDraft((p) => ({ ...p, hero: { ...p.hero, posterUrl: url } }))
                        );
                      }
                    }}
                  />
                  <input
                    type="text"
                    value={draft.hero.posterUrl}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, hero: { ...p.hero, posterUrl: e.target.value } }))
                    }
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* English Hero Copy Fields */}
          <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-50/30 p-4 lg:col-span-7">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Globe2 className="h-4 w-4" />
              <span>{t.products.publicPanelTitle}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-semibold text-zinc-700">
                  {t.siteSettings.heroFactoryBadge}
                </span>
                <input
                  type="text"
                  value={draft.hero.factoryBadgeLabel}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, factoryBadgeLabel: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-zinc-700">
                  {t.siteSettings.heroEyebrow}
                </span>
                <input
                  type="text"
                  value={draft.hero.eyebrow}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-semibold text-zinc-700">
                {t.siteSettings.heroHeadline}
              </span>
              <input
                type="text"
                value={draft.hero.headline}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, hero: { ...p.hero, headline: e.target.value } }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-[#0B0D0E]"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-zinc-700">
                {t.siteSettings.heroSubheadline}
              </span>
              <textarea
                rows={3}
                value={draft.hero.subheadline}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, hero: { ...p.hero, subheadline: e.target.value } }))
                }
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs leading-relaxed"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-semibold text-zinc-700">
                  {t.siteSettings.heroPrimaryCta}
                </span>
                <input
                  type="text"
                  value={draft.hero.primaryCtaLabel}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCtaLabel: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-zinc-700">
                  {t.siteSettings.heroSecondaryCta}
                </span>
                <input
                  type="text"
                  value={draft.hero.secondaryCtaLabel}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, secondaryCtaLabel: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: VISUAL FACTORY TOUR GALLERY */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <Factory className="h-4 w-4 text-[#9A7209]" />
            <h3 className="font-heading text-base font-bold text-[#0B0D0E]">
              {t.siteSettings.sectionFactoryTour} ({draft.factoryTour.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={addStation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0D0E] px-3.5 py-2 text-xs font-bold text-[#DFBD69] hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.siteSettings.addStationBtn}</span>
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {draft.factoryTour.map((station, idx) => (
            <div
              key={station.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-[#FAFAFA] p-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#0B0D0E] px-2.5 py-0.5 text-[11px] font-bold text-[#DFBD69]">
                    #{idx + 1} · {station.stationCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeStation(idx)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>{t.siteSettings.deleteStationBtn}</span>
                  </button>
                </div>

                {/* Station Visual Preview */}
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    {station.mediaType === 'video' && station.videoUrl ? (
                      <video
                        src={station.videoUrl}
                        poster={station.imageUrl}
                        muted
                        playsInline
                        controls
                        className="h-28 w-full rounded-xl bg-[#0B0D0E] object-cover"
                      />
                    ) : (
                      <img
                        src={station.imageUrl || '/media/factory-printing.jpg'}
                        alt={station.title}
                        className="h-28 w-full rounded-xl border border-zinc-200 object-cover"
                      />
                    )}
                    <div className="mt-2 space-y-1.5">
                      <UniversalDropzone
                        variant="light"
                        lang={lang}
                        compact
                        showPasteHint={false}
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        maxSizeBytes={8 * 1024 * 1024}
                        maxSizeLabel="8 MB"
                        uploading={uploadingTarget === `st-img-${idx}`}
                        progress={uploadProgress}
                        activeFileName={
                          uploadingTarget === `st-img-${idx}` ? uploadFileName : null
                        }
                        activeFileSizeBytes={
                          uploadingTarget === `st-img-${idx}` ? uploadFileSize : null
                        }
                        title={t.siteSettings.uploadPhotoBtn}
                        subtitle="JPG, PNG, WEBP (8 MB)"
                        onFilesSelected={(files) => {
                          if (files[0]) {
                            void handleUploadAsset(files[0], `st-img-${idx}`, (url) =>
                              updateStation(idx, { imageUrl: url })
                            );
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setLibraryPickerTarget({ kind: 'image', target: `station-image-${idx}` })
                        }
                        className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:border-[#D4AF37]"
                      >
                        {t.products.pickFromLibrary}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 sm:col-span-7">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[10px] font-semibold text-zinc-600">
                          {t.siteSettings.stationMediaType}
                        </span>
                        <select
                          value={station.mediaType}
                          onChange={(e) =>
                            updateStation(idx, {
                              mediaType: e.target.value === 'video' ? 'video' : 'image',
                            })
                          }
                          className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="image">{t.siteSettings.mediaModeImage}</option>
                          <option value="video">{t.siteSettings.mediaModeVideo}</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[10px] font-semibold text-zinc-600">
                          {t.siteSettings.stationLayoutSpan}
                        </span>
                        <select
                          value={station.gridSpanClass}
                          onChange={(e) =>
                            updateStation(idx, { gridSpanClass: e.target.value })
                          }
                          className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs"
                        >
                          {SPAN_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-[10px] font-semibold text-zinc-600">
                        {t.siteSettings.stationImageLabel}
                      </span>
                      <input
                        type="text"
                        value={station.imageUrl}
                        onChange={(e) => updateStation(idx, { imageUrl: e.target.value })}
                        className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs"
                      />
                    </label>

                    {station.mediaType === 'video' && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-semibold text-zinc-600">
                            {t.siteSettings.stationVideoLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setLibraryPickerTarget({
                                kind: 'video',
                                target: `station-video-${idx}`,
                              })
                            }
                            className="text-[10px] font-semibold text-[#9A7209] hover:underline"
                          >
                            {t.products.pickFromLibrary}
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          <UniversalDropzone
                            variant="light"
                            lang={lang}
                            compact
                            showPasteHint={false}
                            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                            maxSizeBytes={100 * 1024 * 1024}
                            maxSizeLabel="100 MB"
                            uploading={uploadingTarget === `st-vid-${idx}`}
                            progress={uploadProgress}
                            activeFileName={
                              uploadingTarget === `st-vid-${idx}` ? uploadFileName : null
                            }
                            activeFileSizeBytes={
                              uploadingTarget === `st-vid-${idx}` ? uploadFileSize : null
                            }
                            title={t.siteSettings.uploadVideoBtn}
                            subtitle="MP4, WebM, MOV (max 100 MB)"
                            onFilesSelected={(files) => {
                              if (files[0]) {
                                void handleUploadAsset(files[0], `st-vid-${idx}`, (url) =>
                                  updateStation(idx, { videoUrl: url })
                                );
                              }
                            }}
                          />
                          <input
                            type="text"
                            value={station.videoUrl || ''}
                            onChange={(e) => updateStation(idx, { videoUrl: e.target.value })}
                            className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-[10px] font-semibold text-zinc-600">
                      {t.siteSettings.stationCodeLabel}
                    </span>
                    <input
                      type="text"
                      value={station.stationCode}
                      onChange={(e) => updateStation(idx, { stationCode: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-semibold text-zinc-600">
                      {t.siteSettings.stationSubtitleLabel}
                    </span>
                    <input
                      type="text"
                      value={station.subtitle}
                      onChange={(e) => updateStation(idx, { subtitle: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-[10px] font-semibold text-zinc-600">
                    {t.siteSettings.stationTitleLabel}
                  </span>
                  <input
                    type="text"
                    value={station.title}
                    onChange={(e) => updateStation(idx, { title: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                </label>

                <label className="block">
                  <span className="text-[10px] font-semibold text-zinc-600">
                    {t.siteSettings.stationCaptionLabel}
                  </span>
                  <textarea
                    rows={2}
                    value={station.caption}
                    onChange={(e) => updateStation(idx, { caption: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-[10px] font-semibold text-zinc-600">
                      {t.siteSettings.stationMetricLabel}
                    </span>
                    <input
                      type="text"
                      value={station.metricLabel}
                      onChange={(e) => updateStation(idx, { metricLabel: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-semibold text-zinc-600">
                      {t.siteSettings.stationMetricValue}
                    </span>
                    <input
                      type="text"
                      value={station.metricValue}
                      onChange={(e) => updateStation(idx, { metricValue: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#9A7209]"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-[10px] font-semibold text-zinc-600">
                    {t.siteSettings.stationSpecsLabel}
                  </span>
                  <textarea
                    rows={2}
                    value={station.specs.join('\n')}
                    onChange={(e) =>
                      updateStation(idx, {
                        specs: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: GLOBAL CONTACT, DEFAULTS & FAQS */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 border-b border-zinc-100 pb-3">
          <HelpCircle className="h-4 w-4 text-[#9A7209]" />
          <h3 className="font-heading text-base font-bold text-[#0B0D0E]">
            {t.siteSettings.sectionContactFaq}
          </h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="text-[11px] font-semibold text-zinc-700">
              {t.siteSettings.companyNameLabel}
            </span>
            <input
              type="text"
              value={draft.contact.companyName}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  contact: { ...p.contact, companyName: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs font-semibold"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-zinc-700">
              {t.siteSettings.emailLabel}
            </span>
            <input
              type="email"
              value={draft.contact.email}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  contact: { ...p.contact, email: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-zinc-700">
              {t.siteSettings.whatsappLabel}
            </span>
            <input
              type="text"
              value={draft.contact.whatsappNumber}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  contact: { ...p.contact, whatsappNumber: e.target.value.replace(/[^\d+]/g, '') },
                }))
              }
              className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-zinc-700">
              {t.siteSettings.defaultMoqLabel}
            </span>
            <input
              type="text"
              value={draft.contact.defaultMoq}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  contact: { ...p.contact, defaultMoq: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-zinc-700">
              {t.siteSettings.defaultLeadTimeLabel}
            </span>
            <input
              type="text"
              value={draft.contact.defaultLeadTimeDays}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  contact: { ...p.contact, defaultLeadTimeDays: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold text-zinc-700">
              {t.siteSettings.factoryLocationLabel}
            </span>
            <input
              type="text"
              value={draft.contact.factoryLocation}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  contact: { ...p.contact, factoryLocation: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
            />
          </label>
        </div>

        {/* FAQ CRUD List */}
        <div className="mt-6 border-t border-zinc-200 pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B0D0E]">
              {t.siteSettings.faqTitle} ({draft.faqs.length})
            </h4>
            <button
              type="button"
              onClick={addFaq}
              className="inline-flex items-center gap-1 rounded-xl border border-[#0B0D0E] bg-[#0B0D0E] px-3 py-1.5 text-xs font-bold text-[#DFBD69]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.siteSettings.addFaqBtn}</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.faqs.map((faq, idx) => (
              <div
                key={faq.id}
                className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0B0D0E] px-2 py-0.5 text-[10px] font-bold text-[#DFBD69]">
                      FAQ #{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={faq.tag}
                      onChange={(e) => updateFaq(idx, { tag: e.target.value })}
                      placeholder={t.siteSettings.faqTagLabel}
                      className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-bold uppercase"
                    />
                    <PublishStatusSwitch
                      status={faq.status === 'draft' ? 'draft' : 'published'}
                      testId={`faq-status-switch-${faq.id}`}
                      publishedLabel={t.publishControl.publishedBadge}
                      draftLabel={t.publishControl.draftBadge}
                      onChange={(next: PublishStatus) => updateFaq(idx, { status: next })}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('/?preview=draft#geo-faq')}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#0B0D0E] hover:border-[#D4AF37]"
                    >
                      <Eye className="h-3 w-3 text-[#9A7209]" />
                      <span>{t.publishControl.previewDraftBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFaq(idx)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{t.siteSettings.deleteFaqBtn}</span>
                    </button>
                  </div>
                </div>

                <label className="mt-2 block">
                  <span className="text-[10px] font-semibold text-zinc-600">
                    {t.siteSettings.faqQuestionLabel}
                  </span>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => updateFaq(idx, { question: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0B0D0E]"
                  />
                </label>

                <label className="mt-2 block">
                  <span className="text-[10px] font-semibold text-zinc-600">
                    {t.siteSettings.faqAnswerLabel}
                  </span>
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => updateFaq(idx, { answer: e.target.value })}
                    className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs leading-relaxed"
                  />
                </label>
              </div>
            ))}
          </div>
        </div>
      </section>
    </form>
  );
};
