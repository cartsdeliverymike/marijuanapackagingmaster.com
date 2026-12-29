import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileText,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  PackageCheck,
  Ruler,
  Send,
  X,
} from 'lucide-react';
import { PersonaType } from '../data/personas';
import { StructureId, StructureSpec, STRUCTURES } from '../data/structures';
import { submitInquiry, uploadPublicInquiryArtwork } from '../lib/api';
import { formatFileSize, UniversalDropzone } from './UniversalDropzone';
import { CadDielineTemplate, ContactSettings, InquiryRecord } from '../types/cms';
import {
  DielineConfig,
  estimateUnitPrice,
  generateDielineSvgMarkup,
  resolveCadTemplate,
  triggerTextDownload,
} from '../utils/dielineSvg';
import { generateMutualNdaText } from '../utils/ndaGenerator';
import { RoiSnapshot } from './RoiCalculator';

interface ConversionDrawerProps {
  products?: StructureSpec[];
  cadTemplates?: CadDielineTemplate[];
  contactSettings?: ContactSettings;
  inquirySource?: string;
  isOpen: boolean;
  initialStep: 1 | 2 | 3;
  initialSampleKit: boolean;
  selectedStructure: StructureId;
  persona: PersonaType;
  roiSnapshot: RoiSnapshot | null;
  onClose: () => void;
  onSelectStructure: (id: StructureId) => void;
}

