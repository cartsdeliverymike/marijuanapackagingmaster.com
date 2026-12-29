import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Palette, Ruler, Sparkles } from 'lucide-react';
import { PRINT_FINISHES, STRUCTURAL_OPTION_GROUPS } from '../data/finishes';
import { DEFAULT_CAD_TEMPLATES } from '../data/siteSettingsDefaults';
import { StructureId } from '../data/structures';
import { CadDielineTemplate } from '../types/cms';
import { ParametricDielineCanvas } from './ParametricDielineCanvas';

interface PrintFinishesSectionProps {
  cadTemplates?: CadDielineTemplate[];
  showPrintFinishes?: boolean;
  show3DStudio?: boolean;
  showCadDielineLab?: boolean;
  initialCadId?: string;
  isDraftPreview?: boolean;
  onLaunchCustomDieline: (recommendedId: StructureId) => void;
}

export const PrintFinishesSection: React.FC<PrintFinishesSectionProps> = ({
  cadTemplates,
  showPrintFinishes = true,
  show3DStudio = true,
  showCadDielineLab = true,
  initialCadId,
  isDraftPreview = false,
  onLaunchCustomDieline,
}) => {
  const activeTemplates = Array.isArray(cadTemplates) ? cadTemplates : DEFAULT_CAD_TEMPLATES;
  const [activeFinishId, setActiveFinishId] = useState<string>(PRINT_FINISHES[0].id);
  const [selectedOptions, setSelectedOptions] = useState<{
    baseFormat: string;
    insertType: string;
    closureFinish: string;
  }>({
    baseFormat: 'tuck-carton',
    insertType: 'molded-pulp',
    closureFinish: 'foil-uv',
  });

  const activeFinish =
    PRINT_FINISHES.find((f) => f.id === activeFinishId) ?? PRINT_FINISHES[0];

  const baseOption = STRUCTURAL_OPTION_GROUPS[0].options.find(
    (o) => o.id === selectedOptions.baseFormat
  );
  const insertOption = STRUCTURAL_OPTION_GROUPS[1].options.find(
    (o) => o.id === selectedOptions.insertType
  );
  const closureOption = STRUCTURAL_OPTION_GROUPS[2].options.find(
    (o) => o.id === selectedOptions.closureFinish
  );

  const recommendedStructureId: StructureId =
    baseOption?.recommendedStructureId ?? 'folding-carton';

  if (!showPrintFinishes && !show3DStudio && !showCadDielineLab) return null;

  return (
    <section
      id="print-finishes"
      className="luxury-paper-bg border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {showPrintFinishes && (
          <>
            {/* Part 1: Print & Specialty Finishes Showcase */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
              <Palette className="h-3.5 w-3.5" /> PRINT &amp; SPECIALTY FINISHES
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D] sm:text-4xl">
              Tactile Luxury Print &amp; Sustainable Substrates
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4F55] sm:text-base">
              Elevate folding cartons, rigid gift boxes, and certified tubes with inline hot foil
              stamping, 3D Spot UV relief, multi-level embossing, and PFAS-free hemp fiber boards.
            </p>
          </div>
          <span className="text-xs font-medium text-[#4A4F55]">
            Click any macro finish card to inspect press specs
          </span>
        </div>

        {/* 4 Macro Finish Cards */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRINT_FINISHES.map((fin) => {
            const isSelected = fin.id === activeFinish.id;
            return (
              <button
                key={fin.id}
                type="button"
                onClick={() => setActiveFinishId(fin.id)}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-[#FCFBF7] text-left transition-all ${
                  isSelected
                    ? 'border-[#C5A059] shadow-paper ring-2 ring-[#C5A059]/40'
                    : 'border-[#DDD6C7] hover:border-[#C5A059]'
                }`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#E6E0D4] bg-[#0F241D] p-1.5">
                  <div
                    aria-hidden="true"
                    className="product-gold-glow pointer-events-none absolute inset-0 opacity-85"
                  />
                  <div className="relative h-full w-full overflow-hidden rounded-xl">
                    <img
                      src={fin.imageUrl}
                      alt={fin.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <span className="absolute left-3.5 top-3.5 rounded-full border border-[#C5A059]/45 bg-[#0F241D]/90 px-2.5 py-1 text-[10.5px] font-bold tracking-wide text-[#DFC27C] backdrop-blur-sm">
                    {fin.code}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="text-[11px] font-semibold text-[#9E7B34]">
                      {fin.tagline}
                    </div>
                    <h3 className="mt-1 font-heading text-base font-bold tracking-[-0.02em] text-[#0F241D]">
                      {fin.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4A4F55]">
                      {fin.description}
                    </p>
                  </div>
                  <div className="mt-3 border-t border-[#E6E0D4] pt-2.5 text-[11px] font-semibold tabular-nums text-[#9E7B34]">
                    {fin.toleranceOrSpec}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Finish Press Spec Strip (Deep Botanical Forest Contrast Bar) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C5A059]/40 bg-[#0F241D] px-5 py-3.5 text-xs text-white shadow-sm">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="font-semibold text-white">
              <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-[#C5A059]" />
              {activeFinish.name}
            </span>
            <span className="text-[#E6E2D8]">
              <strong className="text-white">Substrates:</strong> {activeFinish.compatibleBoards}
            </span>
            <span className="text-[#E6E2D8]">
              <strong className="text-white">Recommended For:</strong> {activeFinish.bestFor}
            </span>
          </div>
          <span className="text-xs font-semibold text-[#DFC27C]">
            PFAS-Free Soy &amp; Water Inks
          </span>
        </div>

        {/* Part 2: Custom Structural Design & Insert Studio */}
          </>
        )}

        <div
          className={`${showPrintFinishes ? 'mt-12' : 'mt-0'} rounded-2xl border border-[#C5A059]/45 bg-[#FCFBF7] p-6 text-[#1C1E21] shadow-paper lg:p-8`}
        >
          {showPrintFinishes && (
            <>
              <div className="flex flex-col justify-between gap-4 border-b border-[#E6E0D4] pb-5 md:flex-row md:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
                <Ruler className="h-3.5 w-3.5" /> CUSTOM STRUCTURAL DESIGN STUDIO
              </span>
              <h3 className="mt-1 font-heading text-2xl font-bold tracking-[-0.02em] text-[#0F241D]">
                Configure Structure, Eco Cradle &amp; Surface Spec
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onLaunchCustomDieline(recommendedStructureId)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-5 py-3 text-xs font-bold text-[#0F241D] shadow-gold transition hover:brightness-105"
            >
              <span>Generate Free Custom CAD Dieline</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {STRUCTURAL_OPTION_GROUPS.map((group) => (
              <div key={group.key} className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#9E7B34]">
                  Step {group.step} · {group.title}
                </div>
                <div className="space-y-2">
                  {group.options.map((opt) => {
                    const isPicked = selectedOptions[group.key] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSelectedOptions((prev) => ({ ...prev, [group.key]: opt.id }))
                        }
                        className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                          isPicked
                            ? 'border-[#0F241D] bg-[#0F241D] text-white shadow-sm'
                            : 'border-[#DDD6C7] bg-[#F5F2EB] text-[#1C1E21] hover:border-[#C5A059]'
                        }`}
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isPicked ? 'text-[#C5A059]' : 'text-[#8C877C]'
                          }`}
                        />
                        <div>
                          <div
                            className={`text-xs font-bold ${
                              isPicked ? 'text-white' : 'text-[#0F241D]'
                            }`}
                          >
                            {opt.label}
                          </div>
                          <div
                            className={`mt-0.5 text-[11px] leading-snug ${
                              isPicked ? 'text-[#E6E2D8]' : 'text-[#4A4F55]'
                            }`}
                          >
                            {opt.detail}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Configured Summary Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C5A059]/40 bg-[#0F241D] px-4 py-3 text-xs text-white">
            <div className="text-[#E6E2D8]">
              <span className="font-semibold text-[#C5A059]">Active Spec:</span> {baseOption?.label} +{' '}
              {insertOption?.label} + {closureOption?.label}
            </div>
            <span className="font-semibold tabular-nums text-[#DFC27C]">
              Free ±0.12 mm CAD Dieline Ready
            </span>
          </div>
            </>
          )}

          {/* Live Interactive Parametric SVG Dieline Canvas + 3D Packaging Studio */}
          {(show3DStudio || showCadDielineLab) && (
            <ParametricDielineCanvas
              cadTemplates={activeTemplates}
              show3DStudio={show3DStudio}
              showCadDielineLab={showCadDielineLab}
              initialCadId={initialCadId}
              isDraftPreview={isDraftPreview}
              onOpenFullQuote={onLaunchCustomDieline}
            />
          )}
        </div>
      </div>
    </section>
  );
};
