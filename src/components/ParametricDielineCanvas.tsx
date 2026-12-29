import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Box,
  CheckCircle2,
  Download,
  FileCode2,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  MessageCircle,
  RotateCcw,
  Ruler,
  Send,
  X,
} from 'lucide-react';
import { submitInquiry, uploadPublicInquiryArtwork } from '../lib/api';
import { CadDielineTemplate, InquiryRecord } from '../types/cms';
import { triggerTextDownload } from '../utils/dielineSvg';
import {
  generateParametricDieline,
  resolveTemplateAlgorithm,
  resolveTemplateDimensions,
} from '../utils/parametricDieline';
import type { Sample3DDesignPayload } from './Packaging3DStudio';

const Packaging3DStudio = lazy(() => import('./Packaging3DStudio'));

const Packaging3DStudioFallback: React.FC = () => (
  <div className="flex min-h-[680px] items-center justify-center rounded-xl border border-[#C5A059]/30 bg-[#0A110F] text-xs font-semibold text-[#DFC27C]">
    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading Widescreen 3D Packaging Studio...
  </div>
);

interface ParametricDielineCanvasProps {
  cadTemplates: CadDielineTemplate[];
  show3DStudio?: boolean;
  showCadDielineLab?: boolean;
  initialCadId?: string;
  isDraftPreview?: boolean;
  onOpenFullQuote?: (structureId: string) => void;
}

