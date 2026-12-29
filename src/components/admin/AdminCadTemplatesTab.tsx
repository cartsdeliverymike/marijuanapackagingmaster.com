import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  Globe2,
  Image as ImageIcon,
  Loader2,
  Plus,
  Ruler,
  Trash2,
  X,
} from 'lucide-react';
import { UniversalDropzone } from '../UniversalDropzone';
import {
  deleteAdminCadTemplate,
  generateCadSvgFromFile,
  saveAdminCadTemplate,
  uploadAdminMedia,
} from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import { containsChinese } from '../../locales/packagingGlossary';
import {
  CadDielineTemplate,
  CadDimensionSpec,
  CadSvgRendererKey,
  MediaAsset,
  ParametricAlgorithmKey,
  PublishStatus,
} from '../../types/cms';
import {
  SAMPLE_CUSTOM_SVG_TEMPLATE,
  generateParametricDieline,
  getAlgorithmDefaultDimensions,
  resolveTemplateDimensions,
} from '../../utils/parametricDieline';
import { navigateTo } from '../../utils/router';
import { PublishStatusSwitch } from './PublishStatusSwitch';

interface AdminCadTemplatesTabProps {
  templates: CadDielineTemplate[];
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
}

const EMPTY_CAD_TEMPLATE: Partial<CadDielineTemplate> = {
  code: '',
  internalNameZh: '',
  nameEn: '',
  categoryLabel: 'Standard Retail & Rigid Track',
  stepsSummaryEn: '',
  svgRendererKey: 'folding-carton',
  algorithmKey: 'folding_tuck_end',
  dimensions: getAlgorithmDefaultDimensions('folding_tuck_end'),
  customSvgTemplate: '',
  previewImageUrl: '/media/product-folding-carton.jpg',
  dielineFileUrl: '',
  dielineFileName: '',
  isActive: false,
  status: 'draft',
  sortOrder: 50,
};

function algorithmToLegacyKey(alg: ParametricAlgorithmKey): CadSvgRendererKey {
  if (alg === 'rigid_lid_base') return 'rigid-gift-box';
  if (alg === 'drawer_slide') return 'slide-box';
  if (alg === 'paper_tube') return 'tube';
  return 'folding-carton';
}

