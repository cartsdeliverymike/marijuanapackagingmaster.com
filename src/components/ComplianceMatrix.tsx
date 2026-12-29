import React, { useState } from 'react';
import { CheckCircle2, FileCheck2, Globe2 } from 'lucide-react';
import { COMPLIANCE_ITEMS, ComplianceRegion } from '../data/compliance';

interface ComplianceMatrixProps {
  onRequestCompliancePacket: () => void;
}

export const ComplianceMatrix: React.FC<ComplianceMatrixProps> = ({
  onRequestCompliancePacket,
}) => {
  const [region, setRegion] = useState<ComplianceRegion>('ALL');

  const filtered =
    region === 'ALL'
      ? COMPLIANCE_ITEMS
      : COMPLIANCE_ITEMS.filter((item) => item.region === region);

  return (
    <section
      id="compliance-matrix"
      className="luxury-paper-bg border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left Sticky Summary, High-Contrast Filters & Audit Packet CTA */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
                MATERIAL SAFETY &amp; OPTIONAL CR COMPLIANCE
              </span>
              <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D] sm:text-4xl">
                Audit-Ready Material &amp; Regulatory Certifications
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4A4F55]">
                All standard retail cartons and rigid boxes ship with FSC paperboard &amp; PFAS-free
                FDA ink declarations; certified CR structures include signed CPSC 16 CFR 1700.20 and
                ISO 8317 lab certificates.
              </p>

              {/* High-Contrast Filter Pills */}
              <div className="mt-6 flex flex-wrap gap-2">
                {[
                  { id: 'ALL', label: 'All Standards (8)' },
                  { id: 'MATERIAL', label: 'PFAS-Free & FSC' },
                  { id: 'US', label: 'US Federal & State' },
                  { id: 'EU_UK', label: 'EU PPWR & ISO' },
                ].map((tab) => {
                  const isActive = region === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRegion(tab.id as ComplianceRegion)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        isActive
                          ? 'border-[#0B0D0E] bg-[#0B0D0E] text-[#DFBD69] shadow-sm'
                          : 'border-zinc-200 bg-white text-[#0B0D0E] hover:border-zinc-400'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Lab Packet CTA Card */}
              <div className="mt-7 rounded-2xl border border-[#C5A059]/40 bg-[#0F241D] p-5 text-white shadow-paper">
                <div className="text-xs font-bold uppercase tracking-wider text-[#C5A059]">
                  Compliance &amp; Material Packet
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#E6E2D8]">
                  Request FSC chain-of-custody, SGS PFAS-free ink reports, or signed 16 CFR
                  1700.20 / ISO 8317 certificates for your procurement team.
                </p>
                <button
                  type="button"
                  onClick={onRequestCompliancePacket}
                  className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-4 py-2.5 text-xs font-bold text-[#0F241D] shadow-gold transition hover:brightness-105"
                >
                  Request Audit Packet + NDA →
                </button>
              </div>
            </div>
          </div>

          {/* Right Scannable Compliance Rows */}
          <div className="space-y-3.5 lg:col-span-7">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-[#D4AF37]/70"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#0F241D] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#DFC27C]">
                      {item.code}
                    </span>
                    <span className="text-xs font-medium text-[#4A4F55]">{item.authority}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" /> {item.status}
                  </span>
                </div>

                <h3 className="mt-2.5 font-heading text-base font-bold tracking-[-0.02em] text-[#0F241D] sm:text-lg">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                  {item.engineeringDetail}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 text-xs">
                  <span className="text-zinc-500">
                    <Globe2 className="mr-1 inline h-3 w-3 text-[#9A7209]" />
                    Applies: <strong className="text-[#0B0D0E]">{item.appliesTo}</strong>
                  </span>
                  <span className="text-zinc-600">
                    <FileCheck2 className="mr-1 inline h-3 w-3 text-emerald-600" />
                    {item.verificationArtifact}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
