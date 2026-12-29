import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Cpu, Layers, MoveHorizontal, Ruler, Shield, X } from 'lucide-react';
import { CadTemplateId, StructureId, StructureSpec, STRUCTURES } from '../data/structures';
import { resolveCadTemplate } from '../utils/dielineSvg';

interface ProductDetailModalProps {
  products?: StructureSpec[];
  structureId: StructureId | null;
  onClose: () => void;
  onLaunchCadEstimator: (id: StructureId) => void;
  onOrderSampleKit: (id: StructureId) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  products = STRUCTURES,
  structureId,
  onClose,
  onLaunchCadEstimator,
  onOrderSampleKit,
}) => {
  const [splitPercent, setSplitPercent] = useState<number>(48);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const spec = products.find((s) => s.id === structureId) ?? null;
  const [activeHotspotId, setActiveHotspotId] = useState<string>('');

  useEffect(() => {
    if (spec && spec.hotspots.length > 0) {
      setActiveHotspotId(spec.hotspots[0].id);
      setSplitPercent(48);
    }
  }, [spec]);

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(8, Math.min(92, pct)));
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: PointerEvent) => updateSplitFromClientX(e.clientX);
    const handleUp = () => setIsDragging(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [isDragging, updateSplitFromClientX]);

  if (!spec) return null;

  const activeHotspot =
    spec.hotspots.find((h) => h.id === activeHotspotId) ?? spec.hotspots[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${spec.name} Structural X-Ray and Specifications`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-obsidian/20 bg-hemp shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#D4AF37]/25 bg-[#0B0D0E] px-6 py-4 text-white">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tabular-nums text-[#DFBD69]">
              <span>{spec.categoryLabel.toUpperCase()}</span>
              <span>· {spec.sku}</span>
              <span>· {spec.astmClass}</span>
            </div>
            <h2 className="mt-0.5 font-heading text-xl font-bold tracking-[-0.02em] text-white">
              {spec.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product engineering modal"
            className="rounded-lg border border-[#D4AF37]/30 p-2 text-zinc-300 transition hover:bg-[#16191D] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
          {/* Left: Interactive X-Ray Drag Stage */}
          <div className="space-y-4 lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-obsidian/20 bg-obsidian">
              <div className="flex items-center justify-between border-b border-obsidian-muted px-4 py-2 text-xs text-hemp/80">
                <span className="font-semibold text-cad">
                  {spec.category === 'cr'
                    ? 'Interactive X-Ray Lock Inspector'
                    : 'Structural Blueprint & Insert Inspector'}
                </span>
                <span className="text-[11px]">Drag slider or use ← → keys</span>
              </div>

              <div
                ref={stageRef}
                role="slider"
                tabIndex={0}
                aria-label="Drag to compare studio exterior finish with internal CAD structure"
                aria-valuemin={8}
                aria-valuemax={92}
                aria-valuenow={Math.round(splitPercent)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') setSplitPercent((p) => Math.max(8, p - 5));
                  if (e.key === 'ArrowRight') setSplitPercent((p) => Math.min(92, p + 5));
                }}
                onPointerDown={(e) => {
                  setIsDragging(true);
                  updateSplitFromClientX(e.clientX);
                }}
                className="relative h-[300px] w-full cursor-ew-resize select-none overflow-hidden sm:h-[340px]"
              >
                {/* Internal X-Ray Layer */}
                <div className="blueprint-grid absolute inset-0 flex items-center justify-center">
                  <ModalXRaySvg templateId={resolveCadTemplate(spec.id, spec.cadTemplate)} />
                </div>

                {/* Exterior Photo Layer with Gold Radial Halo */}
                <div
                  style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                  className="absolute inset-0 bg-[#0B0D0E]"
                >
                  <div
                    aria-hidden="true"
                    className="product-gold-glow pointer-events-none absolute inset-0"
                  />
                  <img
                    src={spec.imageUrl}
                    alt={spec.name}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Divider */}
                <div
                  style={{ left: `${splitPercent}%` }}
                  className="pointer-events-none absolute inset-y-0 z-20 -translate-x-1/2"
                >
                  <div className="h-full w-[2px] bg-[#DFBD69] shadow-[0_0_12px_#D4AF37]" />
                  <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#DFBD69] bg-[#0B0D0E] text-[#DFBD69] shadow-gold">
                    <MoveHorizontal className="h-4 w-4" />
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-Assembly Hotspot Selector Pills */}
            {activeHotspot && (
              <div className="rounded-xl border border-hemp-border bg-white p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-obsidian/60">
                  Sub-Assembly Structural Breakdown
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {spec.hotspots.map((spot, idx) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspotId(spot.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition ${
                        spot.id === activeHotspot.id
                          ? 'bg-obsidian text-cad'
                          : 'bg-hemp-dark text-obsidian/80 hover:bg-hemp-border'
                      }`}
                    >
                      0{idx + 1} · {spot.code}
                    </button>
                  ))}
                </div>
                <div className="mt-3 rounded-lg border border-hemp-border bg-hemp/60 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-obsidian">{activeHotspot.label}</span>
                    <span className="text-xs font-semibold tabular-nums text-[#9A7209]">
                      {activeHotspot.specValue}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-obsidian/75">
                    {activeHotspot.summary}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right: Complete Technical Specs */}
          <div className="flex flex-col justify-between rounded-xl border border-hemp-border bg-white p-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tabular-nums text-obsidian/65">
                  {spec.cfrStandard} · {spec.isoStandard}
                </span>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  {spec.category === 'cr' ? 'CR LAB VERIFIED' : 'ISO PLANT SPEC'}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-obsidian/80">{spec.summary}</p>

              <dl className="mt-4 space-y-2.5 border-t border-hemp-border pt-4 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-obsidian/65">
                    <Layers className="h-3.5 w-3.5 text-cad" /> Board Spec
                  </dt>
                  <dd className="text-right font-medium tabular-nums text-obsidian">
                    {spec.boardSpec}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-obsidian/65">
                    <Shield className="h-3.5 w-3.5 text-cad" /> Finish / Barrier
                  </dt>
                  <dd className="text-right font-medium tabular-nums text-obsidian">
                    {spec.barrierSpec}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-obsidian/65">
                    <Cpu className="h-3.5 w-3.5 text-cad" /> Barrier / Role
                  </dt>
                  <dd className="text-right font-semibold tabular-nums text-obsidian">
                    {spec.otrValue} · {spec.wvtrValue}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-obsidian/65">
                    <Ruler className="h-3.5 w-3.5 text-cad" /> Pallet &amp; Weight
                  </dt>
                  <dd className="text-right font-semibold tabular-nums text-obsidian">
                    {spec.unitsPerPallet.toLocaleString()}/pallet · {spec.unitWeightGrams}g
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-obsidian/65">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Lead Time / MOQ
                  </dt>
                  <dd className="text-right font-semibold tabular-nums text-obsidian">
                    {spec.leadTimeDays} · {spec.moq.toLocaleString()} MOQ
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 border-t border-zinc-200 pt-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLaunchCadEstimator(spec.id);
                }}
                className="w-full rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105"
              >
                Get Custom Quote &amp; CAD Dieline →
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOrderSampleKit(spec.id);
                }}
                className="w-full rounded-xl border border-[#0B0D0E] bg-[#FAFAFA] px-4 py-2.5 text-xs font-bold text-[#0B0D0E] transition hover:bg-zinc-200"
              >
                Request Free Sample Kit
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ModalXRaySvg: React.FC<{ templateId: CadTemplateId }> = ({ templateId }) => {
  return (
    <svg viewBox="0 0 600 360" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
      {templateId === 'folding-carton' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="200" y="65" width="200" height="230" rx="4" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" strokeWidth="1.8" />
          <path d="M 200 65 L 220 35 L 380 35 L 400 65" fill="rgba(245,158,11,0.12)" stroke="#F59E0B" strokeWidth="1.6" />
          <line x1="200" y1="295" x2="400" y2="295" stroke="#F43F5E" strokeWidth="1.4" strokeDasharray="4 3" />
          <rect x="235" y="105" width="130" height="150" rx="6" fill="none" stroke="#10B981" strokeWidth="1.4" strokeDasharray="5 3" />
          <text x="418" y="62" fontSize="10" fontWeight="700" fill="#F59E0B">SLIT-LOCK TUCK FLAP</text>
          <text x="418" y="76" fontSize="9.5" fill="#E2E8F0">110/min cartoner ready</text>
          <text x="35" y="180" fontSize="10" fontWeight="700" fill="#D4AF37">3D SPOT UV + FOIL</text>
          <text x="35" y="194" fontSize="9.5" fill="#E2E8F0">±0.10 mm brass die</text>
        </g>
      )}
      {templateId === 'rigid-gift-box' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="130" y="70" width="340" height="220" rx="6" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" strokeWidth="1.8" />
          <rect x="148" y="88" width="304" height="184" rx="4" fill="none" stroke="#10B981" strokeWidth="1.5" strokeDasharray="5 3" />
          <rect x="172" y="114" width="76" height="132" rx="10" fill="rgba(212,175,55,0.12)" stroke="#D4AF37" />
          <rect x="262" y="114" width="76" height="132" rx="10" fill="rgba(212,175,55,0.12)" stroke="#D4AF37" />
          <rect x="352" y="114" width="76" height="132" rx="10" fill="rgba(212,175,55,0.12)" stroke="#D4AF37" />
          <text x="300" y="48" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#F59E0B">1200 GSM 90° V-GROOVE + MOLDED PULP TRAY</text>
          <text x="300" y="318" textAnchor="middle" fontSize="10" fill="#10B981">0.35 mm AIR-CUSHION LID CLEARANCE</text>
        </g>
      )}
      {templateId === 'display-box' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="145" y="95" width="310" height="205" rx="6" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" strokeWidth="1.8" />
          <path d="M 165 95 L 165 40 L 435 40 L 435 95" fill="rgba(245,158,11,0.12)" stroke="#F59E0B" strokeWidth="1.6" />
          <line x1="145" y1="165" x2="455" y2="165" stroke="#F43F5E" strokeWidth="1.6" strokeDasharray="5 3" />
          <rect x="180" y="185" width="54" height="90" rx="4" fill="none" stroke="#10B981" />
          <rect x="246" y="185" width="54" height="90" rx="4" fill="none" stroke="#10B981" />
          <rect x="312" y="185" width="54" height="90" rx="4" fill="none" stroke="#10B981" />
          <rect x="378" y="185" width="54" height="90" rx="4" fill="none" stroke="#10B981" />
          <text x="300" y="72" textAnchor="middle" fontSize="10" fontWeight="700" fill="#F59E0B">DIE-CUT POP HEADER</text>
          <text x="300" y="156" textAnchor="middle" fontSize="9.5" fill="#F43F5E">ZIPPER-RULE TEAR PERFORATION</text>
        </g>
      )}
      {templateId === 'tube' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="225" y="75" width="150" height="225" rx="12" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" strokeWidth="1.8" />
          <rect x="221" y="34" width="158" height="48" rx="9" fill="rgba(212,175,55,0.12)" stroke="#D4AF37" strokeWidth="1.8" />
          <rect x="236" y="84" width="128" height="205" rx="6" fill="none" stroke="#10B981" strokeWidth="1.5" strokeDasharray="5 3" />
          <path d="M 240 66 L 265 66 L 265 76 M 360 66 L 335 66 L 335 76" stroke="#F59E0B" strokeWidth="2.2" fill="none" />
          <text x="395" y="64" fontSize="10" fontWeight="700" fill="#F59E0B">60° BAYONET LOCK</text>
          <text x="395" y="78" fontSize="9.5" fill="#E2E8F0">18.0 N axial release</text>
          <text x="45" y="180" fontSize="10" fontWeight="700" fill="#10B981">EVOH/PLA CORE</text>
          <text x="45" y="194" fontSize="9.5" fill="#E2E8F0">OTR &lt; 0.65 cc/m²/24h</text>
        </g>
      )}
      {templateId === 'slide-box' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="190" y="45" width="220" height="270" rx="8" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" strokeWidth="1.8" />
          <rect x="206" y="60" width="188" height="240" rx="5" fill="none" stroke="#10B981" strokeWidth="1.5" strokeDasharray="5 3" />
          <rect x="186" y="145" width="24" height="40" rx="4" fill="rgba(245,158,11,0.25)" stroke="#F59E0B" strokeWidth="1.8" />
          <rect x="390" y="145" width="24" height="40" rx="4" fill="rgba(245,158,11,0.25)" stroke="#F59E0B" strokeWidth="1.8" />
          <text x="430" y="162" fontSize="10" fontWeight="700" fill="#F59E0B">DUAL SQUEEZE LATCH</text>
          <text x="430" y="176" fontSize="9.5" fill="#E2E8F0">24 N bilateral pinch</text>
          <text x="35" y="162" fontSize="10" fontWeight="700" fill="#10B981">MOLDED PULP CRADLE</text>
          <text x="35" y="176" fontSize="9.5" fill="#E2E8F0">Zero EVA / 2.5G drop</text>
        </g>
      )}
      {templateId === 'pinch-carton' && (
        <g fontFamily="Inter, system-ui, sans-serif">
          <rect x="180" y="42" width="240" height="276" rx="8" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" strokeWidth="1.8" />
          <path d="M 196 86 L 404 86 L 404 112 L 335 112 L 335 96 L 265 96 L 265 112 L 196 112 Z" fill="rgba(245,158,11,0.22)" stroke="#F59E0B" strokeWidth="1.8" />
          <circle cx="180" cy="175" r="20" fill="#0B0D0E" stroke="#D4AF37" strokeWidth="2" />
          <text x="435" y="102" fontSize="10" fontWeight="700" fill="#F59E0B">3-PLY CATCH HOOK</text>
          <text x="435" y="116" fontSize="9.5" fill="#E2E8F0">100% mono-fiber</text>
          <text x="30" y="172" fontSize="10" fontWeight="700" fill="#D4AF37">PINCH RELEASE</text>
          <text x="30" y="186" fontSize="9.5" fill="#E2E8F0">58,000 / GMA pallet</text>
        </g>
      )}
    </svg>
  );
};