export const ConversionDrawer: React.FC<ConversionDrawerProps> = ({
  products = STRUCTURES,
  cadTemplates,
  contactSettings,
  inquirySource = 'conversion_drawer',
  isOpen,
  initialStep,
  initialSampleKit,
  selectedStructure,
  persona,
  roiSnapshot,
  onClose,
  onSelectStructure,
}) => {
  const whatsappDigits =
    (contactSettings?.whatsappNumber || '13105550199').replace(/[^\d]/g, '') || '13105550199';
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [boardStock, setBoardStock] = useState<DielineConfig['boardStock']>('400gsm-sbs');
  const [barrierType, setBarrierType] = useState<DielineConfig['barrierType']>('evoh-pla');
  const [quantity, setQuantity] = useState<number>(10000);

  const catalog = products.length > 0 ? products : STRUCTURES;
  const activeStructure = catalog.find((s) => s.id === selectedStructure) ?? catalog[0];

  const [widthOrDia, setWidthOrDia] = useState<number>(activeStructure.defaultDims.widthOrDia);
  const [depth, setDepth] = useState<number>(activeStructure.defaultDims.depth);
  const [height, setHeight] = useState<number>(activeStructure.defaultDims.height);

  // Step 2: Sample Kit + Contact + Automated NDA
  const [includeSampleKit, setIncludeSampleKit] = useState<boolean>(initialSampleKit);
  const [includeDielineBundle, setIncludeDielineBundle] = useState<boolean>(true);
  const [contactName, setContactName] = useState<string>('');
  const [companyName, setCompanyName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [shippingCity, setShippingCity] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentSize, setAttachmentSize] = useState<number | null>(null);
  const [attachmentUploading, setAttachmentUploading] = useState<boolean>(false);
  const [attachmentProgress, setAttachmentProgress] = useState<number | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [ndaChecked, setNdaChecked] = useState<boolean>(false);
  const [ndaDownloaded, setNdaDownloaded] = useState<boolean>(false);

  // Step 3: Backend Submission + Confirmation
  const [copiedPayload, setCopiedPayload] = useState<boolean>(false);
  const [submittingBrief, setSubmittingBrief] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedRecord, setConfirmedRecord] = useState<InquiryRecord | null>(null);
  const [emailStatusMsg, setEmailStatusMsg] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setStep(initialStep);
      setIncludeSampleKit(initialSampleKit);
      setSubmitError(null);
      setConfirmedRecord(null);
      setAttachmentError(null);
    }
  }, [isOpen, initialStep, initialSampleKit]);

  const handleAttachmentSelected = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setAttachmentError(null);
    setAttachmentUploading(true);
    setAttachmentProgress(0);
    setAttachmentName(file.name);
    setAttachmentSize(file.size);
    try {
      const uploaded = await uploadPublicInquiryArtwork(file, file.name, (pct) => {
        setAttachmentProgress(pct);
      });
      setAttachmentUrl(uploaded.url);
      setAttachmentName(uploaded.fileName || file.name);
      setAttachmentSize(uploaded.sizeBytes || file.size);
    } catch (err) {
      setAttachmentUrl('');
      setAttachmentError(err instanceof Error ? err.message : 'Failed to upload attachment.');
    } finally {
      setAttachmentUploading(false);
      setAttachmentProgress(null);
    }
  };

  useEffect(() => {
    const st = catalog.find((s) => s.id === selectedStructure);
    if (st) {
      setWidthOrDia(st.defaultDims.widthOrDia);
      setDepth(st.defaultDims.depth);
      setHeight(st.defaultDims.height);
      if (roiSnapshot) {
        setQuantity(roiSnapshot.annualVolume);
      }
    }
  }, [selectedStructure, roiSnapshot, catalog]);

  const dielineCfg: DielineConfig = useMemo(
    () => ({
      structureId: selectedStructure,
      cadTemplate: activeStructure.cadTemplate,
      cadTemplates,
      titleOverride: `${activeStructure.sku} ${activeStructure.name.toUpperCase()}`,
      widthOrDia,
      depth,
      height,
      boardStock,
      barrierType,
      quantity,
    }),
    [
      selectedStructure,
      activeStructure.cadTemplate,
      cadTemplates,
      activeStructure.sku,
      activeStructure.name,
      widthOrDia,
      depth,
      height,
      boardStock,
      barrierType,
      quantity,
    ]
  );

  const pricing = useMemo(() => estimateUnitPrice(dielineCfg), [dielineCfg]);
  const svgMarkup = useMemo(() => generateDielineSvgMarkup(dielineCfg), [dielineCfg]);

  const resolvedTpl = resolveCadTemplate(
    selectedStructure,
    activeStructure.cadTemplate,
    cadTemplates
  );
  const matchedCadTemplate = useMemo(
    () =>
      cadTemplates?.find(
        (t) =>
          t.id === (activeStructure.cadTemplate || selectedStructure) ||
          t.svgRendererKey === resolvedTpl
      ),
    [cadTemplates, activeStructure.cadTemplate, selectedStructure, resolvedTpl]
  );
  const dimensionsLabel =
    resolvedTpl === 'tube'
      ? `OD ${widthOrDia}mm × H ${height}mm (Bore ${depth}mm)`
      : `${widthOrDia} × ${depth} × ${height} mm`;

  const handleNdaToggle = (checked: boolean) => {
    setNdaChecked(checked);
    if (checked) {
      const ndaText = generateMutualNdaText({
        companyName,
        contactName,
        email,
        sku: activeStructure.sku,
        dimensionsLabel,
      });
      triggerTextDownload(
        `MPM-Mutual-NDA-${(companyName || 'Client').replace(/[^a-z0-9]/gi, '_')}.txt`,
        ndaText,
        'text/plain;charset=utf-8'
      );
      setNdaDownloaded(true);
    }
  };

  const handleDownloadSvgDieline = () => {
    triggerTextDownload(
      `${activeStructure.sku}-${widthOrDia}x${depth}x${height}mm-dieline.svg`,
      svgMarkup,
      'image/svg+xml;charset=utf-8'
    );
  };

  const quoteSummaryText = useMemo(() => {
    const lines = [
      `[MARIJUANA PACKAGING MASTER // ENGINEERING QUOTE]`,
      `Persona: ${persona === 'brand' ? 'Brand Owner' : 'Wholesale Distributor'}`,
      `Structure: ${activeStructure.sku} (${activeStructure.name})`,
      `CAD Dimensions: ${dimensionsLabel}`,
      `Stock / Barrier: ${boardStock} / ${barrierType}`,
      `Target Volume: ${quantity.toLocaleString()} units (Est. $${pricing.unitPrice.toFixed(3)}/unit)`,
      `Deliverables: ${includeDielineBundle ? 'CAD Dielines (SVG/DXF)' : ''}${
        includeDielineBundle && includeSampleKit ? ' + ' : ''
      }${includeSampleKit ? 'Physical CR Sample Kit' : ''}`,
      `Mutual NDA: ${ndaChecked ? 'Executed & Downloaded' : 'Standard Inquiry'}`,
      roiSnapshot
        ? `Attached ROI Model: $${roiSnapshot.totalAnnualSavingsUsd.toLocaleString()}/yr savings (${roiSnapshot.palletMultiplier}x pallet density)`
        : null,
      companyName ? `Company: ${companyName} (${contactName || 'N/A'})` : null,
      email ? `Email: ${email}` : null,
      phone ? `Phone / WhatsApp: ${phone}` : null,
      shippingCity ? `Ship To: ${shippingCity}` : null,
      notes ? `Project Notes: ${notes}` : null,
    ].filter(Boolean);
    return lines.join('\n');
  }, [
    persona,
    activeStructure,
    dimensionsLabel,
    boardStock,
    barrierType,
    quantity,
    pricing.unitPrice,
    includeDielineBundle,
    includeSampleKit,
    ndaChecked,
    roiSnapshot,
    companyName,
    contactName,
    email,
    phone,
    shippingCity,
    notes,
  ]);

  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(quoteSummaryText)}`;

  const handleSubmitInquiry = async () => {
    setSubmitError(null);
    if (!contactName.trim() || !email.trim() || !email.includes('@')) {
      setSubmitError('Please provide your Contact Name and a valid Work Email in Step 2.');
      setStep(2);
      return;
    }

    setSubmittingBrief(true);
    try {
      const res = await submitInquiry({
        source: inquirySource,
        persona,
        structureId: activeStructure.id,
        sku: activeStructure.sku,
        productName: activeStructure.name,
        dimensionsLabel,
        dimensionsJson: { widthOrDia, depth, height },
        boardStock,
        barrierType,
        quantity,
        estimatedUnitPrice: pricing.unitPrice,
        toolingFee: pricing.toolingFee,
        tierLabel: pricing.tierLabel,
        includeDielineBundle,
        includeSampleKit,
        ndaExecuted: ndaChecked,
        roiSnapshot,
        contactName: contactName.trim(),
        companyName: companyName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        shippingCity: shippingCity.trim(),
        notes: notes.trim(),
        artworkImageUrl: attachmentUrl || undefined,
        artworkFileName: attachmentName || undefined,
      });
      setConfirmedRecord(res.inquiry);
      if (res.emailDispatch.status === 'sent') {
        setEmailStatusMsg(`Dispatched via Resend to ${res.emailDispatch.recipient}`);
      } else if (res.emailDispatch.status === 'simulated_local') {
        setEmailStatusMsg(
          `Saved & staged in /admin email preview (add RESEND_API_KEY in .env to deliver live mail to ${res.emailDispatch.recipient})`
        );
      } else {
        setEmailStatusMsg(
          `Lead saved to database (email notice: ${res.emailDispatch.error || 'check Resend key'})`
        );
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit inquiry.');
    } finally {
      setSubmittingBrief(false);
    }
  };

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(quoteSummaryText);
      setCopiedPayload(true);
      setTimeout(() => setCopiedPayload(false), 2500);
    } catch {
      triggerTextDownload(`${activeStructure.sku}-quote-brief.txt`, quoteSummaryText, 'text/plain');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      id="conversion-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-obsidian/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Engineering CAD Dieline and Quote Drawer"
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-hemp text-obsidian shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-obsidian/20 bg-obsidian px-6 py-4 text-hemp">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tabular-nums text-cad">
              <span>CONVERSION &amp; CAD DESK</span>
              <span>· Step {step} of 3</span>
            </div>
            <h2 className="mt-0.5 font-heading text-lg font-bold tracking-[-0.02em]">
              {step === 1 && 'Live Parametric CAD Dieline Estimator'}
              {step === 2 && 'Sample Kit Dispatch & Automated NDA'}
              {step === 3 && 'Submit Inquiry & Instant Quote Handoff'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close engineering drawer"
            className="rounded-lg border border-obsidian-muted p-2 text-hemp/75 transition hover:bg-obsidian-light hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Indicator Bar */}
        <div className="grid grid-cols-3 border-b border-hemp-border bg-hemp-dark">
          {[
            { num: 1 as const, label: '1. CAD Estimator' },
            { num: 2 as const, label: '2. Sample & NDA' },
            { num: 3 as const, label: '3. WhatsApp Handoff' },
          ].map((s) => {
            const isStepActive = step === s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`border-b-2 py-2.5 text-xs font-semibold transition ${
                  isStepActive
                    ? 'border-cad bg-white text-obsidian'
                    : 'border-transparent bg-hemp-dark text-obsidian/65 hover:text-obsidian'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 && (
            <div className="space-y-5">
              {/* Structure Tabs (All 6 Retail, Rigid & CR Lines) */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-obsidian/65">
                  Select Packaging Architecture (Retail, Rigid &amp; CR)
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {catalog.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStructure(st.id)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selectedStructure === st.id
                          ? 'border-obsidian bg-obsidian text-hemp'
                          : 'border-hemp-border bg-white text-obsidian hover:border-obsidian/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-semibold tabular-nums text-cad">
                        <span>{st.sku}</span>
                        <span className="opacity-80">
                          {st.category === 'cr' ? 'CR' : 'RETAIL'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-bold leading-tight">{st.shortName}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live SVG CAD Blueprint Preview */}
              <div className="overflow-hidden rounded-xl border border-obsidian/20 bg-obsidian">
                <div className="flex items-center justify-between border-b border-obsidian-muted px-3.5 py-2 text-xs text-hemp/80">
                  <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-cad">
                    <Ruler className="h-3.5 w-3.5" /> Live CAD Preview ({dimensionsLabel})
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadSvgDieline}
                    className="inline-flex items-center gap-1 rounded bg-cad/20 px-2 py-0.5 text-[11px] font-semibold text-cad hover:bg-cad hover:text-obsidian"
                  >
                    <Download className="h-3 w-3" /> SVG
                  </button>
                </div>
                <div
                  className="w-full"
                  dangerouslySetInnerHTML={{ __html: svgMarkup }}
                />
              </div>

              {/* Dimension Sliders */}
              <div className="grid gap-4 rounded-xl border border-hemp-border bg-white p-4 sm:grid-cols-3">
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-obsidian/70">
                      {activeStructure.dimConstraints.widthOrDiaLabel.split(' ')[0]}
                    </span>
                    <span className="font-bold tabular-nums text-obsidian">{widthOrDia} mm</span>
                  </div>
                  <input
                    type="range"
                    min={activeStructure.dimConstraints.widthOrDiaMin}
                    max={activeStructure.dimConstraints.widthOrDiaMax}
                    value={widthOrDia}
                    onChange={(e) => setWidthOrDia(Number(e.target.value))}
                    className="cad-slider mt-2 w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-obsidian/70">
                      {activeStructure.dimConstraints.depthLabel.split(' ')[0]}
                    </span>
                    <span className="font-bold tabular-nums text-obsidian">{depth} mm</span>
                  </div>
                  <input
                    type="range"
                    min={activeStructure.dimConstraints.depthMin}
                    max={activeStructure.dimConstraints.depthMax}
                    value={depth}
                    onChange={(e) => setDepth(Number(e.target.value))}
                    className="cad-slider mt-2 w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-obsidian/70">Height</span>
                    <span className="font-bold tabular-nums text-obsidian">{height} mm</span>
                  </div>
                  <input
                    type="range"
                    min={activeStructure.dimConstraints.heightMin}
                    max={activeStructure.dimConstraints.heightMax}
                    value={height}
                    onChange={(e) => setHeight(Number(e.target.value))}
                    className="cad-slider mt-2 w-full"
                  />
                </div>
              </div>

              {/* Substrate, Barrier & Volume Tier */}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Paperboard Stock
                  </span>
                  <select
                    value={boardStock}
                    onChange={(e) =>
                      setBoardStock(e.target.value as DielineConfig['boardStock'])
                    }
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-white px-2.5 py-2 text-xs text-obsidian"
                  >
                    <option value="350gsm-hemp">350gsm Unbleached Hemp</option>
                    <option value="400gsm-sbs">400gsm FSC SBS Board</option>
                    <option value="1200gsm-rigid">1200gsm Rigid Greyboard</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Terpene Barrier
                  </span>
                  <select
                    value={barrierType}
                    onChange={(e) =>
                      setBarrierType(e.target.value as DielineConfig['barrierType'])
                    }
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-white px-2.5 py-2 text-xs text-obsidian"
                  >
                    <option value="evoh-pla">EVOH/PLA Bio-Liner</option>
                    <option value="aqueous-pfas-free">Aqueous PFAS-Free</option>
                    <option value="metallized-cellulose">Metallized Cellulose</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Order Quantity
                  </span>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-white px-2.5 py-2 text-xs tabular-nums text-obsidian"
                  >
                    <option value={500}>500 units</option>
                    <option value={1000}>1,000 units</option>
                    <option value={5000}>5,000 units</option>
                    <option value={10000}>10,000 units</option>
                    <option value={50000}>50,000 units</option>
                    <option value={250000}>250,000+ units</option>
                  </select>
                </label>
              </div>

              {/* Live Estimator Readout */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cad/40 bg-obsidian p-4 text-hemp">
                <div>
                  <div className="text-[11px] font-semibold text-cad">{pricing.tierLabel}</div>
                  <div className="font-heading text-2xl font-bold tabular-nums tracking-[-0.02em] text-white">
                    ${pricing.unitPrice.toFixed(3)}{' '}
                    <span className="text-xs font-normal text-hemp/65">/ unit est.</span>
                  </div>
                </div>
                <div className="text-right text-xs tabular-nums">
                  <div className="text-hemp/75">
                    Die Tooling:{' '}
                    <strong className="text-emerald-400">
                      {pricing.toolingFee === 0 ? 'WAIVED ($0)' : `$${pricing.toolingFee}`}
                    </strong>
                  </div>
                  <div className="text-hemp/65">Lead Time: {activeStructure.leadTimeDays}</div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              {/* Deliverable Toggles */}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-hemp-border bg-white p-4 hover:border-obsidian/40">
                  <input
                    type="checkbox"
                    checked={includeDielineBundle}
                    onChange={(e) => setIncludeDielineBundle(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-obsidian"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-obsidian">
                      <FileText className="h-4 w-4 text-cad" /> Free CAD Dielines
                    </div>
                    <p className="mt-1 text-xs text-obsidian/70">
                      Parametric .SVG, .DXF, and Adobe Illustrator layers with state warning zones.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-hemp-border bg-white p-4 hover:border-obsidian/40">
                  <input
                    type="checkbox"
                    checked={includeSampleKit}
                    onChange={(e) => setIncludeSampleKit(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-obsidian"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-obsidian">
                      <PackageCheck className="h-4 w-4 text-emerald-600" /> Physical Sample Kit
                    </div>
                    <p className="mt-1 text-xs text-obsidian/70">
                      Includes Folding Cartons, Rigid Boxes, Foil/UV Swatches &amp; CR Sample Lines.
                    </p>
                  </div>
                </label>
              </div>

              {submitError && step === 2 && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-medium text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Contact Fields */}
              <div className="grid gap-4 rounded-xl border border-hemp-border bg-white p-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Contact Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-hemp/50 px-3 py-2 text-sm text-obsidian focus:border-cad focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Brand / Distributor Entity
                  </span>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Emerald Reserve Botanicals"
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-hemp/50 px-3 py-2 text-sm text-obsidian focus:border-cad focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Work Email *
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ops@emeraldreserve.com"
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-hemp/50 px-3 py-2 text-sm text-obsidian focus:border-cad focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Phone / WhatsApp
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 310-555-0148"
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-hemp/50 px-3 py-2 text-sm tabular-nums text-obsidian focus:border-cad focus:outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Shipping Destination (State / Country)
                  </span>
                  <input
                    type="text"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    placeholder="Los Angeles, CA / Berlin, DE"
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-hemp/50 px-3 py-2 text-sm text-obsidian focus:border-cad focus:outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Custom Finishes / Insert / Compliance Notes
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Champagne gold hot foil, 3D Spot UV, bagasse pulp insert for 1g cart..."
                    className="mt-1 w-full rounded-lg border border-hemp-border bg-hemp/50 px-3 py-2 text-sm text-obsidian focus:border-cad focus:outline-none"
                  />
                </label>

                <div className="sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-obsidian/65">
                    Reference Artwork / CAD Drawing Attachment (Optional)
                  </span>
                  <div className="mt-1.5">
                    <UniversalDropzone
                      testId="inquiry-attachment-dropzone"
                      inputTestId="inquiry-attachment-input"
                      variant="light"
                      lang="en"
                      compact
                      accept=".png,.jpg,.jpeg,.webp,.svg,.pdf,.ai,image/png,image/jpeg,image/webp,image/svg+xml,application/pdf,application/postscript"
                      validateFile={(file) => {
                        const isDoc = /\.(pdf|ai)$/i.test(file.name) || file.type === 'application/pdf';
                        const limit = isDoc ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
                        if (file.size > limit) {
                          return `File "${file.name}" (${formatFileSize(file.size)}) exceeds ${isDoc ? '25 MB CAD/PDF' : '8 MB image'} limit.`;
                        }
                        return null;
                      }}
                      uploading={attachmentUploading}
                      progress={attachmentProgress}
                      activeFileName={attachmentName || null}
                      activeFileSizeBytes={attachmentSize}
                      error={attachmentError}
                      title="Drag & drop CAD drawing or artwork, click to browse, or Ctrl+V screenshot"
                      subtitle="PNG, JPG, WEBP, SVG (max 8 MB) · PDF, AI (max 25 MB)"
                      onFilesSelected={handleAttachmentSelected}
                    />
                  </div>
                  {attachmentUrl && (
                    <div
                      data-testid="inquiry-attachment-uploaded"
                      className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {/\.(png|jpe?g|webp|svg)$/i.test(attachmentName || attachmentUrl) ? (
                          <img
                            src={attachmentUrl}
                            alt={attachmentName || 'Uploaded artwork'}
                            className="h-8 w-8 shrink-0 rounded border border-emerald-200 bg-white object-cover"
                          />
                        ) : (
                          <FileText className="h-5 w-5 shrink-0 text-emerald-700" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{attachmentName}</div>
                          {attachmentSize ? (
                            <div className="text-[10.5px] text-emerald-700">
                              {formatFileSize(attachmentSize)} · Attached to engineering brief
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachmentUrl('');
                          setAttachmentName('');
                          setAttachmentSize(null);
                          setAttachmentError(null);
                        }}
                        className="rounded px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Automated NDA Download Checkbox */}
              <div className="rounded-xl border border-obsidian/20 bg-obsidian p-4 text-hemp">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={ndaChecked}
                    onChange={(e) => handleNdaToggle(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-cad"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                        <Lock className="h-4 w-4 text-cad" /> Automated Mutual NDA Execution &amp;
                        Download
                      </span>
                      {ndaDownloaded && (
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-400">
                          NDA DOWNLOADED
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-hemp/75">
                      Check to instantly generate and download a counter-signed Mutual NDA covering
                      your artwork, terpene formulations, and custom CPSC tooling specs.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="rounded-xl border border-obsidian/20 bg-obsidian p-5 text-hemp">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-cad">
                    Structured Engineering Brief
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPayload}
                    className="inline-flex items-center gap-1.5 rounded-md border border-obsidian-muted bg-obsidian-light px-2.5 py-1 text-xs font-medium text-hemp hover:border-cad"
                  >
                    {copiedPayload ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-cad" /> Copy Payload
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-3 whitespace-pre-wrap rounded-lg border border-obsidian-muted bg-black/30 p-3.5 text-xs leading-relaxed tabular-nums text-hemp/90">
                  {quoteSummaryText}
                </div>
              </div>

              {/* Instant Backend Submission + WhatsApp Quote Handoff */}
              <div className="rounded-xl border border-[#D4AF37]/30 bg-[#0B0D0E] p-5 text-white">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-6 w-6 shrink-0 text-[#DFBD69]" />
                  <div className="flex-1">
                    <h3 className="font-heading text-base font-bold tracking-[-0.02em] text-white">
                      Submit Inquiry to Factory Desk &amp; Dispatch Spec Email
                    </h3>
                    <p className="mt-1 text-xs text-zinc-300">
                      Logs your complete CAD dimensions, board/finish specs, NDA status, and sample
                      kit request directly to our engineering portal &amp; notifies our team.
                    </p>
                    {submitError && (
                      <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 p-2.5 text-xs font-medium text-rose-200">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{submitError}</span>
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={submittingBrief || attachmentUploading}
                        onClick={handleSubmitInquiry}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105 disabled:opacity-60"
                      >
                        {submittingBrief ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#0B0D0E]" />
                        ) : (
                          <Send className="h-4 w-4 text-[#0B0D0E]" />
                        )}
                        <span>
                          {submittingBrief
                            ? 'Dispatching Spec & Saving...'
                            : 'Submit Inquiry & Dispatch Spec Email →'}
                        </span>
                      </button>

                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#16191D] px-4 py-3 text-xs font-bold text-[#DFBD69] transition hover:border-[#DFBD69] hover:text-white"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>WhatsApp Quote →</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {confirmedRecord && (
                <div className="space-y-3 rounded-xl border-2 border-emerald-600 bg-white p-4 text-xs text-obsidian shadow-sm">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="font-heading text-sm tabular-nums text-obsidian">
                          Inquiry Confirmed · {confirmedRecord.inquiryCode}
                        </strong>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-emerald-800">
                          {confirmedRecord.sku}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-obsidian/75">
                        <span className="inline-flex items-center gap-1">
                          <Database className="h-3.5 w-3.5 text-cad" /> Saved to Backend Database
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-emerald-600" /> {emailStatusMsg}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadSvgDieline}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-obsidian px-3 py-1.5 text-xs font-bold text-cad hover:bg-obsidian-light"
                        >
                          <Download className="h-3.5 w-3.5" /> Download SVG Dieline
                        </button>
                        {matchedCadTemplate?.dielineFileUrl && (
                          <a
                            href={matchedCadTemplate.dielineFileUrl}
                            download={
                              matchedCadTemplate.dielineFileName ||
                              `${matchedCadTemplate.code || matchedCadTemplate.id}.pdf`
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-obsidian bg-[#FDF9EC] px-3 py-1.5 text-xs font-bold text-obsidian hover:bg-[#DFBD69]"
                          >
                            <Download className="h-3.5 w-3.5" /> Download Master .PDF / .AI
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Step Navigation */}
        <div className="flex items-center justify-between border-t border-hemp-border bg-white px-6 py-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
            className="rounded-lg border border-hemp-border px-4 py-2 text-xs font-semibold text-obsidian disabled:opacity-40 hover:bg-hemp-dark"
          >
            ← Previous
          </button>

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))}
                className="rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105"
              >
                Continue to Step {step + 1} →
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-obsidian px-5 py-2.5 font-sans text-xs font-bold text-hemp transition hover:bg-obsidian-light"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
