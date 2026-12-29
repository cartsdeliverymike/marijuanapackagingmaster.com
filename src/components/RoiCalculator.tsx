import React, { useMemo, useState } from 'react';
import { Calculator, Leaf, Ship, TrendingDown } from 'lucide-react';
import { StructureId, StructureSpec, STRUCTURES } from '../data/structures';

export interface RoiSnapshot {
  annualVolume: number;
  structureId: StructureId;
  market: 'US' | 'EU_UK' | 'CA';
  freightMode: 'ocean_ltl' | 'air';
  totalAnnualSavingsUsd: number;
  palletMultiplier: number;
}

interface RoiCalculatorProps {
  products?: StructureSpec[];
  selectedStructure: StructureId;
  onSelectStructure: (id: StructureId) => void;
  defaultVolume: number;
  onAttachRoiToQuote: (snapshot: RoiSnapshot) => void;
}

export const RoiCalculator: React.FC<RoiCalculatorProps> = ({
  products = STRUCTURES,
  selectedStructure,
  onSelectStructure,
  defaultVolume,
  onAttachRoiToQuote,
}) => {
  const [annualVolume, setAnnualVolume] = useState<number>(defaultVolume);
  const [market, setMarket] = useState<'US' | 'EU_UK' | 'CA'>('EU_UK');
  const [freightMode, setFreightMode] = useState<'ocean_ltl' | 'air'>('ocean_ltl');

  const activeSpec =
    products.find((s) => s.id === selectedStructure) ?? products[0] ?? STRUCTURES[0];

  const metrics = useMemo(() => {
    const glassUnitsPerPallet = 6300;
    const glassUnitGrams = 138;
    const glassBreakageRate = 0.032;
    const glassUnitCostWithCap = 0.72;

    const paperUnitsPerPallet = activeSpec.unitsPerPallet;
    const paperUnitGrams = activeSpec.unitWeightGrams;
    const paperBreakageRate = 0.001;

    const palletMultiplier = Number((paperUnitsPerPallet / glassUnitsPerPallet).toFixed(1));

    const freightPerGlassUnit = freightMode === 'air' ? 0.44 : 0.145;
    const freightPerPaperUnit =
      freightPerGlassUnit * (glassUnitsPerPallet / paperUnitsPerPallet) * 0.85 +
      (freightMode === 'air' ? 0.035 : 0.011);

    const annualFreightGlass = annualVolume * freightPerGlassUnit;
    const annualFreightPaper = annualVolume * freightPerPaperUnit;
    const freightSavingsUsd = Math.max(0, Math.round(annualFreightGlass - annualFreightPaper));

    const plasticMassTonnes = (annualVolume * 0.024) / 1000;
    const taxRatePerTonne = market === 'EU_UK' ? 490 : market === 'CA' ? 240 : 145;
    const plasticTaxAvoidedUsd = Math.round(
      plasticMassTonnes * taxRatePerTonne * (activeSpec.flatShipped ? 1.0 : 0.88)
    );

    const breakageGlassUsd = annualVolume * glassBreakageRate * glassUnitCostWithCap;
    const breakagePaperUsd = annualVolume * paperBreakageRate * activeSpec.priceRangeUsd[0];
    const breakageSavingsUsd = Math.max(0, Math.round(breakageGlassUsd - breakagePaperUsd));

    const totalAnnualSavingsUsd = freightSavingsUsd + plasticTaxAvoidedUsd + breakageSavingsUsd;
    const weightSavedKg = Math.round(((glassUnitGrams - paperUnitGrams) * annualVolume) / 1000);
    const glassPallets = Math.ceil(annualVolume / glassUnitsPerPallet);
    const paperPallets = Math.ceil(annualVolume / paperUnitsPerPallet);

    return {
      palletMultiplier,
      freightSavingsUsd,
      plasticTaxAvoidedUsd,
      breakageSavingsUsd,
      totalAnnualSavingsUsd,
      weightSavedKg,
      glassPallets,
      paperPallets,
      annualFreightGlass: Math.round(annualFreightGlass),
      annualFreightPaper: Math.round(annualFreightPaper),
    };
  }, [annualVolume, activeSpec, market, freightMode]);

  return (
    <section
      id="roi-calculator"
      className="luxury-paper-bg border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
              REAL-TIME FREIGHT &amp; PLASTIC-TAX ENGINE
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D] sm:text-4xl">
              Flat-Shipped Paper vs. Glass Jar Economics
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4F55] sm:text-base">
              Model inbound freight, 48×40 GMA pallet compression, breakage elimination, and EU
              PPWR / UK Plastic Packaging Tax savings against standard 90 ml glass jars.
            </p>
          </div>
          <div className="rounded-lg border border-[#D8D1C2] bg-[#FCFBF7] px-3 py-1.5 text-xs font-medium tabular-nums text-[#4A4F55]">
            Baseline: 90ml Glass Jar (138g · 6,300/pallet)
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Controls Panel */}
          <div className="rounded-2xl border border-[#DDD6C7] bg-[#FCFBF7] p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9E7B34]">
              <Calculator className="h-4 w-4 text-[#C5A059]" />
              <span>Input Parameters</span>
            </div>

            {/* Volume Slider */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <label htmlFor="roi-volume" className="text-xs font-semibold text-[#1C1E21]">
                  Annual Unit Volume
                </label>
                <span className="font-heading text-base font-bold tabular-nums tracking-[-0.02em] text-[#0F241D]">
                  {annualVolume.toLocaleString()} units/yr
                </span>
              </div>
              <input
                id="roi-volume"
                type="range"
                min={10000}
                max={2000000}
                step={10000}
                value={annualVolume}
                onChange={(e) => setAnnualVolume(Number(e.target.value))}
                className="cad-slider mt-3 w-full"
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[25000, 100000, 500000, 1000000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAnnualVolume(preset)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition ${
                      annualVolume === preset
                        ? 'bg-[#0F241D] text-[#DFC27C]'
                        : 'border border-[#DDD6C7] bg-[#F5F2EB] text-[#1C1E21] hover:border-[#C5A059]'
                    }`}
                  >
                    {preset >= 1000000 ? `${preset / 1000000}M` : `${preset / 1000}k`}
                  </button>
                ))}
              </div>
            </div>

            {/* Paper Structure Selector */}
            <div className="mt-6">
              <span className="text-xs font-semibold text-[#1C1E21]">
                Paper Packaging Architecture (Retail, Rigid &amp; CR)
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {products.map((st) => {
                  const isSelected = selectedStructure === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStructure(st.id)}
                      className={`rounded-lg border p-2 text-left transition ${
                        isSelected
                          ? 'border-[#0F241D] bg-[#0F241D] text-white shadow-sm'
                          : 'border-[#DDD6C7] bg-[#F5F2EB] text-[#1C1E21] hover:border-[#C5A059]'
                      }`}
                    >
                      <div
                        className={`text-[10px] font-semibold tabular-nums ${
                          isSelected ? 'text-[#C5A059]' : 'text-[#9E7B34]'
                        }`}
                      >
                        {st.sku}
                      </div>
                      <div
                        className={`mt-0.5 text-[11px] font-bold leading-tight ${
                          isSelected ? 'text-white' : 'text-[#0F241D]'
                        }`}
                      >
                        {st.shortName}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Market & Freight Mode */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <span className="text-xs font-semibold text-[#1C1E21]">
                  Regulatory / Tax Regime
                </span>
                <div className="mt-2 flex flex-col gap-1.5">
                  {[
                    { id: 'EU_UK', label: 'EU / UK (PPWR & PPT)' },
                    { id: 'US', label: 'US Multi-State EPR' },
                    { id: 'CA', label: 'Canada Excise' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMarket(opt.id as 'US' | 'EU_UK' | 'CA')}
                      className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition ${
                        market === opt.id
                          ? 'border-[#0F241D] bg-[#0F241D] font-bold text-[#DFC27C]'
                          : 'border-[#DDD6C7] bg-[#F5F2EB] text-[#1C1E21] hover:border-[#C5A059]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-[#1C1E21]">Primary Freight Mode</span>
                <div className="mt-2 flex flex-col gap-1.5">
                  {[
                    { id: 'ocean_ltl', label: 'Ocean + LTL Pallet' },
                    { id: 'air', label: 'Air / Express Parcel' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFreightMode(opt.id as 'ocean_ltl' | 'air')}
                      className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition ${
                        freightMode === opt.id
                          ? 'border-[#0F241D] bg-[#0F241D] font-bold text-[#DFC27C]'
                          : 'border-[#DDD6C7] bg-[#F5F2EB] text-[#1C1E21] hover:border-[#C5A059]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live Output Telemetry Dashboard (Deep Botanical Forest Green Contrast Card) */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#C5A059]/45 bg-[#0F241D] p-6 text-white shadow-paper lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/25 pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C5A059]">
                    Projected Annual Advantage
                  </span>
                  <div className="mt-1 font-heading text-3xl font-bold tabular-nums tracking-[-0.02em] text-white sm:text-4xl">
                    ${metrics.totalAnnualSavingsUsd.toLocaleString()}
                    <span className="ml-2 text-sm font-normal text-[#D6D3C9]">/ year</span>
                  </div>
                </div>
                <div className="rounded-xl border border-[#C5A059]/45 bg-[#0B1B15] px-3.5 py-2 text-right">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#C5A059]">
                    Pallet Density
                  </div>
                  <div className="font-heading text-xl font-bold tabular-nums tracking-[-0.02em] text-white">
                    {metrics.palletMultiplier}×
                  </div>
                </div>
              </div>

              {/* 3 Breakdown Cards */}
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#C5A059]/25 bg-[#0B1B15] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#D6D3C9]">
                    <Ship className="h-3.5 w-3.5 text-[#C5A059]" /> Freight Savings
                  </div>
                  <div className="mt-1.5 font-heading text-xl font-bold tabular-nums tracking-[-0.02em] text-[#DFC27C]">
                    ${metrics.freightSavingsUsd.toLocaleString()}
                  </div>
                  <div className="mt-1 text-[11px] tabular-nums text-[#A8B2AD]">
                    {metrics.paperPallets} vs {metrics.glassPallets} pallets/yr
                  </div>
                </div>

                <div className="rounded-xl border border-[#C5A059]/25 bg-[#0B1B15] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#D6D3C9]">
                    <Leaf className="h-3.5 w-3.5 text-emerald-400" /> Plastic Tax / EPR
                  </div>
                  <div className="mt-1.5 font-heading text-xl font-bold tabular-nums tracking-[-0.02em] text-emerald-400">
                    ${metrics.plasticTaxAvoidedUsd.toLocaleString()}
                  </div>
                  <div className="mt-1 text-[11px] text-[#A8B2AD]">
                    Mono-fiber tax exemption
                  </div>
                </div>

                <div className="rounded-xl border border-[#C5A059]/25 bg-[#0B1B15] p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#D6D3C9]">
                    <TrendingDown className="h-3.5 w-3.5 text-amber-400" /> Breakage Avoided
                  </div>
                  <div className="mt-1.5 font-heading text-xl font-bold tabular-nums tracking-[-0.02em] text-amber-300">
                    ${metrics.breakageSavingsUsd.toLocaleString()}
                  </div>
                  <div className="mt-1 text-[11px] tabular-nums text-[#A8B2AD]">
                    {metrics.weightSavedKg.toLocaleString()} kg mass eliminated
                  </div>
                </div>
              </div>

              {/* Visual Bar Comparison */}
              <div className="mt-6 space-y-3 rounded-xl border border-[#C5A059]/25 bg-[#0B1B15] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-300">90ml Glass Jar Annual Freight Burden</span>
                  <span className="font-semibold tabular-nums text-rose-400">
                    ${metrics.annualFreightGlass.toLocaleString()}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#16191D]">
                  <div className="h-full w-full rounded-full bg-rose-500/80" />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-300">{activeSpec.shortName} Freight Burden</span>
                  <span className="font-semibold tabular-nums text-[#DFBD69]">
                    ${metrics.annualFreightPaper.toLocaleString()}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#16191D]">
                  <div
                    style={{
                      width: `${Math.max(
                        6,
                        Math.min(
                          100,
                          Math.round(
                            (metrics.annualFreightPaper / Math.max(1, metrics.annualFreightGlass)) *
                              100
                          )
                        )
                      )}%`,
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-[#DFBD69] to-[#B8860B] transition-all duration-300"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-[#D4AF37]/20 pt-4 sm:flex-row sm:items-center">
              <p className="text-[11px] text-zinc-400">
                *Engineering estimate based on 48×40 GMA pallet cubic density &amp; regional EPR/PPT
                schedules.
              </p>
              <button
                type="button"
                onClick={() =>
                  onAttachRoiToQuote({
                    annualVolume,
                    structureId: selectedStructure,
                    market,
                    freightMode,
                    totalAnnualSavingsUsd: metrics.totalAnnualSavingsUsd,
                    palletMultiplier: metrics.palletMultiplier,
                  })
                }
                className="shrink-0 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[#DFBD69]"
              >
                Attach ROI Brief to Quote →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
