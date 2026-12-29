import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Edit3,
  Eye,
  Film,
  Globe2,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { UniversalDropzone } from '../UniversalDropzone';
import { DEFAULT_CAD_TEMPLATES } from '../../data/siteSettingsDefaults';
import { StructureSpec } from '../../data/structures';
import { deleteAdminProduct, saveAdminProduct, uploadAdminMedia } from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import { containsChinese } from '../../locales/packagingGlossary';
import { CadDielineTemplate, MediaAsset, PublishStatus } from '../../types/cms';
import { navigateTo } from '../../utils/router';
import { PublishStatusSwitch } from './PublishStatusSwitch';

interface AdminProductsTabProps {
  products: StructureSpec[];
  mediaAssets: MediaAsset[];
  cadTemplates?: CadDielineTemplate[];
  onRefresh: () => Promise<void>;
}

const EMPTY_PRODUCT: Partial<StructureSpec> = {
  category: 'retail-rigid',
  cadTemplate: 'folding-carton',
  sku: '',
  internalNameZh: '',
  internalNotesZh: '',
  name: '',
  shortName: '',
  mechanismTag: 'Spot UV · Hot Foil · Reverse Tuck',
  astmClass: 'ECMA A2020 Standard',
  cfrStandard: 'FDA 21 CFR 176.170',
  isoStandard: 'FSC Mix / EU PPWR A+',
  idealFor: 'Pre-rolls, 510 carts, flower & gummies',
  summary: '',
  boardSpec: '400 GSM FSC Unbleached Hemp-Kraft or SBS Board',
  barrierSpec: 'Soft-Touch Matte + Hot Foil + Raised Spot UV',
  otrValue: 'Secondary Outer Shell',
  wvtrValue: 'Aqueous Varnish Option',
  tolerance: '±0.12 mm',
  unitWeightGrams: 18,
  unitsPerPallet: 48000,
  flatShipped: true,
  moq: 1000,
  leadTimeDays: '10–14 business days',
  priceRangeUsd: [0.18, 0.45],
  imageUrl: '/media/product-folding-carton.jpg',
  demoVideoUrl: '/media/demo-folding-carton.mp4',
  demoDurationLabel: '10s Craft Demo',
  cardHighlights: ['Spot UV & Foil', 'Flat-Shipped', '1,000 MOQ'],
  defaultDims: { widthOrDia: 50, depth: 26, height: 110 },
  isActive: false,
  status: 'draft',
};

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({
  products,
  mediaAssets,
  cadTemplates,
  onRefresh,
}) => {
  const { lang, t } = useAdminI18n();
  const availableCadTemplates =
    cadTemplates && cadTemplates.length > 0 ? cadTemplates : DEFAULT_CAD_TEMPLATES;
  const [editing, setEditing] = useState<Partial<StructureSpec> | null>(null);
  const [highlightsInput, setHighlightsInput] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingField, setUploadingField] = useState<'image' | 'video' | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadFileName, setUploadFileName] = useState<string | null>(null);
  const [uploadFileSize, setUploadFileSize] = useState<number | null>(null);
  const [libraryPickerFor, setLibraryPickerFor] = useState<'image' | 'video' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const publicChineseFields = useMemo(() => {
    if (!editing) return [];
    const checks: [string, string | undefined][] = [
      [t.products.productNameEn, editing.name],
      [t.products.shortNameEn, editing.shortName],
      [t.products.mechanismTagEn, editing.mechanismTag],
      [t.products.idealForEn, editing.idealFor],
      [t.products.summaryEn, editing.summary],
      [t.products.boardSpecEn, editing.boardSpec],
      [t.products.barrierSpecEn, editing.barrierSpec],
      [t.products.highlightsEn, highlightsInput],
    ];
    return checks.filter(([, val]) => containsChinese(val)).map(([label]) => label);
  }, [editing, highlightsInput, t.products]);

  const openEditor = (prod?: StructureSpec) => {
    setErrorMsg(null);
    setLibraryPickerFor(null);
    if (prod) {
      setEditing({ ...prod });
      setHighlightsInput((prod.cardHighlights || []).join(', '));
    } else {
      setEditing({ ...EMPTY_PRODUCT });
      setHighlightsInput((EMPTY_PRODUCT.cardHighlights || []).join(', '));
    }
  };

  const handleUploadAsset = async (field: 'image' | 'video', file: File | undefined) => {
    if (!file || !editing) return;
    setErrorMsg(null);
    setUploadingField(field);
    setUploadProgress(0);
    setUploadFileName(file.name);
    setUploadFileSize(file.size);
    try {
      const asset = await uploadAdminMedia(file, (pct) => setUploadProgress(pct));
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              ...(field === 'image' ? { imageUrl: asset.url } : { demoVideoUrl: asset.url }),
            }
          : prev
      );
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingField(null);
      setUploadProgress(0);
      setUploadFileName(null);
      setUploadFileSize(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (publicChineseFields.length > 0) {
      setErrorMsg(`${t.products.publicGuardrailWarningTitle} (${publicChineseFields.join('、')})`);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const highlights = highlightsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const nextStatus: PublishStatus =
        editing.status === 'draft' || editing.isActive === false ? 'draft' : 'published';
      await saveAdminProduct({
        ...editing,
        status: nextStatus,
        isActive: nextStatus === 'published',
        cardHighlights: highlights.length ? highlights : ['Custom CAD', 'FSC Board'],
      });
      await onRefresh();
      setEditing(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (prod: StructureSpec, next: PublishStatus) => {
    setTogglingId(prod.id);
    setErrorMsg(null);
    try {
      await saveAdminProduct({
        ...prod,
        status: next,
        isActive: next === 'published',
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update product status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`${t.products.deleteConfirmPrefix} "${name}"?`)) return;
    await deleteAdminProduct(id);
    await onRefresh();
  };

  const imageAssets = mediaAssets.filter((a) => a.kind === 'image');
  const videoAssets = mediaAssets.filter((a) => a.kind === 'video');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-[-0.02em] text-[#0B0D0E]">
            {t.products.heading} ({products.length})
          </h2>
          <p className="text-xs text-zinc-600">{t.products.subheading}</p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105"
        >
          <Plus className="h-4 w-4" /> {t.products.addProductBtn}
        </button>
      </div>

      {/* Product Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {products.map((prod) => {
          const prodStatus: PublishStatus =
            prod.status === 'draft' || prod.isActive === false ? 'draft' : 'published';
          return (
            <div
              key={prod.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/10] bg-[#0B0D0E]">
                <img src={prod.imageUrl} alt={prod.name} className="h-full w-full object-cover" />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/30 bg-[#0B0D0E]/90 px-2.5 py-1 text-[10.5px] font-bold tabular-nums text-[#DFBD69]">
                  {prod.category === 'cr' ? (
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Layers className="h-3 w-3 text-[#DFBD69]" />
                  )}
                  {prod.sku}
                </span>
                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    prodStatus === 'published'
                      ? 'bg-emerald-500 text-[#0B0D0E]'
                      : 'bg-amber-400 text-[#0B0D0E]'
                  }`}
                >
                  {prodStatus === 'published'
                    ? t.publishControl.publishedBadge
                    : t.publishControl.draftBadge}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tabular-nums text-zinc-500">
                    {prod.categoryLabel} · {t.products.moqPrefix} {prod.moq.toLocaleString()}
                  </div>
                  {lang === 'zh' && prod.internalNameZh ? (
                    <>
                      <h3 className="mt-1 font-heading text-base font-bold tracking-[-0.02em] text-[#0B0D0E]">
                        {prod.internalNameZh}
                      </h3>
                      <div className="mt-0.5 text-xs font-medium text-[#9A7209]">
                        {t.products.storefrontTitlePrefix} {prod.name}
                      </div>
                    </>
                  ) : (
                    <>
                      <h3 className="mt-1 font-heading text-base font-bold tracking-[-0.02em] text-[#0B0D0E]">
                        {prod.name}
                      </h3>
                      {prod.internalNameZh && (
                        <div className="mt-0.5 text-xs text-zinc-500">
                          {t.products.internalNamePrefix} {prod.internalNameZh}
                        </div>
                      )}
                    </>
                  )}
                  <p className="mt-1.5 line-clamp-2 text-xs text-zinc-600">{prod.boardSpec}</p>
                  <div className="mt-2 text-xs font-semibold tabular-nums text-emerald-700">
                    ${prod.priceRangeUsd[0].toFixed(2)} – ${prod.priceRangeUsd[1].toFixed(2)}{' '}
                    {t.products.unitSuffix} · {prod.unitsPerPallet.toLocaleString()}
                    {t.products.palletSuffix}
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-zinc-200 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <PublishStatusSwitch
                      status={prodStatus}
                      busy={togglingId === prod.id}
                      testId={`product-status-switch-${prod.id}`}
                      publishedLabel={t.publishControl.publishedBadge}
                      draftLabel={t.publishControl.draftBadge}
                      onChange={(next) => void handleToggleStatus(prod, next)}
                    />
                    <button
                      type="button"
                      data-testid={`product-preview-btn-${prod.id}`}
                      onClick={() =>
                        navigateTo(
                          `/?preview=draft&inspectProduct=${encodeURIComponent(prod.id)}#products`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-semibold text-[#0B0D0E] hover:border-[#D4AF37]"
                    >
                      <Eye className="h-3 w-3 text-[#9A7209]" />
                      <span>
                        {prodStatus === 'draft'
                          ? t.publishControl.previewDraftBtn
                          : t.publishControl.viewLiveBtn}
                      </span>
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEditor(prod)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0B0D0E] bg-[#FAFAFA] px-3 py-2 text-xs font-bold text-[#0B0D0E] transition hover:bg-[#0B0D0E] hover:text-[#DFBD69]"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> {t.products.editBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(prod.id, prod.internalNameZh || prod.name)}
                      aria-label={`Delete ${prod.name}`}
                      className="rounded-xl border border-rose-200 px-3 py-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Visual Foolproof Product Editor Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#FAFAFA] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 bg-[#0B0D0E] px-6 py-4 text-white">
              <div>
                <div className="text-[11px] font-semibold text-[#DFBD69]">
                  {t.products.modalEyebrow}
                </div>
                <h3 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
                  {editing.id
                    ? `${t.products.modalEditPrefix}: ${editing.sku || editing.name}`
                    : t.products.modalCreateTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-white/20 p-2 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 space-y-5 overflow-y-auto p-6">
              {errorMsg && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-semibold text-rose-800">
                  {errorMsg}
                </div>
              )}

              {/* Visual Image & Demo Video Uploaders */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B0D0E]">
                      <ImageIcon className="h-3.5 w-3.5 text-[#9A7209]" />{' '}
                      {t.products.imageUploaderTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLibraryPickerFor((curr) => (curr === 'image' ? null : 'image'))
                      }
                      className="text-xs font-semibold text-[#9A7209] hover:underline"
                    >
                      {t.products.pickFromLibrary}
                    </button>
                  </div>
                  <div className="mt-2.5 aspect-[16/10] overflow-hidden rounded-lg border border-zinc-200 bg-[#0B0D0E]">
                    <img
                      src={editing.imageUrl || '/media/product-folding-carton.jpg'}
                      alt="Product preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-3 space-y-2">
                    <UniversalDropzone
                      testId="product-image-dropzone"
                      inputTestId="product-image-input"
                      variant="light"
                      lang={lang}
                      compact
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      maxSizeBytes={8 * 1024 * 1024}
                      maxSizeLabel="8 MB"
                      uploading={uploadingField === 'image'}
                      progress={uploadProgress}
                      activeFileName={uploadingField === 'image' ? uploadFileName : null}
                      activeFileSizeBytes={uploadingField === 'image' ? uploadFileSize : null}
                      title={t.products.uploadPhoto}
                      subtitle={t.products.imageLimitHint}
                      onFilesSelected={(files) => {
                        if (files[0]) void handleUploadAsset('image', files[0]);
                      }}
                    />
                    <input
                      type="text"
                      value={editing.imageUrl || ''}
                      onChange={(e) =>
                        setEditing((prev) => (prev ? { ...prev, imageUrl: e.target.value } : prev))
                      }
                      placeholder="/media/product-..."
                      className="w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B0D0E]">
                      <Film className="h-3.5 w-3.5 text-[#9A7209]" />{' '}
                      {t.products.videoUploaderTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLibraryPickerFor((curr) => (curr === 'video' ? null : 'video'))
                      }
                      className="text-xs font-semibold text-[#9A7209] hover:underline"
                    >
                      {t.products.pickFromLibrary}
                    </button>
                  </div>
                  <div className="mt-2.5 aspect-[16/10] overflow-hidden rounded-lg border border-zinc-200 bg-[#0B0D0E]">
                    <video
                      src={editing.demoVideoUrl || '/media/demo-folding-carton.mp4'}
                      controls
                      muted
                      loop
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-3 space-y-2">
                    <UniversalDropzone
                      testId="product-video-dropzone"
                      inputTestId="product-video-input"
                      variant="light"
                      lang={lang}
                      compact
                      accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                      maxSizeBytes={100 * 1024 * 1024}
                      maxSizeLabel="100 MB"
                      uploading={uploadingField === 'video'}
                      progress={uploadProgress}
                      activeFileName={uploadingField === 'video' ? uploadFileName : null}
                      activeFileSizeBytes={uploadingField === 'video' ? uploadFileSize : null}
                      title={t.products.uploadVideo}
                      subtitle={t.products.videoLimitHint}
                      onFilesSelected={(files) => {
                        if (files[0]) void handleUploadAsset('video', files[0]);
                      }}
                    />
                    <input
                      type="text"
                      value={editing.demoVideoUrl || ''}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, demoVideoUrl: e.target.value } : prev
                        )
                      }
                      placeholder="/media/demo-..."
                      className="w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Inline Library Picker */}
              {libraryPickerFor && (
                <div className="rounded-xl border border-[#D4AF37]/40 bg-white p-3">
                  <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#0B0D0E]">
                    <span>
                      {libraryPickerFor === 'image'
                        ? t.products.librarySelectImage
                        : t.products.librarySelectVideo}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLibraryPickerFor(null)}
                      className="text-zinc-500 hover:text-[#0B0D0E]"
                    >
                      {t.products.close}
                    </button>
                  </div>
                  <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-6">
                    {(libraryPickerFor === 'image' ? imageAssets : videoAssets).map((a) => (
                      <button
                        key={a.url}
                        type="button"
                        onClick={() => {
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  ...(libraryPickerFor === 'image'
                                    ? { imageUrl: a.url }
                                    : { demoVideoUrl: a.url }),
                                }
                              : prev
                          );
                          setLibraryPickerFor(null);
                        }}
                        className="overflow-hidden rounded-lg border border-zinc-200 p-1.5 text-left hover:border-[#D4AF37]"
                      >
                        <div className="truncate text-[10px] font-bold text-[#0B0D0E]">{a.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Identity & Classification */}
              <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-3">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.trackCategory}
                  </span>
                  <select
                    value={editing.category || 'retail-rigid'}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              category: e.target.value as 'retail-rigid' | 'cr',
                              categoryLabel:
                                e.target.value === 'cr'
                                  ? 'Certified CR Packaging'
                                  : 'Retail & Rigid Boxes',
                            }
                          : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                  >
                    <option value="retail-rigid">{t.products.categoryRetailRigid}</option>
                    <option value="cr">{t.products.categoryCr}</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.cadTemplate}
                  </span>
                  <select
                    value={editing.cadTemplate || availableCadTemplates[0]?.id || 'folding-carton'}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, cadTemplate: e.target.value } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                  >
                    {availableCadTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.code ? `[${tpl.code}] ` : ''}
                        {lang === 'zh' && tpl.internalNameZh
                          ? `${tpl.internalNameZh} — ${tpl.nameEn}`
                          : tpl.nameEn}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.skuCode}
                  </span>
                  <input
                    type="text"
                    required
                    value={editing.sku || ''}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, sku: e.target.value } : prev))
                    }
                    placeholder="MPM-RT-M04"
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs font-semibold tabular-nums"
                  />
                </label>
              </div>

              {/* FOOLPROOF BILINGUAL COMPARISON SECTION */}
              <div className="space-y-3 rounded-2xl border border-zinc-300 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#0B0D0E]">
                    {t.products.bilingualSectionTitle}
                  </span>
                </div>

                {publicChineseFields.length > 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border-2 border-amber-500 bg-amber-50 p-3.5 text-xs text-amber-950"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <div className="font-bold">{t.products.publicGuardrailWarningTitle}</div>
                      <p className="mt-0.5">{t.products.publicGuardrailWarningBody}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {publicChineseFields.map((field) => (
                          <span
                            key={field}
                            className="rounded bg-amber-200/80 px-2 py-0.5 font-bold text-amber-950"
                          >
                            {field}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid gap-4 lg:grid-cols-12">
                  {/* Left: Internal Chinese Management Only */}
                  <div className="space-y-3 rounded-xl border border-zinc-200 bg-[#FAFAFA] p-4 lg:col-span-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B0D0E]">
                        <Building2 className="h-3.5 w-3.5 text-zinc-600" />
                        {t.products.internalPanelTitle}
                      </span>
                      <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-700">
                        {t.products.internalPanelBadge}
                      </span>
                    </div>

                    <label className="block">
                      <span className="text-[11px] font-semibold text-zinc-700">
                        {t.products.internalNameLabel}
                      </span>
                      <input
                        type="text"
                        value={editing.internalNameZh || ''}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev ? { ...prev, internalNameZh: e.target.value } : prev
                          )
                        }
                        placeholder={t.products.internalNamePlaceholder}
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-[11px] font-semibold text-zinc-700">
                        {t.products.internalNotesLabel}
                      </span>
                      <textarea
                        rows={5}
                        value={editing.internalNotesZh || ''}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev ? { ...prev, internalNotesZh: e.target.value } : prev
                          )
                        }
                        placeholder={t.products.internalNotesPlaceholder}
                        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs leading-relaxed text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </label>
                  </div>

                  {/* Right: Public English Storefront Display */}
                  <div className="space-y-3 rounded-xl border border-[#D4AF37]/40 bg-white p-4 lg:col-span-7">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B0D0E]">
                        <Globe2 className="h-3.5 w-3.5 text-[#9A7209]" />
                        {t.products.publicPanelTitle}
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {t.products.publicPanelBadge}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-[11px] font-semibold text-zinc-700">
                          {t.products.productNameEn}
                        </span>
                        <input
                          type="text"
                          required
                          value={editing.name || ''}
                          onChange={(e) =>
                            setEditing((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                          }
                          placeholder={t.products.productNameEnPlaceholder}
                          className={`mt-1 w-full rounded-lg border px-3 py-2 text-xs ${
                            containsChinese(editing.name)
                              ? 'border-amber-500 bg-amber-50'
                              : 'border-zinc-200 bg-[#FAFAFA]'
                          }`}
                        />
                      </label>

                      <label className="block">
                        <span className="text-[11px] font-semibold text-zinc-700">
                          {t.products.shortNameEn}
                        </span>
                        <input
                          type="text"
                          required
                          value={editing.shortName || ''}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev ? { ...prev, shortName: e.target.value } : prev
                            )
                          }
                          placeholder={t.products.shortNameEnPlaceholder}
                          className={`mt-1 w-full rounded-lg border px-3 py-2 text-xs ${
                            containsChinese(editing.shortName)
                              ? 'border-amber-500 bg-amber-50'
                              : 'border-zinc-200 bg-[#FAFAFA]'
                          }`}
                        />
                      </label>

                      <label className="block">
                        <span className="text-[11px] font-semibold text-zinc-700">
                          {t.products.mechanismTagEn}
                        </span>
                        <input
                          type="text"
                          value={editing.mechanismTag || ''}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev ? { ...prev, mechanismTag: e.target.value } : prev
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                        />
                      </label>

                      <label className="block">
                        <span className="text-[11px] font-semibold text-zinc-700">
                          {t.products.idealForEn}
                        </span>
                        <input
                          type="text"
                          value={editing.idealFor || ''}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev ? { ...prev, idealFor: e.target.value } : prev
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="text-[11px] font-semibold text-zinc-700">
                        {t.products.summaryEn}
                      </span>
                      <textarea
                        rows={2}
                        value={editing.summary || ''}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev ? { ...prev, summary: e.target.value } : prev
                          )
                        }
                        className={`mt-1 w-full rounded-lg border px-3 py-2 text-xs ${
                          containsChinese(editing.summary)
                            ? 'border-amber-500 bg-amber-50'
                            : 'border-zinc-200 bg-[#FAFAFA]'
                        }`}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Technical Specs & Commercial Numbers */}
              <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-3">
                <label className="block sm:col-span-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.boardSpecEn}
                  </span>
                  <input
                    type="text"
                    value={editing.boardSpec || ''}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, boardSpec: e.target.value } : prev))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="block sm:col-span-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.barrierSpecEn}
                  </span>
                  <input
                    type="text"
                    value={editing.barrierSpec || ''}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, barrierSpec: e.target.value } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.moqUnits}
                  </span>
                  <input
                    type="number"
                    value={editing.moq ?? 1000}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, moq: Number(e.target.value) } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.unitsPerPallet}
                  </span>
                  <input
                    type="number"
                    value={editing.unitsPerPallet ?? 24000}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, unitsPerPallet: Number(e.target.value) } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.unitWeightGrams}
                  </span>
                  <input
                    type="number"
                    value={editing.unitWeightGrams ?? 24}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, unitWeightGrams: Number(e.target.value) } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.priceLowUsd}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={editing.priceRangeUsd?.[0] ?? 0.25}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              priceRangeUsd: [
                                Number(e.target.value),
                                prev.priceRangeUsd?.[1] ?? 0.75,
                              ],
                            }
                          : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.priceHighUsd}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={editing.priceRangeUsd?.[1] ?? 0.75}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              priceRangeUsd: [
                                prev.priceRangeUsd?.[0] ?? 0.25,
                                Number(e.target.value),
                              ],
                            }
                          : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.leadTimeEn}
                  </span>
                  <input
                    type="text"
                    value={editing.leadTimeDays || ''}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, leadTimeDays: e.target.value } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.products.highlightsEn}
                  </span>
                  <input
                    type="text"
                    value={highlightsInput}
                    onChange={(e) => setHighlightsInput(e.target.value)}
                    placeholder="Spot UV & Foil, 64,000 / Pallet, 1,000 MOQ"
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 sm:col-span-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold text-[#0B0D0E]">
                      {t.publishControl.statusLabel}:
                    </span>
                    <PublishStatusSwitch
                      size="md"
                      testId="product-modal-status-switch"
                      status={
                        editing.status === 'draft' || editing.isActive === false
                          ? 'draft'
                          : 'published'
                      }
                      publishedLabel={t.publishControl.publishedBadge}
                      draftLabel={t.publishControl.draftBadge}
                      onChange={(next) =>
                        setEditing((prev) =>
                          prev ? { ...prev, status: next, isActive: next === 'published' } : prev
                        )
                      }
                    />
                    {!editing.id && (
                      <span className="text-[11px] text-zinc-500">
                        {t.publishControl.draftDefaultHint}
                      </span>
                    )}
                  </div>

                  {editing.id && (
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo(
                          `/?preview=draft&inspectProduct=${encodeURIComponent(editing.id!)}#products`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0D0E] hover:border-[#D4AF37]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#9A7209]" />
                      <span>{t.publishControl.previewDraftBtn}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-[#0B0D0E]"
                >
                  {t.products.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving || publicChineseFields.length > 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{t.products.saveAndSync}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