export const ParametricDielineCanvas: React.FC<ParametricDielineCanvasProps> = ({
  cadTemplates,
  show3DStudio = true,
  showCadDielineLab = true,
  initialCadId,
  isDraftPreview = false,
  onOpenFullQuote,
}) => {
  const activeTemplates = useMemo(
    () =>
      isDraftPreview
        ? cadTemplates
        : cadTemplates.filter((t) => t.status !== 'draft' && t.isActive !== false),
    [cadTemplates, isDraftPreview]
  );

  const [selectedId, setSelectedId] = useState<string>(
    initialCadId || activeTemplates[0]?.id || 'folding-carton'
  );

  useEffect(() => {
    if (initialCadId && activeTemplates.some((t) => t.id === initialCadId)) {
      setSelectedId(initialCadId);
    }
  }, [initialCadId, activeTemplates]);

  useEffect(() => {
    if (activeTemplates.length === 0) return;
    if (!activeTemplates.some((t) => t.id === selectedId)) {
      setSelectedId(activeTemplates[0].id);
    }
  }, [activeTemplates, selectedId]);

  const activeTemplate = useMemo(
    () => activeTemplates.find((t) => t.id === selectedId) || activeTemplates[0],
    [activeTemplates, selectedId]
  );

  const dimSpec = useMemo(() => resolveTemplateDimensions(activeTemplate), [activeTemplate]);
  const algorithm = useMemo(() => resolveTemplateAlgorithm(activeTemplate), [activeTemplate]);
  const isCylinder = algorithm === 'paper_tube';

  const [lengthMm, setLengthMm] = useState<number>(dimSpec.length.default);
  const [widthMm, setWidthMm] = useState<number>(dimSpec.width.default);
  const [heightMm, setHeightMm] = useState<number>(dimSpec.height.default);

  // Reset sliders whenever user selects a new CAD template or admin updates defaults
  useEffect(() => {
    setLengthMm(dimSpec.length.default);
    setWidthMm(dimSpec.width.default);
    setHeightMm(dimSpec.height.default);
  }, [activeTemplate?.id, dimSpec.length.default, dimSpec.width.default, dimSpec.height.default]);

  const dieline = useMemo(
    () =>
      generateParametricDieline({
        template: activeTemplate,
        length: lengthMm,
        width: widthMm,
        height: heightMm,
      }),
    [activeTemplate, lengthMm, widthMm, heightMm]
  );

  // Lead-Capture Modal state
  const [leadModalOpen, setLeadModalOpen] = useState<boolean>(false);
  const [preferredFormat, setPreferredFormat] = useState<'SVG' | 'PDF' | 'DXF'>('SVG');
  const [leadEmail, setLeadEmail] = useState<string>('');
  const [leadWhatsapp, setLeadWhatsapp] = useState<string>('');
  const [leadCompany, setLeadCompany] = useState<string>('');
  const [submittingLead, setSubmittingLead] = useState<boolean>(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [confirmedLead, setConfirmedLead] = useState<InquiryRecord | null>(null);

  // 2D vs 3D Mockup Studio Mode + Physical Sample with 3D Design Modal
  const [labMode, setLabMode] = useState<'2d' | '3d'>(showCadDielineLab ? '2d' : '3d');

  useEffect(() => {
    if (!showCadDielineLab && show3DStudio && labMode !== '3d') {
      setLabMode('3d');
    } else if (!show3DStudio && showCadDielineLab && labMode !== '2d') {
      setLabMode('2d');
    }
  }, [show3DStudio, showCadDielineLab, labMode]);
  const [sample3DDesign, setSample3DDesign] = useState<Sample3DDesignPayload | null>(null);
  const [sampleModalOpen, setSampleModalOpen] = useState<boolean>(false);
  const [sampleEmail, setSampleEmail] = useState<string>('');
  const [sampleWhatsapp, setSampleWhatsapp] = useState<string>('');
  const [sampleCompany, setSampleCompany] = useState<string>('');
  const [sampleQty, setSampleQty] = useState<number>(5000);
  const [submittingSample, setSubmittingSample] = useState<boolean>(false);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [confirmedSample, setConfirmedSample] = useState<InquiryRecord | null>(null);

  const clampDim = (val: number, min: number, max: number) =>
    Math.max(min, Math.min(max, Math.round(val || min)));

  const handleResetDefaults = () => {
    setLengthMm(dimSpec.length.default);
    setWidthMm(dimSpec.width.default);
    setHeightMm(dimSpec.height.default);
  };

  const triggerInstantSvgDownload = () => {
    const safeCode = (activeTemplate?.code || activeTemplate?.id || 'mpm-cad').replace(
      /[^a-z0-9-_]+/gi,
      '-'
    );
    const dimTag = isCylinder
      ? `OD${lengthMm}xH${heightMm}mm`
      : `${lengthMm}x${widthMm}x${heightMm}mm`;
    triggerTextDownload(
      `${safeCode}-${dimTag}-dieline.svg`,
      dieline.svgMarkup,
      'image/svg+xml;charset=utf-8'
    );
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    const emailClean = leadEmail.trim();
    const waClean = leadWhatsapp.trim();
    if (!emailClean.includes('@') && waClean.replace(/[^\d]/g, '').length < 6) {
      setLeadError('Please enter your work email or WhatsApp number to unlock the download.');
      return;
    }

    setSubmittingLead(true);
    try {
      const res = await submitInquiry({
        source: 'parametric_dieline_download',
        persona: 'brand',
        structureId: activeTemplate?.svgRendererKey || activeTemplate?.id || 'folding-carton',
        sku: activeTemplate?.code || activeTemplate?.id || 'CAD-CUSTOM',
        productName: `${activeTemplate?.nameEn || 'Custom CAD Dieline'} (${preferredFormat})`,
        dimensionsLabel: dieline.dimensionsLabel,
        dimensionsJson: {
          widthOrDia: lengthMm,
          depth: widthMm,
          height: heightMm,
        },
        boardStock: '400gsm-sbs',
        barrierType: 'aqueous-pfas-free',
        quantity: 10000,
        estimatedUnitPrice: 0,
        toolingFee: 0,
        tierLabel: `Parametric ${preferredFormat} Blueprint Request`,
        includeDielineBundle: true,
        includeSampleKit: false,
        ndaExecuted: false,
        roiSnapshot: null,
        contactName: leadCompany.trim() || 'CAD Dieline Buyer',
        companyName: leadCompany.trim(),
        email: emailClean,
        phone: waClean,
        shippingCity: '',
        notes: `Parametric Dieline Download (${preferredFormat}) · Template: ${
          activeTemplate?.code || ''
        } ${activeTemplate?.nameEn || ''} · Dimensions: ${
          dieline.dimensionsLabel
        } · Flat Blank: ${dieline.flatBlankWidthMm}×${dieline.flatBlankHeightMm}mm (${
          dieline.totalAreaCm2
        } cm²)`,
      });
      setConfirmedLead(res.inquiry);
      triggerInstantSvgDownload();
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Unable to save request.');
    } finally {
      setSubmittingLead(false);
    }
  };

  const handleRequestSampleWith3D = (design: Sample3DDesignPayload) => {
    setSample3DDesign(design);
    setConfirmedSample(null);
    setSampleError(null);
    setSampleModalOpen(true);
  };

  const handle3DSampleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sample3DDesign) return;
    setSampleError(null);

    const emailClean = sampleEmail.trim();
    const waClean = sampleWhatsapp.trim();
    if (!emailClean.includes('@') && waClean.replace(/[^\d]/g, '').length < 6) {
      setSampleError('Please enter your work email or WhatsApp number to log this 3D sample order.');
      return;
    }

    setSubmittingSample(true);
    try {
      let artworkImageUrl = '';
      let artworkFileName = '';
      let mockupSnapshotUrl = '';

      if (sample3DDesign.uploadedFile) {
        const upArt = await uploadPublicInquiryArtwork(
          sample3DDesign.uploadedFile,
          sample3DDesign.uploadedFile.name
        );
        artworkImageUrl = upArt.url;
        artworkFileName = upArt.fileName;
      }

      if (sample3DDesign.snapshotDataUrl && sample3DDesign.snapshotDataUrl.startsWith('data:image/')) {
        try {
          const snapBlob = await fetch(sample3DDesign.snapshotDataUrl).then((r) => r.blob());
          const snapUp = await uploadPublicInquiryArtwork(snapBlob, '3d-render-snapshot.png');
          mockupSnapshotUrl = snapUp.url;
        } catch {
          // Proceed cleanly even if browser canvas snapshot cannot be uploaded
        }
      }

      const res = await submitInquiry({
        source: 'interactive_3d_studio',
        persona: 'brand',
        structureId: activeTemplate?.svgRendererKey || activeTemplate?.id || 'folding-carton',
        sku: activeTemplate?.code || activeTemplate?.id || 'CAD-3D-CUSTOM',
        productName: `${sample3DDesign.modelLabel} (${sample3DDesign.finishLabel})`,
        dimensionsLabel: dieline.dimensionsLabel,
        dimensionsJson: {
          widthOrDia: lengthMm,
          depth: widthMm,
          height: heightMm,
        },
        boardStock: `${sample3DDesign.baseColorLabel} (${sample3DDesign.baseColor})`,
        barrierType: sample3DDesign.finishLabel,
        quantity: Math.max(100, sampleQty || 5000),
        estimatedUnitPrice: 0,
        toolingFee: 0,
        tierLabel: `3D Physical Sample (${sample3DDesign.finishLabel})`,
        includeDielineBundle: true,
        includeSampleKit: true,
        ndaExecuted: false,
        roiSnapshot: null,
        contactName: sampleCompany.trim() || '3D Mockup Sample Buyer',
        companyName: sampleCompany.trim(),
        email: emailClean,
        phone: waClean,
        shippingCity: '',
        notes: `3D Studio Physical Sample · Box: ${sample3DDesign.modelLabel} (${
          activeTemplate?.code || ''
        }) · Dims: ${dieline.dimensionsLabel} · Finish: ${sample3DDesign.finishLabel} · Substrate: ${
          sample3DDesign.baseColorLabel
        } · Artwork Preset/File: ${
          artworkFileName || sample3DDesign.artworkPreset
        } (Scale ${Math.round(sample3DDesign.artworkScale * 100)}%)`,
        artworkImageUrl,
        artworkFileName,
        mockupSnapshotUrl,
        mockup3dSpec: {
          boxType: sample3DDesign.modelLabel,
          finish: sample3DDesign.finishLabel,
          baseColor: sample3DDesign.baseColorLabel,
          artworkPreset: sample3DDesign.artworkPreset,
          artworkScale: sample3DDesign.artworkScale,
          offsetX: sample3DDesign.offsetX,
          offsetY: sample3DDesign.offsetY,
        },
      });
      setConfirmedSample(res.inquiry);
    } catch (err) {
      setSampleError(err instanceof Error ? err.message : 'Unable to submit 3D sample request.');
    } finally {
      setSubmittingSample(false);
    }
  };

  return (
    <div
      id="parametric-dieline-lab"
      className="mt-8 rounded-2xl border border-[#C5A059]/45 bg-[#F5F2EB] p-5 text-[#1C1E21] lg:p-6"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8D1C2] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#9E7B34]">
            <FileCode2 className="h-3.5 w-3.5" /> PARAMETRIC CAD &amp; 3D MOCKUP STUDIO
          </span>
          <h4 className="mt-1 font-heading text-xl font-bold tracking-[-0.02em] text-[#0F241D]">
            Select Template &amp; Dial Exact Dimensions ({activeTemplates.length} Live Templates)
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(showCadDielineLab || show3DStudio) && (
            <div className="inline-flex rounded-lg border border-[#D8D1C2] bg-[#FCFBF7] p-1">
              {showCadDielineLab && (
                <button
                  type="button"
                  data-testid="lab-mode-2d"
                  onClick={() => setLabMode('2d')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    labMode === '2d'
                      ? 'bg-[#0F241D] text-[#DFC27C] shadow-sm'
                      : 'text-[#4A4F55] hover:text-[#0F241D]'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>2D CAD Dieline</span>
                </button>
              )}
              {show3DStudio && (
                <button
                  type="button"
                  data-testid="lab-mode-3d"
                  onClick={() => setLabMode('3d')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                    labMode === '3d'
                      ? 'bg-[#0F241D] text-[#DFC27C] shadow-sm'
                      : 'text-[#4A4F55] hover:text-[#0F241D]'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>Interactive 3D Mockup Studio</span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D1C2] bg-[#FCFBF7] px-3 py-2 text-xs font-semibold text-[#1C1E21] hover:border-[#C5A059] hover:text-[#0F241D]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Template Switcher Pills */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {activeTemplates.map((tpl) => {
          const isPicked = tpl.id === activeTemplate?.id;
          return (
            <button
              key={tpl.id}
              type="button"
              data-testid={`parametric-tpl-${tpl.id}`}
              onClick={() => setSelectedId(tpl.id)}
              className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                isPicked
                  ? 'border-[#0F241D] bg-[#0F241D] text-white shadow-sm ring-1 ring-[#C5A059]/45'
                  : 'border-[#DDD6C7] bg-[#FCFBF7] text-[#1C1E21] hover:border-[#C5A059]'
              }`}
            >
              <img
                src={tpl.previewImageUrl || '/media/product-folding-carton.jpg'}
                alt={tpl.nameEn}
                className="h-11 w-14 shrink-0 rounded-lg border border-black/10 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-bold tracking-wider ${
                      isPicked ? 'text-[#DFC27C]' : 'text-[#9E7B34]'
                    }`}
                  >
                    {tpl.code}
                    {isDraftPreview && (tpl.status === 'draft' || tpl.isActive === false) && (
                      <span className="ml-1.5 rounded bg-amber-400 px-1 py-0.5 text-[9px] font-extrabold text-[#0B0D0E]">
                        DRAFT
                      </span>
                    )}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold uppercase ${
                      isPicked ? 'bg-[#0B1B15] text-[#D6D3C9]' : 'bg-[#F5F2EB] text-[#4A4F55]'
                    }`}
                  >
                    {resolveTemplateAlgorithm(tpl).replace(/_/g, ' ')}
                  </span>
                </div>
                <div
                  className={`truncate text-xs font-bold ${
                    isPicked ? 'text-white' : 'text-[#0F241D]'
                  }`}
                >
                  {tpl.nameEn}
                </div>
                {tpl.stepsSummaryEn && (
                  <div
                    className={`truncate text-[10.5px] ${
                      isPicked ? 'text-[#D6D3C9]' : 'text-[#4A4F55]'
                    }`}
                  >
                    {tpl.stepsSummaryEn}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: Widescreen 12-Col 3D Studio OR 2D CAD Controls + SVG Viewport */}
      {labMode === '3d' ? (
        <div className="mt-6">
          <Suspense fallback={<Packaging3DStudioFallback />}>
            <Packaging3DStudio
              algorithm={algorithm}
              templateName={activeTemplate?.nameEn || 'Custom Packaging Box'}
              lengthMm={lengthMm}
              widthMm={widthMm}
              heightMm={heightMm}
              dimSpec={dimSpec}
              onChangeLength={(val) =>
                setLengthMm(clampDim(val, dimSpec.length.min, dimSpec.length.max))
              }
              onChangeWidth={(val) =>
                setWidthMm(clampDim(val, dimSpec.width.min, dimSpec.width.max))
              }
              onChangeHeight={(val) =>
                setHeightMm(clampDim(val, dimSpec.height.min, dimSpec.height.max))
              }
              onResetDefaults={handleResetDefaults}
              dimensionsLabel={dieline.dimensionsLabel}
              onRequestSampleWith3D={handleRequestSampleWith3D}
            />
          </Suspense>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Controls Column */}
          <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[#C5A059]/35 bg-[#0F241D] p-4 text-white lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#DFBD69]">
                <Ruler className="h-3.5 w-3.5" /> Dimensions (mm)
              </span>
              <span className="text-xs font-bold tabular-nums text-white">
                {dieline.dimensionsLabel}
              </span>
            </div>

            {/* Length / Diameter */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="param-dim-length"
                  className="font-semibold text-zinc-200"
                >
                  {isCylinder ? 'Outer Diameter ØD (mm)' : 'Length · L (mm)'}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id="param-dim-length-num"
                    data-testid="parametric-input-length"
                    type="number"
                    min={dimSpec.length.min}
                    max={dimSpec.length.max}
                    value={lengthMm}
                    onChange={(e) =>
                      setLengthMm(
                        clampDim(Number(e.target.value), dimSpec.length.min, dimSpec.length.max)
                      )
                    }
                    className="w-16 rounded-md border border-[#D4AF37]/40 bg-[#0B0D0E] px-2 py-1 text-right text-xs font-bold tabular-nums text-[#DFBD69]"
                  />
                  <span className="text-[10.5px] text-zinc-400">mm</span>
                </div>
              </div>
              <input
                id="param-dim-length"
                data-testid="parametric-slider-length"
                type="range"
                min={dimSpec.length.min}
                max={dimSpec.length.max}
                value={lengthMm}
                onChange={(e) => setLengthMm(Number(e.target.value))}
                className="mt-2 h-1.5 w-full cursor-pointer accent-[#DFBD69]"
              />
              <div className="mt-0.5 flex justify-between text-[10px] tabular-nums text-zinc-500">
                <span>Min {dimSpec.length.min} mm</span>
                <span>Max {dimSpec.length.max} mm</span>
              </div>
            </div>

            {/* Width (Hidden for Cylindrical Tubes) */}
            {!isCylinder && (
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="param-dim-width"
                    className="font-semibold text-zinc-200"
                  >
                    Width / Depth · W (mm)
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      id="param-dim-width-num"
                      data-testid="parametric-input-width"
                      type="number"
                      min={dimSpec.width.min}
                      max={dimSpec.width.max}
                      value={widthMm}
                      onChange={(e) =>
                        setWidthMm(
                          clampDim(Number(e.target.value), dimSpec.width.min, dimSpec.width.max)
                        )
                      }
                      className="w-16 rounded-md border border-[#D4AF37]/40 bg-[#0B0D0E] px-2 py-1 text-right text-xs font-bold tabular-nums text-[#DFBD69]"
                    />
                    <span className="text-[10.5px] text-zinc-400">mm</span>
                  </div>
                </div>
                <input
                  id="param-dim-width"
                  data-testid="parametric-slider-width"
                  type="range"
                  min={dimSpec.width.min}
                  max={dimSpec.width.max}
                  value={widthMm}
                  onChange={(e) => setWidthMm(Number(e.target.value))}
                  className="mt-2 h-1.5 w-full cursor-pointer accent-[#DFBD69]"
                />
                <div className="mt-0.5 flex justify-between text-[10px] tabular-nums text-zinc-500">
                  <span>Min {dimSpec.width.min} mm</span>
                  <span>Max {dimSpec.width.max} mm</span>
                </div>
              </div>
            )}

            {/* Height */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="param-dim-height"
                  className="font-semibold text-zinc-200"
                >
                  Height · H (mm)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id="param-dim-height-num"
                    data-testid="parametric-input-height"
                    type="number"
                    min={dimSpec.height.min}
                    max={dimSpec.height.max}
                    value={heightMm}
                    onChange={(e) =>
                      setHeightMm(
                        clampDim(Number(e.target.value), dimSpec.height.min, dimSpec.height.max)
                      )
                    }
                    className="w-16 rounded-md border border-[#D4AF37]/40 bg-[#0B0D0E] px-2 py-1 text-right text-xs font-bold tabular-nums text-[#DFBD69]"
                  />
                  <span className="text-[10.5px] text-zinc-400">mm</span>
                </div>
              </div>
              <input
                id="param-dim-height"
                data-testid="parametric-slider-height"
                type="range"
                min={dimSpec.height.min}
                max={dimSpec.height.max}
                value={heightMm}
                onChange={(e) => setHeightMm(Number(e.target.value))}
                className="mt-2 h-1.5 w-full cursor-pointer accent-[#DFBD69]"
              />
              <div className="mt-0.5 flex justify-between text-[10px] tabular-nums text-zinc-500">
                <span>Min {dimSpec.height.min} mm</span>
                <span>Max {dimSpec.height.max} mm</span>
              </div>
            </div>
          </div>

          {/* Unfolded Area Readout + Conversion Hooks */}
          <div className="space-y-3 border-t border-white/10 pt-3">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#D4AF37]/20 bg-[#0B0D0E] p-2.5 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                  Flat Blank Size
                </div>
                <div
                  data-testid="parametric-blank-size"
                  className="mt-0.5 font-bold tabular-nums text-white"
                >
                  {dieline.flatBlankWidthMm} × {dieline.flatBlankHeightMm} mm
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-400">
                  Total Unfolded Area
                </div>
                <div
                  data-testid="parametric-blank-area"
                  className="mt-0.5 font-bold tabular-nums text-[#DFBD69]"
                >
                  {dieline.totalAreaCm2} cm²
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="open-dieline-download-gate"
              onClick={() => {
                setConfirmedLead(null);
                setLeadError(null);
                setLeadModalOpen(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105"
            >
              <Download className="h-4 w-4" />
              <span>Download Custom Dieline (PDF/SVG/DXF)</span>
            </button>

            {onOpenFullQuote && activeTemplate && (
              <button
                type="button"
                onClick={() =>
                  onOpenFullQuote(activeTemplate.svgRendererKey || activeTemplate.id)
                }
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/35 bg-[#0B0D0E] px-4 py-2 text-[11px] font-semibold text-zinc-200 transition hover:border-[#DFBD69] hover:text-[#DFBD69]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Open in Full Cost &amp; MOQ Quote Drawer</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Viewport: 2D CAD SVG */}
        <div className="flex flex-col justify-between rounded-xl border border-[#C5A059]/30 bg-[#0B0D0E] p-3 lg:col-span-8">
          <div
            data-testid="parametric-svg-preview"
            className="w-full overflow-hidden rounded-lg border border-white/10 [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: dieline.svgMarkup }}
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-zinc-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-red-500" /> Solid Red = Cut Line
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-cyan-400" />{' '}
                Dashed Cyan = Crease / Fold Line
              </span>
            </div>
            <span className="tabular-nums text-[#DFBD69]">
              Redraws live in real time · ±0.12 mm die tolerance
            </span>
          </div>
        </div>
      </div>
      )}

      {/* Lightweight High-Conversion Lead-Capture Modal */}
      {leadModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="dieline-lead-modal"
          onClick={() => setLeadModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-white text-[#0B0D0E] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0B0D0E] px-5 py-4 text-white">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#DFBD69]">
                  INSTANT PARAMETRIC CAD EXPORT
                </div>
                <h3 className="mt-0.5 font-heading text-base font-bold text-white">
                  Download Your Custom {dieline.dimensionsLabel} Dieline
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLeadModalOpen(false)}
                aria-label="Close dieline download modal"
                className="rounded-lg border border-white/15 p-1.5 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Summary Strip */}
              <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#0B0D0E]">
                    {activeTemplate?.code} · {activeTemplate?.nameEn}
                  </span>
                  <span className="rounded-full bg-[#0B0D0E] px-2.5 py-0.5 text-[10.5px] font-bold tabular-nums text-[#DFBD69]">
                    {dieline.dimensionsLabel}
                  </span>
                </div>
                <div className="mt-1 text-[11px] tabular-nums text-zinc-600">
                  Flat Blank: {dieline.flatBlankWidthMm} × {dieline.flatBlankHeightMm} mm ·
                  Sheet Area: {dieline.totalAreaCm2} cm² ({dieline.totalAreaM2} m²)
                </div>
              </div>

              {confirmedLead ? (
                <div
                  data-testid="dieline-lead-confirmed"
                  className="space-y-3 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-4 text-xs text-emerald-950"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <div className="font-heading text-sm font-bold text-[#0B0D0E]">
                        SVG Dieline Downloaded · Request Logged ({confirmedLead.inquiryCode})
                      </div>
                      <p className="mt-1 leading-relaxed text-zinc-700">
                        Your custom SVG vector blueprint ({dieline.dimensionsLabel}) has been
                        downloaded and routed to our structural engineering desk for native{' '}
                        {preferredFormat} verification.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={triggerInstantSvgDownload}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B0D0E] px-3 py-2 text-xs font-bold text-[#DFBD69]"
                    >
                      <Download className="h-3.5 w-3.5" /> Re-Download SVG Blueprint
                    </button>
                    {activeTemplate?.dielineFileUrl && (
                      <a
                        href={activeTemplate.dielineFileUrl}
                        download={
                          activeTemplate.dielineFileName ||
                          `${activeTemplate.code || activeTemplate.id}.pdf`
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B0D0E] bg-white px-3 py-2 text-xs font-bold text-[#0B0D0E]"
                      >
                        <Download className="h-3.5 w-3.5" /> Download Master .PDF/.AI
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-3.5">
                  {leadError && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      <span>{leadError}</span>
                    </div>
                  )}

                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-600">
                      Select CAD Output Format
                    </span>
                    <div className="mt-1.5 grid grid-cols-3 gap-2">
                      {(['SVG', 'PDF', 'DXF'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setPreferredFormat(fmt)}
                          className={`rounded-lg border py-2 text-xs font-bold transition ${
                            preferredFormat === fmt
                              ? 'border-[#0B0D0E] bg-[#0B0D0E] text-[#DFBD69]'
                              : 'border-zinc-200 bg-[#FAFAFA] text-zinc-700'
                          }`}
                        >
                          {fmt === 'SVG' ? 'SVG (Instant)' : `${fmt} + SVG`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-zinc-700">
                      <Mail className="h-3 w-3 text-[#9A7209]" /> Work Email
                    </span>
                    <input
                      type="email"
                      data-testid="dieline-lead-email"
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="packaging@yourbrand.com"
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-zinc-700">
                      <MessageCircle className="h-3 w-3 text-emerald-700" /> WhatsApp Number
                      (Optional if Email provided)
                    </span>
                    <input
                      type="text"
                      data-testid="dieline-lead-whatsapp"
                      value={leadWhatsapp}
                      onChange={(e) => setLeadWhatsapp(e.target.value)}
                      placeholder="+1 310-555-0199"
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm tabular-nums text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                      Brand / Company Name (Optional)
                    </span>
                    <input
                      type="text"
                      data-testid="dieline-lead-company"
                      value={leadCompany}
                      onChange={(e) => setLeadCompany(e.target.value)}
                      placeholder="Emerald Reserve Botanicals"
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submittingLead}
                    data-testid="dieline-lead-submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105 disabled:opacity-60"
                  >
                    {submittingLead ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>
                      {submittingLead
                        ? 'Generating & Saving Request...'
                        : 'Unlock & Download Custom Dieline SVG →'}
                    </span>
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[10.5px] text-zinc-500">
                    <Lock className="h-3 w-3 text-emerald-600" />
                    <span>Instant vector SVG download · Specs protected under NDA</span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Physical Sample with 3D Design Modal */}
      {sampleModalOpen && sample3DDesign && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="sample-3d-modal"
          onClick={() => setSampleModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-white text-[#0B0D0E] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0B0D0E] px-5 py-4 text-white">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#DFBD69]">
                  3D STUDIO · PHYSICAL SAMPLE DISPATCH
                </div>
                <h3 className="mt-0.5 font-heading text-base font-bold text-white">
                  Request Physical Sample with This 3D Design
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                aria-label="Close 3D sample modal"
                className="rounded-lg border border-white/15 p-1.5 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* 3D Configuration Snapshot Summary */}
              <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3 text-xs">
                {sample3DDesign.snapshotDataUrl && (
                  <img
                    src={sample3DDesign.snapshotDataUrl}
                    alt="3D Render Preview"
                    className="h-16 w-20 shrink-0 rounded-lg border border-zinc-200 bg-[#0B0D0E] object-contain"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="truncate font-bold text-[#0B0D0E]">
                    {sample3DDesign.modelLabel} · {activeTemplate?.code}
                  </div>
                  <div className="font-mono text-[11px] font-semibold text-[#9A7209]">
                    {dieline.dimensionsLabel}
                  </div>
                  <div className="text-[11px] text-zinc-600">
                    Finish: <strong>{sample3DDesign.finishLabel}</strong> · Base:{' '}
                    <strong>{sample3DDesign.baseColorLabel}</strong>
                    {sample3DDesign.uploadedFile
                      ? ` · Artwork: ${sample3DDesign.uploadedFile.name}`
                      : ''}
                  </div>
                </div>
              </div>

              {confirmedSample ? (
                <div
                  data-testid="sample-3d-confirmed"
                  className="space-y-2 rounded-xl border-2 border-emerald-600 bg-emerald-50 p-4 text-xs text-emerald-950"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <div className="font-heading text-sm font-bold text-[#0B0D0E]">
                        3D Sample Request Logged ({confirmedSample.inquiryCode})
                      </div>
                      <p className="mt-1 leading-relaxed text-zinc-700">
                        Your box structure ({dieline.dimensionsLabel}),{' '}
                        {sample3DDesign.finishLabel} finish spec, and artwork files have been sent
                        to our structural sample room.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handle3DSampleSubmit} className="space-y-3">
                  {sampleError && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      <span>{sampleError}</span>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-700">
                        Work Email
                      </span>
                      <input
                        type="email"
                        data-testid="sample-3d-email"
                        value={sampleEmail}
                        onChange={(e) => setSampleEmail(e.target.value)}
                        placeholder="buyer@yourbrand.com"
                        className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-700">
                        WhatsApp (Optional)
                      </span>
                      <input
                        type="text"
                        data-testid="sample-3d-whatsapp"
                        value={sampleWhatsapp}
                        onChange={(e) => setSampleWhatsapp(e.target.value)}
                        placeholder="+1 310-555-0199"
                        className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                        Brand / Company
                      </span>
                      <input
                        type="text"
                        data-testid="sample-3d-company"
                        value={sampleCompany}
                        onChange={(e) => setSampleCompany(e.target.value)}
                        placeholder="Nocturne Reserve"
                        className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                        Target Production Qty
                      </span>
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={sampleQty}
                        onChange={(e) => setSampleQty(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm tabular-nums text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingSample}
                    data-testid="sample-3d-submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105 disabled:opacity-60"
                  >
                    {submittingSample ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>
                      {submittingSample
                        ? 'Uploading Artwork & Submitting...'
                        : 'Submit Physical Sample Request →'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