export const AdminCadTemplatesTab: React.FC<AdminCadTemplatesTabProps> = ({
  templates,
  mediaAssets,
  onRefresh,
}) => {
  const { lang, t } = useAdminI18n();
  const [editing, setEditing] = useState<Partial<CadDielineTemplate> | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingField, setUploadingField] = useState<'preview' | 'cadfile' | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadFileName, setUploadFileName] = useState<string | null>(null);
  const [uploadFileSize, setUploadFileSize] = useState<number | null>(null);
  const [showImagePicker, setShowImagePicker] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatingSvg, setGeneratingSvg] = useState<boolean>(false);
  const [svgGenFileName, setSvgGenFileName] = useState<string | null>(null);
  const [svgGenFileSize, setSvgGenFileSize] = useState<number | null>(null);
  const [svgGenNotice, setSvgGenNotice] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const imageAssets = useMemo(
    () => mediaAssets.filter((a) => a.kind === 'image'),
    [mediaAssets]
  );

  const publicChineseFields = useMemo(() => {
    if (!editing) return [];
    const checks: [string, string | undefined][] = [
      [t.cadTemplates.codeLabel, editing.code],
      [t.cadTemplates.nameEnLabel, editing.nameEn],
      [t.cadTemplates.categoryLabel, editing.categoryLabel],
      [t.cadTemplates.stepsSummaryLabel, editing.stepsSummaryEn],
    ];
    return checks.filter(([, val]) => containsChinese(val)).map(([label]) => label);
  }, [editing, t.cadTemplates]);

  const openEditor = (tpl?: CadDielineTemplate) => {
    setErrorMsg(null);
    setSvgGenNotice(null);
    setSvgGenFileName(null);
    setSvgGenFileSize(null);
    setShowImagePicker(false);
    if (tpl) {
      setEditing({
        ...tpl,
        dimensions: resolveTemplateDimensions(tpl),
      });
    } else {
      setEditing({
        ...EMPTY_CAD_TEMPLATE,
        dimensions: getAlgorithmDefaultDimensions('folding_tuck_end'),
      });
    }
  };

  const updateDimensionField = (
    axis: keyof CadDimensionSpec,
    field: 'default' | 'min' | 'max',
    rawVal: string
  ) => {
    setEditing((prev) => {
      if (!prev) return prev;
      const curDims = prev.dimensions || resolveTemplateDimensions(prev);
      const parsed = rawVal === '' ? 0 : Number(rawVal);
      return {
        ...prev,
        dimensions: {
          ...curDims,
          [axis]: {
            ...curDims[axis],
            [field]: Number.isFinite(parsed) ? parsed : curDims[axis][field],
          },
        },
      };
    });
  };

  const livePreview = useMemo(() => {
    if (!editing) return null;
    const dims = resolveTemplateDimensions(editing);
    return generateParametricDieline({
      template: editing,
      length: dims.length.default,
      width: dims.width.default,
      height: dims.height.default,
    });
  }, [editing]);

  const handleUploadPreview = async (file: File) => {
    setErrorMsg(null);
    setUploadingField('preview');
    setUploadProgress(0);
    setUploadFileName(file.name);
    setUploadFileSize(file.size);
    try {
      const asset = await uploadAdminMedia(file, (pct) => setUploadProgress(pct));
      setEditing((prev) => (prev ? { ...prev, previewImageUrl: asset.url } : prev));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingField(null);
      setUploadProgress(0);
      setUploadFileName(null);
      setUploadFileSize(null);
    }
  };

  const handleUploadCadFile = async (file: File) => {
    setErrorMsg(null);
    setUploadingField('cadfile');
    setUploadProgress(0);
    setUploadFileName(file.name);
    setUploadFileSize(file.size);
    try {
      const asset = await uploadAdminMedia(file, (pct) => setUploadProgress(pct));
      setEditing((prev) =>
        prev
          ? {
              ...prev,
              dielineFileUrl: asset.url,
              dielineFileName: file.name,
            }
          : prev
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingField(null);
      setUploadProgress(0);
      setUploadFileName(null);
      setUploadFileSize(null);
    }
  };

  const handleGenerateSvgFromFile = async (file: File) => {
    if (!editing) return;
    setErrorMsg(null);
    setSvgGenNotice(null);
    setGeneratingSvg(true);
    setSvgGenFileName(file.name);
    setSvgGenFileSize(file.size);
    try {
      const dims = editing.dimensions || resolveTemplateDimensions(editing);
      const res = await generateCadSvgFromFile(file, {
        templateName: editing.nameEn || editing.code || file.name.replace(/\.[^.]+$/, ''),
        length: dims.length.default,
        width: dims.width.default,
        height: dims.height.default,
      });
      setEditing((prev) => (prev ? { ...prev, customSvgTemplate: res.svg } : prev));
      const engineLabel =
        res.engine === 'svg_standardizer'
          ? t.cadTemplates.svgGenEngineSvg
          : res.engine === 'dxf_parser'
          ? t.cadTemplates.svgGenEngineDxf
          : res.engine === 'gemini_vision'
          ? t.cadTemplates.svgGenEngineGemini
          : t.cadTemplates.svgGenEngineOpenai;
      setSvgGenNotice(
        `${t.cadTemplates.svgGenSuccessPrefix} · ${engineLabel} (${res.stats.cutLines} cut / ${res.stats.creaseLines} crease)`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'SVG conversion failed');
    } finally {
      setGeneratingSvg(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrorMsg(null);

    if (publicChineseFields.length > 0) {
      setErrorMsg(`${t.cadTemplates.cjkBlockedMsg} (${publicChineseFields.join(', ')})`);
      return;
    }

    setSaving(true);
    try {
      await saveAdminCadTemplate(editing);
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, displayName: string) => {
    if (!window.confirm(`${t.cadTemplates.confirmDeletePrefix} "${displayName}"?`)) return;
    await deleteAdminCadTemplate(id);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/25 bg-[#0B0D0E] px-5 py-4 text-white">
        <div>
          <h2 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
            {t.cadTemplates.pageTitle} ({templates.length})
          </h2>
          <p className="mt-0.5 text-xs text-zinc-300">{t.cadTemplates.pageDesc}</p>
        </div>

        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105"
        >
          <Plus className="h-4 w-4" />
          <span>{t.cadTemplates.addBtn}</span>
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          {t.cadTemplates.empty}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((tpl) => {
            const tplStatus: PublishStatus =
              tpl.status === 'draft' || tpl.isActive === false ? 'draft' : 'published';
            return (
              <div
                key={tpl.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:border-[#D4AF37]/70"
              >
                <div className="relative aspect-[16/10] bg-[#0B0D0E]">
                  <img
                    src={tpl.previewImageUrl || '/media/product-folding-carton.jpg'}
                    alt={tpl.nameEn}
                    className="h-full w-full object-cover opacity-90"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#0B0D0E]/90 px-2.5 py-1 text-[10px] font-bold text-[#DFBD69]">
                      {tpl.code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        tplStatus === 'published'
                          ? 'bg-emerald-500/95 text-[#0B0D0E]'
                          : 'bg-amber-400 text-[#0B0D0E]'
                      }`}
                    >
                      {tplStatus === 'published'
                        ? t.publishControl.publishedBadge
                        : t.publishControl.draftBadge}
                    </span>
                  </div>
                  <span
                    className={`absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold backdrop-blur-sm ${
                      tpl.dielineFileUrl
                        ? 'bg-[#DFBD69] text-[#0B0D0E]'
                        : 'bg-black/75 text-zinc-200'
                    }`}
                  >
                    <FileText className="h-3 w-3" />
                    {tpl.dielineFileUrl ? t.cadTemplates.attachedFileBadge : t.cadTemplates.noFileBadge}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#9A7209]">
                      <span>{tpl.categoryLabel}</span>
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600">
                        {tpl.svgRendererKey}
                      </span>
                    </div>

                    {lang === 'zh' && tpl.internalNameZh ? (
                      <>
                        <h3 className="mt-1 font-heading text-base font-bold text-[#0B0D0E]">
                          {tpl.internalNameZh}
                        </h3>
                        <div className="text-xs font-medium text-emerald-700">{tpl.nameEn}</div>
                      </>
                    ) : (
                      <>
                        <h3 className="mt-1 font-heading text-base font-bold text-[#0B0D0E]">
                          {tpl.nameEn}
                        </h3>
                        {tpl.internalNameZh && (
                          <div className="text-[11px] text-zinc-500">{tpl.internalNameZh}</div>
                        )}
                      </>
                    )}

                    <p className="mt-2 line-clamp-2 text-xs text-zinc-600">{tpl.stepsSummaryEn}</p>
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-zinc-200 pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <PublishStatusSwitch
                        status={tplStatus}
                        busy={togglingId === tpl.id}
                        testId={`cad-status-switch-${tpl.id}`}
                        publishedLabel={t.publishControl.publishedBadge}
                        draftLabel={t.publishControl.draftBadge}
                        onChange={async (next) => {
                          setTogglingId(tpl.id);
                          setErrorMsg(null);
                          try {
                            await saveAdminCadTemplate({
                              ...tpl,
                              status: next,
                              isActive: next === 'published',
                            });
                            await onRefresh();
                          } catch (err) {
                            setErrorMsg(err instanceof Error ? err.message : 'Status update failed');
                          } finally {
                            setTogglingId(null);
                          }
                        }}
                      />
                      <button
                        type="button"
                        data-testid={`cad-preview-btn-${tpl.id}`}
                        onClick={() =>
                          navigateTo(
                            `/?preview=draft&cad=${encodeURIComponent(tpl.id)}#parametric-dieline-lab`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-semibold text-[#0B0D0E] hover:border-[#D4AF37]"
                      >
                        <Eye className="h-3 w-3 text-[#9A7209]" />
                        <span>
                          {tplStatus === 'draft'
                            ? t.publishControl.previewDraftBtn
                            : t.publishControl.viewLiveBtn}
                        </span>
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditor(tpl)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0B0D0E] bg-[#FAFAFA] px-3 py-2 text-xs font-bold text-[#0B0D0E] transition hover:bg-[#0B0D0E] hover:text-[#DFBD69]"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> {t.cadTemplates.editBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(tpl.id, tpl.internalNameZh || tpl.nameEn)}
                        aria-label={`Delete ${tpl.nameEn}`}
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
      )}

      {/* CAD Template Modal Editor */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#FAFAFA] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 bg-[#0B0D0E] px-6 py-4 text-white">
              <div className="flex items-center gap-2">
                <Ruler className="h-5 w-5 text-[#DFBD69]" />
                <h3 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
                  {editing.id ? t.cadTemplates.modalEditTitle : t.cadTemplates.modalCreateTitle}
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
                <div className="rounded-xl border border-rose-500/40 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                  {errorMsg}
                </div>
              )}

              {/* Internal Chinese Name (Admin Only) */}
              <div className="rounded-2xl border-2 border-[#D4AF37]/35 bg-[#FDF9EC] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#9A7209]">
                  <Building2 className="h-4 w-4" />
                  <span>{t.cadTemplates.zhGroupTitle}</span>
                </div>
                <label className="mt-3 block">
                  <span className="text-[11px] font-bold text-[#0B0D0E]">
                    {t.cadTemplates.internalNameZh}
                  </span>
                  <input
                    type="text"
                    value={editing.internalNameZh || ''}
                    onChange={(e) =>
                      setEditing((p) => (p ? { ...p, internalNameZh: e.target.value } : p))
                    }
                    placeholder={t.cadTemplates.internalNameZhPh}
                    className="mt-1 w-full rounded-lg border border-[#D4AF37]/40 bg-white px-3 py-2 text-xs font-semibold"
                  />
                </label>
              </div>

              {/* Public English CAD Fields */}
              <div className="space-y-4 rounded-2xl border-2 border-emerald-500/30 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Globe2 className="h-4 w-4" />
                    <span>{t.cadTemplates.enGroupTitle}</span>
                  </span>
                  {publicChineseFields.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {t.products.publicGuardrailWarningTitle}
                    </span>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-zinc-700">
                      {t.cadTemplates.codeLabel}
                    </span>
                    <input
                      type="text"
                      required
                      value={editing.code || ''}
                      onChange={(e) =>
                        setEditing((p) => (p ? { ...p, code: e.target.value } : p))
                      }
                      placeholder="CAD-RT-04"
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs font-bold"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-semibold text-zinc-700">
                      {t.cadTemplates.nameEnLabel} *
                    </span>
                    <input
                      type="text"
                      required
                      value={editing.nameEn || ''}
                      onChange={(e) =>
                        setEditing((p) => (p ? { ...p, nameEn: e.target.value } : p))
                      }
                      placeholder="Magnetic Closure Rigid Presentation Box"
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs font-bold"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-zinc-700">
                      {t.cadTemplates.categoryLabel}
                    </span>
                    <input
                      type="text"
                      value={editing.categoryLabel || ''}
                      onChange={(e) =>
                        setEditing((p) => (p ? { ...p, categoryLabel: e.target.value } : p))
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-zinc-700">
                      {t.cadTemplates.algorithmLabel}
                    </span>
                    <select
                      data-testid="cad-algorithm-select"
                      value={editing.algorithmKey || 'folding_tuck_end'}
                      onChange={(e) => {
                        const alg = e.target.value as ParametricAlgorithmKey;
                        setEditing((p) =>
                          p
                            ? {
                                ...p,
                                algorithmKey: alg,
                                svgRendererKey: algorithmToLegacyKey(alg),
                                dimensions: getAlgorithmDefaultDimensions(alg),
                              }
                            : p
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs font-semibold"
                    >
                      <option value="folding_tuck_end">{t.cadTemplates.algFolding}</option>
                      <option value="rigid_lid_base">{t.cadTemplates.algRigid}</option>
                      <option value="drawer_slide">{t.cadTemplates.algDrawer}</option>
                      <option value="paper_tube">{t.cadTemplates.algTube}</option>
                      <option value="custom_svg">{t.cadTemplates.algCustomSvg}</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-zinc-700">
                      {t.cadTemplates.sortOrderLabel}
                    </span>
                    <input
                      type="number"
                      value={editing.sortOrder ?? 50}
                      onChange={(e) =>
                        setEditing((p) =>
                          p ? { ...p, sortOrder: Number(e.target.value) } : p
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                    />
                  </label>
                </div>

                {/* Parametric Dimension Ranges (Default, Min, Max mm) */}
                {(() => {
                  const dims = editing.dimensions || resolveTemplateDimensions(editing);
                  const axisMeta: { key: keyof CadDimensionSpec; label: string }[] = [
                    { key: 'length', label: t.cadTemplates.dimLengthLabel },
                    { key: 'width', label: t.cadTemplates.dimWidthLabel },
                    { key: 'height', label: t.cadTemplates.dimHeightLabel },
                  ];
                  return (
                    <div className="rounded-xl border border-[#D4AF37]/30 bg-[#FAFAFA] p-3.5">
                      <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-[#0B0D0E]">
                        <span>{t.cadTemplates.dimsSectionTitle}</span>
                        <span className="tabular-nums text-[11px] text-[#9A7209]">
                          {dims.length.default} × {dims.width.default} × {dims.height.default} mm
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {axisMeta.map(({ key, label }) => (
                          <div
                            key={key}
                            className="space-y-1.5 rounded-lg border border-zinc-200 bg-white p-2.5"
                          >
                            <div className="text-[11px] font-bold text-[#0B0D0E]">{label}</div>
                            <div className="grid grid-cols-3 gap-1.5">
                              <label className="block">
                                <span className="text-[9.5px] text-zinc-500">
                                  {t.cadTemplates.dimDefault}
                                </span>
                                <input
                                  type="number"
                                  data-testid={`cad-dim-${key}-default`}
                                  value={dims[key].default || ''}
                                  onChange={(e) =>
                                    updateDimensionField(key, 'default', e.target.value)
                                  }
                                  className="mt-0.5 w-full rounded border border-zinc-200 bg-[#FAFAFA] px-1.5 py-1 text-xs font-bold tabular-nums"
                                />
                              </label>
                              <label className="block">
                                <span className="text-[9.5px] text-zinc-500">
                                  {t.cadTemplates.dimMin}
                                </span>
                                <input
                                  type="number"
                                  data-testid={`cad-dim-${key}-min`}
                                  value={dims[key].min || ''}
                                  onChange={(e) =>
                                    updateDimensionField(key, 'min', e.target.value)
                                  }
                                  className="mt-0.5 w-full rounded border border-zinc-200 bg-[#FAFAFA] px-1.5 py-1 text-xs tabular-nums"
                                />
                              </label>
                              <label className="block">
                                <span className="text-[9.5px] text-zinc-500">
                                  {t.cadTemplates.dimMax}
                                </span>
                                <input
                                  type="number"
                                  data-testid={`cad-dim-${key}-max`}
                                  value={dims[key].max || ''}
                                  onChange={(e) =>
                                    updateDimensionField(key, 'max', e.target.value)
                                  }
                                  className="mt-0.5 w-full rounded border border-zinc-200 bg-[#FAFAFA] px-1.5 py-1 text-xs tabular-nums"
                                />
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Zero-Code Drag & Drop Dieline -> Parametric SVG Generator + Source Box */}
                {editing.algorithmKey === 'custom_svg' && (
                  <div className="space-y-3 rounded-xl border border-cyan-500/35 bg-cyan-50/30 p-3.5">
                    <UniversalDropzone
                      testId="cad-svg-generator-dropzone"
                      inputTestId="cad-svg-generator-input"
                      variant="dark"
                      lang={lang}
                      accept=".svg,.dxf,.png,.jpg,.jpeg,.webp,.pdf"
                      maxSizeBytes={25 * 1024 * 1024}
                      maxSizeLabel="25 MB"
                      uploading={generatingSvg}
                      activeFileName={svgGenFileName}
                      activeFileSizeBytes={svgGenFileSize}
                      dropHint={t.cadTemplates.svgGenDropHint}
                      title={generatingSvg ? t.cadTemplates.svgGenProcessing : t.cadTemplates.svgGenTitle}
                      subtitle={t.cadTemplates.svgGenDesc}
                      onFilesSelected={(files) => {
                        if (files[0]) void handleGenerateSvgFromFile(files[0]);
                      }}
                    >
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {['.SVG', '.DXF', '.PNG', '.JPG', '.PDF'].map((ext) => (
                          <span
                            key={ext}
                            className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200"
                          >
                            {ext}
                          </span>
                        ))}
                      </div>
                    </UniversalDropzone>

                    {svgGenNotice && (
                      <div
                        data-testid="cad-svg-generator-success"
                        className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{svgGenNotice}</span>
                      </div>
                    )}

                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#0B0D0E]">
                        {t.cadTemplates.customSvgLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing((p) =>
                            p ? { ...p, customSvgTemplate: SAMPLE_CUSTOM_SVG_TEMPLATE } : p
                          )
                        }
                        className="rounded-lg bg-[#0B0D0E] px-2.5 py-1 text-[10.5px] font-bold text-[#DFBD69]"
                      >
                        {t.cadTemplates.loadSampleSvgBtn}
                      </button>
                    </div>
                    <textarea
                      rows={5}
                      data-testid="cad-custom-svg-textarea"
                      value={editing.customSvgTemplate || ''}
                      onChange={(e) =>
                        setEditing((p) => (p ? { ...p, customSvgTemplate: e.target.value } : p))
                      }
                      placeholder={SAMPLE_CUSTOM_SVG_TEMPLATE}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-[11px] leading-snug"
                    />
                  </div>
                )}

                {/* Live Parametric SVG Preview */}
                {livePreview && (
                  <div className="rounded-xl border border-[#D4AF37]/30 bg-[#0B0D0E] p-3">
                    <div className="mb-2 flex items-center justify-between text-[10.5px] font-bold text-[#DFBD69]">
                      <span>{t.cadTemplates.livePreviewLabel}</span>
                      <span className="tabular-nums text-zinc-300">
                        {livePreview.flatBlankWidthMm} × {livePreview.flatBlankHeightMm} mm (
                        {livePreview.totalAreaCm2} cm²)
                      </span>
                    </div>
                    <div
                      data-testid="admin-cad-live-preview"
                      className="max-h-56 overflow-hidden rounded-lg border border-white/10 [&_svg]:max-h-56 [&_svg]:w-full"
                      dangerouslySetInnerHTML={{ __html: livePreview.svgMarkup }}
                    />
                  </div>
                )}

                <label className="block">
                  <span className="text-[11px] font-semibold text-zinc-700">
                    {t.cadTemplates.stepsSummaryLabel}
                  </span>
                  <textarea
                    rows={2}
                    value={editing.stepsSummaryEn || ''}
                    onChange={(e) =>
                      setEditing((p) => (p ? { ...p, stepsSummaryEn: e.target.value } : p))
                    }
                    placeholder="1200gsm greyboard V-grooved body → Hidden neodymium magnet flap → Molded pulp cradle"
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                  />
                </label>
              </div>

              {/* Preview Thumbnail + Optional .PDF / .AI CAD Dieline Upload */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0B0D0E]">
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon className="h-3.5 w-3.5 text-[#9A7209]" />
                      {t.cadTemplates.previewImageLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowImagePicker((v) => !v)}
                      className="text-[11px] font-semibold text-[#9A7209] hover:underline"
                    >
                      {t.products.pickFromLibrary}
                    </button>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <img
                      src={editing.previewImageUrl || '/media/product-folding-carton.jpg'}
                      alt="CAD Preview"
                      className="h-16 w-24 shrink-0 rounded-lg border border-zinc-200 object-cover"
                    />
                    <div className="flex flex-1 flex-col gap-2">
                      <UniversalDropzone
                        testId="cad-preview-dropzone"
                        inputTestId="cad-preview-input"
                        variant="light"
                        lang={lang}
                        compact
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        maxSizeBytes={8 * 1024 * 1024}
                        maxSizeLabel="8 MB"
                        uploading={uploadingField === 'preview'}
                        progress={uploadProgress}
                        activeFileName={uploadingField === 'preview' ? uploadFileName : null}
                        activeFileSizeBytes={uploadingField === 'preview' ? uploadFileSize : null}
                        title={t.cadTemplates.uploadPreviewBtn}
                        subtitle="JPG, PNG, WEBP (max 8 MB)"
                        onFilesSelected={(files) => {
                          if (files[0]) void handleUploadPreview(files[0]);
                        }}
                      />
                      <input
                        type="text"
                        value={editing.previewImageUrl || ''}
                        onChange={(e) =>
                          setEditing((p) =>
                            p ? { ...p, previewImageUrl: e.target.value } : p
                          )
                        }
                        className="w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0B0D0E]">
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-[#9A7209]" />
                      {t.cadTemplates.dielineFileLabel}
                    </span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    <UniversalDropzone
                      testId="cad-attachment-dropzone"
                      inputTestId="cad-attachment-input"
                      variant="light"
                      lang={lang}
                      compact
                      accept=".pdf,.ai,application/pdf,application/postscript"
                      maxSizeBytes={25 * 1024 * 1024}
                      maxSizeLabel="25 MB"
                      uploading={uploadingField === 'cadfile'}
                      progress={uploadProgress}
                      activeFileName={
                        uploadingField === 'cadfile'
                          ? uploadFileName
                          : editing.dielineFileName || null
                      }
                      activeFileSizeBytes={uploadingField === 'cadfile' ? uploadFileSize : null}
                      title={t.cadTemplates.uploadCadFileBtn}
                      subtitle="PDF, AI (max 25 MB)"
                      onFilesSelected={(files) => {
                        if (files[0]) void handleUploadCadFile(files[0]);
                      }}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editing.dielineFileUrl || ''}
                        onChange={(e) =>
                          setEditing((p) => (p ? { ...p, dielineFileUrl: e.target.value } : p))
                        }
                        placeholder="/uploads/custom-dieline.pdf or .ai"
                        className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-1.5 text-xs"
                      />

                      {editing.dielineFileUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditing((p) =>
                              p ? { ...p, dielineFileUrl: '', dielineFileName: '' } : p
                            )
                          }
                          className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          {t.cadTemplates.clearCadFileBtn}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {showImagePicker && (
                <div className="grid max-h-40 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-[#D4AF37]/40 bg-white p-3 sm:grid-cols-6">
                  {imageAssets.map((a) => (
                    <button
                      key={a.url}
                      type="button"
                      onClick={() => {
                        setEditing((p) => (p ? { ...p, previewImageUrl: a.url } : p));
                        setShowImagePicker(false);
                      }}
                      className="rounded-lg border border-zinc-200 p-1 text-left hover:border-[#D4AF37]"
                    >
                      <div className="truncate text-[10px] font-bold">{a.name}</div>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-[#0B0D0E]">
                    {t.publishControl.statusLabel}:
                  </span>
                  <PublishStatusSwitch
                    size="md"
                    testId="cad-modal-status-switch"
                    status={
                      editing.status === 'draft' || editing.isActive === false
                        ? 'draft'
                        : 'published'
                    }
                    publishedLabel={t.publishControl.publishedBadge}
                    draftLabel={t.publishControl.draftBadge}
                    onChange={(next) =>
                      setEditing((p) =>
                        p ? { ...p, status: next, isActive: next === 'published' } : p
                      )
                    }
                  />
                  {!editing.id && (
                    <span className="text-[11px] text-zinc-500">
                      {t.publishControl.draftDefaultHint}
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700"
                  >
                    {t.cadTemplates.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploadingField !== null}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-2 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105 disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{t.cadTemplates.saveBtn}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
