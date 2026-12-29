import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Box, MoveHorizontal, PackageCheck, ShieldCheck } from 'lucide-react';
import { PersonaProfile } from '../data/personas';
import { StructureId, STRUCTURES } from '../data/structures';

interface XRayHeroProps {
  personaProfile: PersonaProfile;
  selectedStructure: StructureId;
  onSelectStructure: (id: StructureId) => void;
  onOpenDrawer: (step: 1 | 2 | 3, includeSampleKit?: boolean) => void;
}

export const XRayHero: React.FC<XRayHeroProps> = ({
  personaProfile,
  selectedStructure,
  onSelectStructure,
  onOpenDrawer,
}) => {
  const [splitPercent, setSplitPercent] = useState<number>(52);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activeSpec = STRUCTURES.find((s) => s.id === selectedStructure) ?? STRUCTURES[0];

  // Gentle 3-second initial X-ray sweep hint until user interacts
  useEffect(() => {
    if (hasInteracted) return;
    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      if (elapsed > 2800) return;
      const wave = 50 + Math.sin((elapsed / 2800) * Math.PI * 2) * 18;
      setSplitPercent(wave);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [hasInteracted]);

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(8, Math.min(92, pct)));
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: PointerEvent) => {
      updateSplitFromClientX(e.clientX);
    };
    const handleUp = () => setIsDragging(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [isDragging, updateSplitFromClientX]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      setHasInteracted(true);
      setSplitPercent((p) => Math.max(8, p - 4));
    } else if (e.key === 'ArrowRight') {
      setHasInteracted(true);
      setSplitPercent((p) => Math.min(92, p + 4));
    }
  };

  return (
    <section id="xray-hero" className="relative border-b border-hemp-border pb-14 pt-8 lg:pb-20 lg:pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Narrative & Dual CTAs */}
          <div className="lg:col-span-5">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-obsidian/15 bg-hemp-dark px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-cad animate-pulse" />
              <span className="tabular-nums text-[11px] font-semibold uppercase tracking-wider text-obsidian">
                {personaProfile.badge}
              </span>
            </div>

            <h1 className="font-sans text-3xl font-bold leading-[1.08] tracking-tight text-obsidian sm:text-4xl lg:text-[44px]">
              {personaProfile.headline}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-obsidian/75">
              {personaProfile.subheadline}
            </p>

            {/* Telemetry Pill Row */}
            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {personaProfile.primaryKpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-lg border border-hemp-border bg-white/70 p-2.5 shadow-sm"
                >
                  <div className="tabular-nums text-[10px] uppercase tracking-wide text-obsidian/60">
                    {kpi.label}
                  </div>
                  <div className="mt-0.5 tabular-nums text-sm font-bold text-obsidian sm:text-base">
                    {kpi.value}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-tight text-obsidian/60">{kpi.note}</div>
                </div>
              ))}
            </div>

            {/* Dual High-Intent CTAs */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onOpenDrawer(1, false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-obsidian px-5 py-3.5 text-sm font-semibold text-hemp shadow-paper transition hover:bg-obsidian-light focus:outline-none focus:ring-2 focus:ring-cad"
              >
                <span>Get Free CAD Dielines</span>
                <ArrowRight className="h-4 w-4 text-cad" />
              </button>
              <button
                type="button"
                onClick={() => onOpenDrawer(2, true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-obsidian bg-hemp px-5 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-hemp-dark focus:outline-none focus:ring-2 focus:ring-cad"
              >
                <PackageCheck className="h-4 w-4 text-obsidian" />
                <span>Order Physical Sample Kit</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 tabular-nums text-[11px] text-obsidian/65">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                CPSC 16 CFR 1700.20 Lab Reports
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Box className="h-3.5 w-3.5 text-cad" />
                Tolerance {activeSpec.tolerance}
              </span>
            </div>
          </div>

          {/* Right 3-Second "X-Ray" Interactive Reveal Stage */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-obsidian/20 bg-obsidian shadow-paper">
              {/* Stage Top Telemetry Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-obsidian-muted bg-obsidian px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-cad/15 px-2 py-0.5 tabular-nums text-[10px] font-semibold text-cad">
                    X-RAY INSPECTOR
                  </span>
                  <span className="tabular-nums text-[11px] text-hemp/80">
                    {activeSpec.sku} // {activeSpec.astmClass}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {STRUCTURES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStructure(st.id)}
                      className={`rounded px-2 py-1 tabular-nums text-[10px] font-medium transition ${
                        selectedStructure === st.id
                          ? 'bg-cad text-obsidian font-bold'
                          : 'bg-obsidian-light text-hemp/70 hover:text-hemp'
                      }`}
                    >
                      {st.id === 'tube' ? 'TUBE' : st.id === 'slide-box' ? 'SLIDE BOX' : 'CARTON'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drag-to-Reveal Comparison Viewport */}
              <div
                ref={stageRef}
                role="slider"
                tabIndex={0}
                aria-label="Drag to reveal internal child-resistant CAD structure versus luxury exterior finish"
                aria-valuemin={8}
                aria-valuemax={92}
                aria-valuenow={Math.round(splitPercent)}
                onKeyDown={handleKeyDown}
                onPointerDown={(e) => {
                  setHasInteracted(true);
                  setIsDragging(true);
                  updateSplitFromClientX(e.clientX);
                }}
                className="relative h-[380px] w-full cursor-ew-resize select-none overflow-hidden sm:h-[440px] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-cad"
              >
                {/* LAYER 1 (UNDERNEATH - FULL WIDTH): CAD BLUEPRINT X-RAY */}
                <div className="blueprint-grid absolute inset-0 flex items-center justify-center">
                  <XRaySchematicSvg structureId={selectedStructure} />
                  <div className="pointer-events-none absolute bottom-3 right-3 rounded border border-cad/40 bg-obsidian/90 px-2.5 py-1 tabular-nums text-[10px] text-cad">
                    INTERNAL: CPSC LOCK + EVOH TERPENE CORE ({Math.round(100 - splitPercent)}%)
                  </div>
                </div>

                {/* LAYER 2 (CLIPPED ON TOP): LUXURY OUTER PAPER SHELL */}
                <div
                  style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  className="hemp-grain absolute inset-0 flex items-center justify-center"
                >
                  <LuxuryExteriorSvg structureId={selectedStructure} />
                  <div className="pointer-events-none absolute bottom-3 left-3 rounded border border-obsidian/20 bg-hemp/95 px-2.5 py-1 tabular-nums text-[10px] font-semibold text-obsidian">
                    EXTERIOR: UNBLEACHED HEMP + OBSIDIAN FOIL ({Math.round(splitPercent)}%)
                  </div>
                </div>

                {/* DRAG HANDLE & LASER DIVIDER */}
                <div
                  style={{ left: `${splitPercent}%` }}
                  className="pointer-events-none absolute inset-y-0 z-20 -translate-x-1/2"
                >
                  <div className="h-full w-[2px] bg-cad shadow-[0_0_14px_#00A3FF]" />
                  <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-cad bg-obsidian text-cad shadow-cad">
                    <MoveHorizontal className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Bottom Engineering Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-obsidian-muted bg-obsidian-light px-4 py-2 tabular-nums text-[11px] text-hemp/80">
                <span>DRAG SLIDER OR USE ← → KEYS TO INSPECT CPSC LOCK &amp; BARRIER</span>
                <span className="text-cad">
                  OTR {activeSpec.otrValue} · WVTR {activeSpec.wvtrValue}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* Pixel-locked Luxury Exterior SVG (viewBox 0 0 800 500) */
const LuxuryExteriorSvg: React.FC<{ structureId: StructureId }> = ({ structureId }) => {
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="hempTubeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#DDD6C5" />
          <stop offset="28%" stopColor="#F6F4EE" />
          <stop offset="68%" stopColor="#E6DFCE" />
          <stop offset="100%" stopColor="#C9C0AC" />
        </linearGradient>
        <linearGradient id="obsidianCapGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#091310" />
          <stop offset="35%" stopColor="#1B352D" />
          <stop offset="75%" stopColor="#0F1F1A" />
          <stop offset="100%" stopColor="#070E0B" />
        </linearGradient>
        <linearGradient id="goldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E3C787" />
          <stop offset="50%" stopColor="#C59B47" />
          <stop offset="100%" stopColor="#9C7428" />
        </linearGradient>
      </defs>

      {/* Studio backdrop shadow */}
      <ellipse cx="400" cy="438" rx="145" ry="22" fill="rgba(15,31,26,0.14)" />

      {structureId === 'tube' && (
        <g>
          {/* Main Hemp Tube Body */}
          <rect x="315" y="128" width="170" height="302" rx="14" fill="url(#hempTubeGrad)" stroke="#BDB4A0" strokeWidth="1.5" />
          {/* Obsidian Top Push-and-Turn Cap */}
          <rect x="311" y="68" width="178" height="72" rx="12" fill="url(#obsidianCapGrad)" stroke="#070E0B" strokeWidth="1.5" />
          <ellipse cx="400" cy="74" rx="88" ry="12" fill="#183028" stroke="#2D4F44" strokeWidth="1" />
          {/* Gold Foil Deboss Ring & Brand Crest */}
          <rect x="315" y="138" width="170" height="4" fill="url(#goldFoil)" />
          <circle cx="400" cy="242" r="38" fill="none" stroke="url(#goldFoil)" strokeWidth="2" />
          <path d="M 400 214 L 408 238 L 426 244 L 408 250 L 400 270 L 392 250 L 374 244 L 392 238 Z" fill="#0F1F1A" />
          <text x="400" y="308" textAnchor="middle" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontSize="15" fontWeight="700" letterSpacing="3" fill="#0F1F1A">
            RESERVE HEMP
          </text>
          <text x="400" y="328" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="10" fill="#244239">
            CR-T01 · 3.5G BOTANICAL
          </text>
          {/* Compliance Micro-Band */}
          <rect x="340" y="378" width="120" height="24" rx="4" fill="#0F1F1A" />
          <text x="400" y="394" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="9.5" fill="#F6F4EE">
            PUSH DOWN &amp; TURN ↻
          </text>
        </g>
      )}

      {structureId === 'slide-box' && (
        <g>
          {/* Outer Obsidian Rigid Sleeve */}
          <rect x="275" y="95" width="250" height="330" rx="10" fill="url(#obsidianCapGrad)" stroke="#091310" strokeWidth="2" />
          {/* Tactile Hemp Belly Band */}
          <rect x="275" y="165" width="250" height="175" fill="url(#hempTubeGrad)" />
          <rect x="275" y="165" width="250" height="3" fill="url(#goldFoil)" />
          <rect x="275" y="337" width="250" height="3" fill="url(#goldFoil)" />
          {/* Dual Side Squeeze Buttons */}
          <rect x="267" y="218" width="14" height="54" rx="6" fill="#244239" stroke="url(#goldFoil)" strokeWidth="1.2" />
          <rect x="519" y="218" width="14" height="54" rx="6" fill="#244239" stroke="url(#goldFoil)" strokeWidth="1.2" />
          {/* Typography */}
          <text x="400" y="232" textAnchor="middle" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontSize="18" fontWeight="700" letterSpacing="3" fill="#0F1F1A">
            VERDANT 510
          </text>
          <text x="400" y="256" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="10.5" fill="#244239">
            SOLVENTLESS ROSIN · 1.0G
          </text>
          <rect x="330" y="278" width="140" height="26" rx="4" fill="#0F1F1A" />
          <text x="400" y="295" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="9.5" fill="#E3C787">
            SQUEEZE SIDES TO SLIDE
          </text>
          {/* Bottom Inner Tray Lip */}
          <rect x="285" y="405" width="230" height="18" rx="4" fill="#DDD6C5" />
        </g>
      )}

      {structureId === 'pinch-carton' && (
        <g>
          {/* Unbleached Hemp Folding Carton */}
          <rect x="260" y="88" width="280" height="338" rx="8" fill="url(#hempTubeGrad)" stroke="#B7AE98" strokeWidth="1.5" />
          {/* Top Obsidian Cap Flap */}
          <path d="M 260 96 Q 260 88 268 88 L 532 88 Q 540 88 540 96 L 540 148 L 260 148 Z" fill="url(#obsidianCapGrad)" />
          <rect x="260" y="148" width="280" height="3" fill="url(#goldFoil)" />
          {/* Thumb Pinch Cutout */}
          <path d="M 260 220 A 22 22 0 0 1 260 264 Z" fill="#0F1F1A" />
          {/* Foil Emblem & Specs */}
          <rect x="295" y="185" width="210" height="150" rx="6" fill="none" stroke="#0F1F1A" strokeWidth="1.2" opacity="0.35" />
          <text x="400" y="242" textAnchor="middle" fontFamily="Plus Jakarta Sans, Inter, sans-serif" fontSize="20" fontWeight="700" letterSpacing="2" fill="#0F1F1A">
            MONO-FIBER CR
          </text>
          <text x="400" y="268" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="10.5" fill="#244239">
            100% PLASTIC-FREE · 400 GSM HEMP
          </text>
          <rect x="320" y="290" width="160" height="24" rx="4" fill="#0F1F1A" />
          <text x="400" y="306" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="9.5" fill="#F6F4EE">
            PINCH APERTURE &amp; PULL
          </text>
          {/* Metrc Zone */}
          <rect x="295" y="362" width="210" height="38" rx="4" fill="#EBE7DC" stroke="#BDB4A0" />
          <text x="400" y="385" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="9.5" fill="#244239">
            CA / CO / EU PPWR PRE-MAPPED ZONE
          </text>
        </g>
      )}
    </svg>
  );
};

/* Pixel-locked CAD Blueprint X-Ray SVG (exact same viewBox 0 0 800 500) */
const XRaySchematicSvg: React.FC<{ structureId: StructureId }> = ({ structureId }) => {
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="diagHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#00A3FF" strokeWidth="1" strokeOpacity="0.22" />
        </pattern>
      </defs>

      {structureId === 'tube' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          {/* Outer Wireframe */}
          <rect x="315" y="128" width="170" height="302" rx="14" fill="rgba(0,163,255,0.05)" stroke="#00A3FF" strokeWidth="1.8" />
          <rect x="311" y="68" width="178" height="72" rx="12" fill="rgba(0,163,255,0.08)" stroke="#00A3FF" strokeWidth="1.8" />
          {/* Internal EVOH/PLA Terpene Barrier Sleeve */}
          <rect x="328" y="138" width="144" height="278" rx="8" fill="url(#diagHatch)" stroke="#10B981" strokeWidth="1.5" strokeDasharray="5 3" />
          {/* Bayonet Locking Collar & Axial Spring Zone */}
          <rect x="324" y="110" width="152" height="32" rx="4" fill="rgba(0,163,255,0.16)" stroke="#00A3FF" strokeWidth="1.5" />
          <path d="M 338 118 L 365 118 L 365 130 L 385 130" fill="none" stroke="#F59E0B" strokeWidth="2.2" />
          <path d="M 462 118 L 435 118 L 435 130 L 415 130" fill="none" stroke="#F59E0B" strokeWidth="2.2" />
          {/* Compression Spring Vectors */}
          <path d="M 400 84 L 400 108 M 393 101 L 400 109 L 407 101" stroke="#00A3FF" strokeWidth="1.8" fill="none" />
          {/* Internal Pre-roll / Flower Cavity */}
          <rect x="352" y="168" width="96" height="225" rx="6" fill="none" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
          {/* Dimension Lines & Callouts */}
          <line x1="315" y1="455" x2="485" y2="455" stroke="#00A3FF" strokeWidth="1" />
          <text x="400" y="472" textAnchor="middle" fontSize="11" fill="#00A3FF">OD 32.0 ±0.15 mm</text>

          <line x1="515" y1="68" x2="515" y2="430" stroke="#00A3FF" strokeWidth="1" />
          <text x="526" y="250" fontSize="11" fill="#00A3FF">H 112.0 mm</text>

          {/* Callout Pins */}
          <g>
            <line x1="462" y1="122" x2="545" y2="92" stroke="#F59E0B" strokeWidth="1.2" />
            <circle cx="462" cy="122" r="4" fill="#F59E0B" />
            <text x="552" y="88" fontSize="10.5" fontWeight="700" fill="#F59E0B">60° BAYONET LOCK</text>
            <text x="552" y="102" fontSize="9.5" fill="#E2E8F0">18 N axial + torque</text>
          </g>
          <g>
            <line x1="328" y1="260" x2="215" y2="230" stroke="#10B981" strokeWidth="1.2" />
            <circle cx="328" cy="260" r="4" fill="#10B981" />
            <text x="80" y="224" fontSize="10.5" fontWeight="700" fill="#10B981">EVOH/PLA TERPENE CORE</text>
            <text x="80" y="238" fontSize="9.5" fill="#E2E8F0">OTR &lt; 0.65 cc/m²/24h</text>
          </g>
          <g>
            <line x1="335" y1="414" x2="215" y2="390" stroke="#00A3FF" strokeWidth="1.2" />
            <circle cx="335" cy="414" r="4" fill="#00A3FF" />
            <text x="80" y="384" fontSize="10.5" fontWeight="700" fill="#00A3FF">420 N BASE SEAM</text>
            <text x="80" y="398" fontSize="9.5" fill="#E2E8F0">Tamper-proof disc</text>
          </g>
        </g>
      )}

      {structureId === 'slide-box' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="275" y="95" width="250" height="330" rx="10" fill="rgba(0,163,255,0.05)" stroke="#00A3FF" strokeWidth="1.8" />
          {/* Inner Sliding Tray */}
          <rect x="292" y="112" width="216" height="296" rx="6" fill="url(#diagHatch)" stroke="#10B981" strokeWidth="1.4" strokeDasharray="5 3" />
          {/* Dual Opposing Bio-Latch Springs */}
          <path d="M 275 225 L 308 225 L 308 265 L 275 265" fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth="2" />
          <path d="M 525 225 L 492 225 L 492 265 L 525 265" fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth="2" />
          {/* Molded Pulp Cradle Chambers */}
          <rect x="318" y="160" width="44" height="190" rx="8" fill="rgba(0,163,255,0.12)" stroke="#00A3FF" strokeWidth="1.2" />
          <rect x="378" y="160" width="44" height="190" rx="8" fill="rgba(0,163,255,0.12)" stroke="#00A3FF" strokeWidth="1.2" />
          <rect x="438" y="160" width="44" height="190" rx="8" fill="rgba(0,163,255,0.12)" stroke="#00A3FF" strokeWidth="1.2" />
          {/* Callouts */}
          <line x1="525" y1="245" x2="575" y2="215" stroke="#F59E0B" strokeWidth="1.2" />
          <circle cx="525" cy="245" r="4" fill="#F59E0B" />
          <text x="580" y="210" fontSize="10.5" fontWeight="700" fill="#F59E0B">DUAL SQUEEZE LATCH</text>
          <text x="580" y="224" fontSize="9.5" fill="#E2E8F0">24 N bilateral pinch</text>

          <line x1="340" y1="255" x2="215" y2="180" stroke="#00A3FF" strokeWidth="1.2" />
          <circle cx="340" cy="255" r="4" fill="#00A3FF" />
          <text x="55" y="174" fontSize="10.5" fontWeight="700" fill="#00A3FF">MOLDED PULP CRADLE</text>
          <text x="55" y="188" fontSize="9.5" fill="#E2E8F0">Zero EVA / 2.5G shock</text>

          <line x1="400" y1="408" x2="575" y2="390" stroke="#10B981" strokeWidth="1.2" />
          <circle cx="400" cy="408" r="4" fill="#10B981" />
          <text x="580" y="386" fontSize="10.5" fontWeight="700" fill="#10B981">OVER-TRAVEL STOP</text>
          <text x="580" y="400" fontSize="9.5" fill="#E2E8F0">500+ cycle paperboard</text>
        </g>
      )}

      {structureId === 'pinch-carton' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="260" y="88" width="280" height="338" rx="8" fill="rgba(0,163,255,0.05)" stroke="#00A3FF" strokeWidth="1.8" />
          {/* Internal 3-Ply Catch Hook & Spring Flange */}
          <path d="M 280 148 L 520 148 L 520 176 L 440 176 L 440 158 L 360 158 L 360 176 L 280 176 Z" fill="rgba(245,158,11,0.18)" stroke="#F59E0B" strokeWidth="1.8" />
          {/* Side Pinch Release Cantilever */}
          <path d="M 260 220 A 22 22 0 0 1 260 264" fill="none" stroke="#00A3FF" strokeWidth="2.2" />
          <path d="M 282 176 L 282 288 L 315 268" fill="none" stroke="#10B981" strokeWidth="1.8" strokeDasharray="4 3" />
          {/* Flat-Pack Crease Lines */}
          <line x1="260" y1="148" x2="540" y2="148" stroke="#F43F5E" strokeWidth="1.3" strokeDasharray="6 4" />
          <line x1="260" y1="362" x2="540" y2="362" stroke="#F43F5E" strokeWidth="1.3" strokeDasharray="6 4" />
          {/* Callouts */}
          <line x1="440" y1="165" x2="575" y2="132" stroke="#F59E0B" strokeWidth="1.2" />
          <circle cx="440" cy="165" r="4" fill="#F59E0B" />
          <text x="580" y="128" fontSize="10.5" fontWeight="700" fill="#F59E0B">3-PLY CATCH HOOK</text>
          <text x="580" y="142" fontSize="9.5" fill="#E2E8F0">100% mono-paper lock</text>

          <line x1="274" y1="242" x2="195" y2="215" stroke="#00A3FF" strokeWidth="1.2" />
          <circle cx="274" cy="242" r="4" fill="#00A3FF" />
          <text x="45" y="210" fontSize="10.5" fontWeight="700" fill="#00A3FF">PINCH RELEASE TAB</text>
          <text x="45" y="224" fontSize="9.5" fill="#E2E8F0">98.4% adult pass rate</text>

          <line x1="400" y1="362" x2="575" y2="352" stroke="#10B981" strokeWidth="1.2" />
          <circle cx="400" cy="362" r="4" fill="#10B981" />
          <text x="580" y="348" fontSize="10.5" fontWeight="700" fill="#10B981">1.8mm FLAT-SHIP</text>
          <text x="580" y="362" fontSize="9.5" fill="#E2E8F0">58,000 units / pallet</text>
        </g>
      )}
    </svg>
  );
};
