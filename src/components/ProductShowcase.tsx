import React, { useRef, useState } from 'react';
import { Award, Eye, Film, Layers, Play, Ruler, ShieldCheck } from 'lucide-react';
import { ProductCategory, StructureId, StructureSpec, STRUCTURES } from '../data/structures';

interface ProductShowcaseProps {
  products?: StructureSpec[];
  selectedStructure: StructureId;
  showRetailRigid?: boolean;
  showCrSection?: boolean;
  isDraftPreview?: boolean;
  onInspectProduct: (id: StructureId) => void;
  onOpenCadForProduct: (id: StructureId) => void;
}

export const ProductShowcase: React.FC<ProductShowcaseProps> = ({
  products = STRUCTURES,
  selectedStructure,
  showRetailRigid = true,
  showCrSection = true,
  isDraftPreview = false,
  onInspectProduct,
  onOpenCadForProduct,
}) => {
  const [filter, setFilter] = useState<'all' | ProductCategory>('all');

  if (!showRetailRigid && !showCrSection) return null;

  const retailRigidList = showRetailRigid
    ? products.filter((s) => s.category === 'retail-rigid')
    : [];
  const crList = showCrSection ? products.filter((s) => s.category === 'cr') : [];
  const totalVisibleLines = retailRigidList.length + crList.length;
  const effectiveFilter: 'all' | ProductCategory =
    (filter === 'retail-rigid' && !showRetailRigid) || (filter === 'cr' && !showCrSection)
      ? 'all'
      : filter;

  return (
    <section
      id="products"
      className="luxury-paper-bg border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Category Filter Switcher */}
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
              ONE-STOP PACKAGING ARCHITECTURE
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D] sm:text-4xl">
              Custom Retail Boxes &amp; Certified CR Systems
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4F55] sm:text-base">
              Run high-volume custom folding cartons, luxury rigid gift sets, and certified
              child-resistant containers from one integrated plant. Hover any studio card for a
              10-second craft reel.
            </p>
          </div>

          {showRetailRigid && showCrSection && (
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `All ${totalVisibleLines} Lines` },
                { id: 'retail-rigid', label: `Retail & Rigid Boxes (${retailRigidList.length})` },
                { id: 'cr', label: `Certified CR (${crList.length})` },
              ].map((tab) => {
                const active = effectiveFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id as 'all' | ProductCategory)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold tabular-nums transition ${
                      active
                        ? 'border-[#0F241D] bg-[#0F241D] text-[#DFC27C] shadow-sm'
                        : 'border-[#D8D1C2] bg-[#FCFBF7] text-[#1C1E21] hover:border-[#C5A059] hover:text-[#0F241D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Track 1: Standard Custom Retail & Rigid Boxes */}
        {showRetailRigid && (effectiveFilter === 'all' || effectiveFilter === 'retail-rigid') && (
          <div id="retail-rigid" className="mt-12 scroll-mt-24">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#D8D1C2] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C5A059]/45 bg-[#0F241D] text-[#DFC27C]">
                  <Layers className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-heading text-xl font-bold tracking-[-0.02em] text-[#0F241D]">
                    Standard Custom Retail &amp; Rigid Boxes
                  </h3>
                  <p className="text-xs text-[#4A4F55]">
                    Tuck-End Folding Cartons · Two-Piece Rigid Gift Boxes · Countertop POP Displays
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D1C2] bg-[#FCFBF7] px-3 py-1 text-[11px] font-semibold text-[#1C1E21]">
                <Film className="h-3 w-3 text-[#C5A059]" /> Hover for 10s Print &amp; Box Demo
              </span>
            </div>

            <div className="grid gap-7 md:grid-cols-3">
              {retailRigidList.map((spec) => (
                <ProductCard
                  key={spec.id}
                  spec={spec}
                  isHighlighted={spec.id === selectedStructure}
                  isDraftPreview={isDraftPreview}
                  onInspect={() => onInspectProduct(spec.id)}
                  onOpenCad={() => onOpenCadForProduct(spec.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Track 2: Certified CR Packaging */}
        {showCrSection && (effectiveFilter === 'all' || effectiveFilter === 'cr') && (
          <div id="cr-packaging" className="mt-14 scroll-mt-24">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#D8D1C2] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#C5A059]/45 bg-[#0F241D] text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-heading text-xl font-bold tracking-[-0.02em] text-[#0F241D]">
                    Certified CR Packaging
                  </h3>
                  <p className="text-xs text-[#4A4F55]">
                    CPSC 16 CFR 1700.20 · ASTM D3475 · ISO 8317 Patented Fiber Lock Systems
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A059]/40 bg-[#0F241D] px-3 py-1 text-[11px] font-semibold text-[#DFC27C]">
                <Award className="h-3 w-3" /> Third-Party Lab CoC Included
              </span>
            </div>

            <div className="grid gap-7 md:grid-cols-3">
              {crList.map((spec) => (
                <ProductCard
                  key={spec.id}
                  spec={spec}
                  isHighlighted={spec.id === selectedStructure}
                  isDraftPreview={isDraftPreview}
                  onInspect={() => onInspectProduct(spec.id)}
                  onOpenCad={() => onOpenCadForProduct(spec.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

interface ProductCardProps {
  spec: StructureSpec;
  isHighlighted: boolean;
  isDraftPreview?: boolean;
  onInspect: () => void;
  onOpenCad: () => void;
}

const ProductCard: React.FC<ProductCardProps> = ({
  spec,
  isHighlighted,
  isDraftPreview = false,
  onInspect,
  onOpenCad,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isDemoActive, setIsDemoActive] = useState<boolean>(false);

  const startDemo = () => {
    setIsDemoActive(true);
    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  };

  const stopDemo = () => {
    setIsDemoActive(false);
    const v = videoRef.current;
    if (v) {
      v.pause();
      v.currentTime = 0;
    }
  };

  return (
    <article
      onMouseEnter={startDemo}
      onMouseLeave={stopDemo}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-[#FCFBF7] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#C5A059] hover:shadow-paper ${
        isHighlighted
          ? 'border-[#C5A059] ring-1 ring-[#C5A059]/45'
          : 'border-[#DDD6C7]'
      }`}
    >
      {/* Visual-First Studio Media Stage with Warm Champagne Gold Radial Glow */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#D4AF37]/20 bg-[#0B0D0E] p-2">
        {/* Radial Warm Gold Spotlight Halo Behind Product Image */}
        <div
          aria-hidden="true"
          className="product-gold-glow pointer-events-none absolute inset-0 opacity-95 transition-opacity duration-500 group-hover:opacity-100"
        />

        <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#D4AF37]/20 bg-[#0B0D0E]">
          <img
            src={spec.imageUrl}
            alt={spec.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
              isDemoActive ? 'opacity-0' : 'opacity-100'
            }`}
          />

          <video
            ref={videoRef}
            src={spec.videoOptimized?.previewMp4 || spec.demoVideoUrl}
            poster={spec.videoOptimized?.posterWebp || spec.imageUrl}
            muted
            loop
            playsInline
            preload="metadata"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              isDemoActive ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          />

          {/* Subtle golden spotlight edge vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0D0E]/75 via-transparent to-transparent"
          />
        </div>

        {/* Top Left SKU Pill */}
        <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#0B0D0E]/90 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#DFBD69] backdrop-blur-sm">
          {spec.category === 'cr' ? (
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
          ) : (
            <Layers className="h-3 w-3 text-[#DFBD69]" />
          )}
          <span>{spec.sku}</span>
          {isDraftPreview && (spec.status === 'draft' || spec.isActive === false) && (
            <span className="ml-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold text-[#0B0D0E]">
              DRAFT
            </span>
          )}
        </div>

        {/* Top Right / Tap Toggle 10s Demo Badge */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (isDemoActive) {
              stopDemo();
            } else {
              startDemo();
            }
          }}
          aria-label={`Toggle 10-second demo video for ${spec.name}`}
          className={`absolute right-4 top-4 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm transition ${
            isDemoActive
              ? 'border-[#DFBD69] bg-gradient-to-r from-[#DFBD69] to-[#B8860B] text-[#0B0D0E]'
              : 'border-[#D4AF37]/30 bg-[#0B0D0E]/85 text-zinc-100 hover:border-[#DFBD69]'
          }`}
        >
          <Play className="h-2.5 w-2.5 fill-current" />
          <span>{isDemoActive ? 'Playing 10s Reel' : spec.demoDurationLabel}</span>
        </button>

        {/* Bottom Pricing Ribbon */}
        <div className="absolute bottom-4 left-4 rounded-lg border border-[#D4AF37]/35 bg-[#0B0D0E]/90 px-2.5 py-1 text-xs font-bold tabular-nums text-[#DFBD69] shadow-sm backdrop-blur-sm">
          ${spec.priceRangeUsd[0].toFixed(2)} – ${spec.priceRangeUsd[1].toFixed(2)} / unit
        </div>
      </div>

      {/* Minimalist Scannable Card Body on Tactile Warm Paper */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#9E7B34]">
            {spec.mechanismTag}
          </div>
          <h4 className="mt-1 font-heading text-xl font-bold tracking-[-0.02em] text-[#0F241D]">
            {spec.name}
          </h4>
          <p className="mt-1.5 text-xs leading-relaxed text-[#4A4F55]">{spec.idealFor}</p>

          {/* 3 Compact Spec Chips */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {spec.cardHighlights.map((chip) => (
              <span
                key={chip}
                className="rounded-md border border-[#E2DCD0] bg-[#F5F2EB] px-2.5 py-1 text-[11px] font-medium tabular-nums text-[#1C1E21]"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* Clean Action Row */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#E6E0D4] pt-4">
          <button
            type="button"
            onClick={onInspect}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0F241D]/25 bg-[#F5F2EB] px-3 py-2.5 text-xs font-bold text-[#0F241D] transition hover:border-[#0F241D] hover:bg-[#0F241D] hover:text-[#DFC27C]"
          >
            <Eye className="h-3.5 w-3.5 text-[#9E7B34]" />
            <span>{spec.category === 'cr' ? 'Lock & Specs' : 'Structure & Specs'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenCad}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-3 py-2.5 text-xs font-bold text-[#0F241D] shadow-sm transition hover:brightness-105"
          >
            <Ruler className="h-3.5 w-3.5 text-[#0F241D]" />
            <span>Get Custom Quote</span>
          </button>
        </div>
      </div>
    </article>
  );
};
