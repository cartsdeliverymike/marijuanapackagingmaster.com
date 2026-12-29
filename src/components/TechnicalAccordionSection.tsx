import React, { useState } from 'react';
import { ChevronDown, Layers, Table2 } from 'lucide-react';
import { COMPARISON_ROWS, StructureId, StructureSpec, STRUCTURES } from '../data/structures';

interface TechnicalAccordionSectionProps {
  products?: StructureSpec[];
  onInspectProduct: (id: StructureId) => void;
}

export const TechnicalAccordionSection: React.FC<TechnicalAccordionSectionProps> = ({
  products = STRUCTURES,
  onInspectProduct,
}) => {
  const [openPanel, setOpenPanel] = useState<'comparison' | 'architectures' | null>('comparison');

  const toggle = (panel: 'comparison' | 'architectures') => {
    setOpenPanel((curr) => (curr === panel ? null : panel));
  };

  return (
    <section
      id="technical-specs"
      className="luxury-paper-bg border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
              ENGINEERING BENCHMARKS &amp; STRUCTURAL SPECS
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D] sm:text-4xl">
              Technical Specification Archive
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4F55]">
              Compare standard retail folding/rigid boxes and certified CR systems side by side
              against glass jars and mylar pouches.
            </p>
          </div>
          <span className="text-xs font-semibold text-zinc-500">
            Retail · Rigid · CPSC CR Data
          </span>
        </div>

        <div className="mt-8 space-y-4">
          {/* Accordion 1: High-Density Comparison Table */}
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <button
              type="button"
              aria-expanded={openPanel === 'comparison'}
              onClick={() => toggle('comparison')}
              className="flex w-full items-center justify-between gap-4 bg-white px-6 py-4 text-left transition hover:bg-zinc-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C5A059]/35 bg-[#0F241D] text-[#DFC27C]">
                  <Table2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-heading text-base font-bold tracking-[-0.02em] text-[#0F241D] sm:text-lg">
                    Custom Paper Systems vs. Glass Jars &amp; Mylar Pouches
                  </div>
                  <div className="text-xs text-zinc-500">
                    Finishes, OTR barrier, pallet density, breakage rate, EU PPWR &amp; MOQ comparison
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-zinc-500 transition-transform ${
                  openPanel === 'comparison' ? 'rotate-180 text-[#9A7209]' : ''
                }`}
              />
            </button>

            <div className={openPanel === 'comparison' ? 'block border-t border-zinc-200' : 'hidden'}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[940px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#C5A059]/30 bg-[#0F241D] text-white">
                      <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider">
                        Engineering Metric
                      </th>
                      <th className="bg-[#0B1B15] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#DFC27C]">
                        Retail &amp; Rigid Boxes
                      </th>
                      <th className="bg-[#0B1B15] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#DFC27C]">
                        CR-T01 Tube
                      </th>
                      <th className="bg-[#0B1B15] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#DFC27C]">
                        CR-B02 Slide Box
                      </th>
                      <th className="bg-[#0B1B15] px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#DFC27C]">
                        CR-C03 Flat Carton
                      </th>
                      <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        90ml Glass + PP Cap
                      </th>
                      <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Mylar Pouch
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-xs">
                    {COMPARISON_ROWS.map((row, idx) => (
                      <tr key={row.metric} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAFAFA]'}>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#0B0D0E]">{row.metric}</div>
                          <div className="text-[11px] text-zinc-500">{row.unit}</div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold tabular-nums text-[#0B0D0E]">
                          {row.retailRigid}
                        </td>
                        <td className="px-4 py-3.5 font-medium tabular-nums text-[#0B0D0E]">
                          {row.tube}
                        </td>
                        <td className="px-4 py-3.5 font-medium tabular-nums text-[#0B0D0E]">
                          {row.slideBox}
                        </td>
                        <td className="px-4 py-3.5 font-semibold tabular-nums text-emerald-800">
                          {row.pinchCarton}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-zinc-500">{row.glassJar}</td>
                        <td className="px-4 py-3.5 tabular-nums text-zinc-500">{row.mylarPouch}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Accordion 2: Full Structural Board, Finish & Tolerance Breakdown */}
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            <button
              type="button"
              aria-expanded={openPanel === 'architectures'}
              onClick={() => toggle('architectures')}
              className="flex w-full items-center justify-between gap-4 bg-white px-6 py-4 text-left transition hover:bg-zinc-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4AF37]/30 bg-[#0B0D0E] text-[#DFBD69]">
                  <Layers className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-heading text-base font-bold tracking-[-0.02em] text-[#0B0D0E] sm:text-lg">
                    Substrate, Finish &amp; Tolerance Specs Across All {products.length} SKUs
                  </div>
                  <div className="text-xs text-zinc-500">
                    Detailed board GSM, print finishes, barrier ratings &amp; MOQ across Retail, Rigid &amp; CR lines
                  </div>
                </div>
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-zinc-500 transition-transform ${
                  openPanel === 'architectures' ? 'rotate-180 text-[#9A7209]' : ''
                }`}
              />
            </button>

            <div
              className={
                openPanel === 'architectures'
                  ? 'grid gap-4 border-t border-zinc-200 bg-[#FAFAFA] p-6 md:grid-cols-3'
                  : 'hidden'
              }
            >
              {products.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold tabular-nums text-[#9A7209]">
                        {st.sku}
                      </span>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                        {st.categoryLabel}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-heading text-base font-bold tracking-[-0.02em] text-[#0B0D0E]">
                      {st.name}
                    </h3>
                    <dl className="mt-3 space-y-2 text-xs">
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-zinc-500">
                          Board Spec
                        </dt>
                        <dd className="font-medium text-[#0B0D0E]">{st.boardSpec}</dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-zinc-500">
                          Finish / Barrier
                        </dt>
                        <dd className="font-medium text-[#0B0D0E]">{st.barrierSpec}</dd>
                      </div>
                      <div className="flex justify-between pt-1 text-xs">
                        <span className="text-zinc-500">MOQ / Pallet:</span>
                        <span className="font-semibold tabular-nums text-[#0B0D0E]">
                          {st.moq.toLocaleString()} / {st.unitsPerPallet.toLocaleString()}
                        </span>
                      </div>
                    </dl>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectProduct(st.id)}
                    className="mt-4 w-full rounded-lg border border-[#0B0D0E] bg-[#FAFAFA] px-3 py-2 text-xs font-bold text-[#0B0D0E] transition hover:bg-[#0B0D0E] hover:text-[#DFBD69]"
                  >
                    Inspect Blueprint &amp; Specs →
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
