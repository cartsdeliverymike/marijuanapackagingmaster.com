import React, { useState } from 'react';
import { CheckCircle2, Cpu, Layers, Ruler, Shield } from 'lucide-react';
import { StructureId, STRUCTURES } from '../data/structures';

interface StructuralLabProps {
  selectedStructure: StructureId;
  onSelectStructure: (id: StructureId) => void;
  onLaunchCadEstimator: (id: StructureId) => void;
}

export const StructuralLab: React.FC<StructuralLabProps> = ({
  selectedStructure,
  onSelectStructure,
  onLaunchCadEstimator,
}) => {
  const active = STRUCTURES.find((s) => s.id === selectedStructure) ?? STRUCTURES[0];
  const [activeHotspotId, setActiveHotspotId] = useState<string>(active.hotspots[0].id);

  const handleTabSelect = (id: StructureId) => {
    onSelectStructure(id);
    const next = STRUCTURES.find((s) => s.id === id);
    if (next) setActiveHotspotId(next.hotspots[0].id);
  };

  const activeHotspot =
    active.hotspots.find((h) => h.id === activeHotspotId) ?? active.hotspots[0];

  return (
    <section id="structural-lab" className="border-b border-hemp-border py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="tabular-nums text-xs font-semibold uppercase tracking-widest text-cad">
              // INTERACTIVE STRUCTURAL LAB
            </span>
            <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-obsidian sm:text-4xl">
              3-Architecture Mechanical Breakdown
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-obsidian/75 sm:text-base">
              Inspect CPSC child-resistant lock engagement, barrier stratigraphy, and automated
              cartoner tolerances across our three flagship paperboard systems.
            </p>
          </div>
          <div className="tabular-nums text-xs text-obsidian/65">
            CLICK CALLOUT PINS [01–04] TO INSPECT SUBSYSTEMS
          </div>
        </div>

        {/* 3-Tab Switcher */}
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {STRUCTURES.map((st, idx) => {
            const isSelected = st.id === selectedStructure;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => handleTabSelect(st.id)}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-obsidian bg-obsidian text-hemp shadow-paper'
                    : 'border-hemp-border bg-white/75 text-obsidian hover:border-obsidian/40 hover:bg-hemp-dark'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`tabular-nums text-[11px] font-semibold ${
                      isSelected ? 'text-cad' : 'text-obsidian/60'
                    }`}
                  >
                    0{idx + 1} // {st.sku}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 tabular-nums text-[10px] ${
                      isSelected ? 'bg-cad/20 text-cad' : 'bg-hemp-dark text-obsidian/70'
                    }`}
                  >
                    {st.flatShipped ? 'FLAT-SHIP' : 'RIGID CR'}
                  </span>
                </div>
                <div className="mt-2 font-sans text-lg font-bold">{st.shortName}</div>
                <div
                  className={`mt-1 tabular-nums text-[11px] ${
                    isSelected ? 'text-hemp/75' : 'text-obsidian/65'
                  }`}
                >
                  {st.mechanismTag}
                </div>
              </button>
            );
          })}
        </div>

        {/* Interactive Schematic + Mechanical Specs */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left Interactive CAD Schematic Viewport */}
          <div className="blueprint-grid relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-obsidian/20 p-5 lg:col-span-7">
            <div className="flex items-center justify-between tabular-nums text-[11px] text-cad">
              <span>CROSS-SECTION TELEMETRY // {active.sku}</span>
              <span className="text-hemp/75">{active.astmClass}</span>
            </div>

            {/* Center SVG + Interactive Pin Overlay */}
            <div className="relative mx-auto my-4 h-[260px] w-full max-w-[460px]">
              <LabCrossSectionSvg structureId={active.id} />

              {active.hotspots.map((spot, i) => {
                const isSpotActive = spot.id === activeHotspot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveHotspotId(spot.id)}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full tabular-nums text-[11px] font-bold transition-all ${
                      isSpotActive
                        ? 'scale-110 border-2 border-white bg-cad text-obsidian shadow-cad ring-4 ring-cad/30'
                        : 'border border-cad bg-obsidian/90 text-cad hover:scale-105'
                    }`}
                    title={spot.label}
                  >
                    0{i + 1}
                  </button>
                );
              })}
            </div>

            {/* Active Hotspot Detail Readout */}
            <div className="rounded-xl border border-cad/35 bg-obsidian/90 p-4 text-hemp">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-cad px-1.5 py-0.5 tabular-nums text-[10px] font-bold text-obsidian">
                    {activeHotspot.code}
                  </span>
                  <span className="font-sans text-sm font-bold text-hemp">
                    {activeHotspot.label}
                  </span>
                </div>
                <span className="tabular-nums text-xs font-semibold text-cad">
                  {activeHotspot.specValue}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-hemp/80">{activeHotspot.summary}</p>
            </div>
          </div>

          {/* Right Technical Spec Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-hemp-border bg-white/85 p-6 shadow-sm lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="tabular-nums text-xs font-semibold text-obsidian/60">
                  {active.cfrStandard} · {active.isoStandard}
                </span>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 tabular-nums text-[11px] font-semibold text-emerald-700">
                  CPSC PROTOCOL VERIFIED
                </span>
              </div>

              <h3 className="mt-2 font-sans text-2xl font-bold text-obsidian">{active.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-obsidian/75">{active.summary}</p>

              {/* Spec Key-Values */}
              <dl className="mt-5 space-y-3 border-t border-hemp-border pt-4 text-xs">
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 font-medium text-obsidian/65">
                    <Layers className="h-3.5 w-3.5 text-cad" /> Board Spec
                  </dt>
                  <dd className="text-right tabular-nums font-medium text-obsidian">
                    {active.boardSpec}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 font-medium text-obsidian/65">
                    <Shield className="h-3.5 w-3.5 text-cad" /> Barrier Layer
                  </dt>
                  <dd className="text-right tabular-nums font-medium text-obsidian">
                    {active.barrierSpec}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 font-medium text-obsidian/65">
                    <Cpu className="h-3.5 w-3.5 text-cad" /> OTR / WVTR
                  </dt>
                  <dd className="text-right tabular-nums font-semibold text-obsidian">
                    {active.otrValue} / {active.wvtrValue}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 font-medium text-obsidian/65">
                    <Ruler className="h-3.5 w-3.5 text-cad" /> Pallet &amp; MOQ
                  </dt>
                  <dd className="text-right tabular-nums font-semibold text-obsidian">
                    {active.unitsPerPallet.toLocaleString()}/pallet · {active.moq.toLocaleString()} MOQ
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="flex items-center gap-1.5 font-medium text-obsidian/65">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Unit Pricing
                  </dt>
                  <dd className="text-right tabular-nums font-bold text-obsidian">
                    ${active.priceRangeUsd[0].toFixed(2)} – ${active.priceRangeUsd[1].toFixed(2)} / unit
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 border-t border-hemp-border pt-4">
              <button
                type="button"
                onClick={() => onLaunchCadEstimator(active.id)}
                className="w-full rounded-xl bg-obsidian px-4 py-3 font-sans text-sm font-semibold text-hemp transition hover:bg-obsidian-light focus:outline-none focus:ring-2 focus:ring-cad"
              >
                Open {active.shortName} in CAD Dieline Estimator →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const LabCrossSectionSvg: React.FC<{ structureId: StructureId }> = ({ structureId }) => {
  if (structureId === 'tube') {
    return (
      <svg viewBox="0 0 460 260" className="h-full w-full">
        <rect x="170" y="20" width="120" height="44" rx="6" fill="rgba(0,163,255,0.12)" stroke="#00A3FF" strokeWidth="1.6" />
        <rect x="176" y="64" width="108" height="172" rx="8" fill="rgba(0,163,255,0.06)" stroke="#00A3FF" strokeWidth="1.6" />
        <rect x="188" y="72" width="84" height="154" rx="4" fill="none" stroke="#10B981" strokeWidth="1.4" strokeDasharray="4 3" />
        <path d="M 185 52 L 210 52 L 210 64 M 275 52 L 250 52 L 250 64" stroke="#F59E0B" strokeWidth="2" fill="none" />
        <line x1="176" y1="216" x2="284" y2="216" stroke="#00A3FF" strokeWidth="1.5" />
      </svg>
    );
  }
  if (structureId === 'slide-box') {
    return (
      <svg viewBox="0 0 460 260" className="h-full w-full">
        <rect x="105" y="24" width="250" height="212" rx="8" fill="rgba(0,163,255,0.06)" stroke="#00A3FF" strokeWidth="1.6" />
        <rect x="120" y="38" width="220" height="184" rx="5" fill="none" stroke="#10B981" strokeWidth="1.4" strokeDasharray="4 3" />
        <rect x="97" y="95" width="24" height="36" rx="4" fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth="1.6" />
        <rect x="339" y="95" width="24" height="36" rx="4" fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth="1.6" />
        <rect x="148" y="75" width="38" height="120" rx="6" fill="rgba(0,163,255,0.12)" stroke="#00A3FF" />
        <rect x="211" y="75" width="38" height="120" rx="6" fill="rgba(0,163,255,0.12)" stroke="#00A3FF" />
        <rect x="274" y="75" width="38" height="120" rx="6" fill="rgba(0,163,255,0.12)" stroke="#00A3FF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 460 260" className="h-full w-full">
      <rect x="115" y="22" width="230" height="216" rx="6" fill="rgba(0,163,255,0.06)" stroke="#00A3FF" strokeWidth="1.6" />
      <path d="M 130 56 L 330 56 L 330 78 L 265 78 L 265 64 L 195 64 L 195 78 L 130 78 Z" fill="rgba(245,158,11,0.2)" stroke="#F59E0B" strokeWidth="1.6" />
      <circle cx="115" cy="130" r="18" fill="#0F1F1A" stroke="#00A3FF" strokeWidth="1.8" />
      <line x1="115" y1="195" x2="345" y2="195" stroke="#10B981" strokeWidth="1.4" strokeDasharray="5 3" />
    </svg>
  );
};
