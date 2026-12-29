import React from 'react';
import { ArrowUpRight, Building2, Check, Sparkles } from 'lucide-react';
import { PersonaProfile, PersonaType } from '../data/personas';
import { StructureId } from '../data/structures';

interface PersonaSectionProps {
  persona: PersonaType;
  profile: PersonaProfile;
  onPersonaChange: (p: PersonaType) => void;
  onSelectRecommended: (id: StructureId) => void;
}

export const PersonaSection: React.FC<PersonaSectionProps> = ({
  persona,
  profile,
  onPersonaChange,
  onSelectRecommended,
}) => {
  return (
    <section className="luxury-paper-bg border-b border-[#D8D1C2] py-14 text-[#1C1E21] lg:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#DDD6C7] bg-[#FCFBF7] p-6 shadow-sm lg:flex-row lg:items-center lg:p-8">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
                DUAL-PERSONA ENGINEERING TRACK
              </span>
              <div className="inline-flex rounded-lg border border-[#DDD6C7] bg-[#F5F2EB] p-0.5">
                <button
                  type="button"
                  onClick={() => onPersonaChange('brand')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    persona === 'brand'
                      ? 'bg-[#0F241D] text-[#DFC27C]'
                      : 'text-[#4A4F55] hover:text-[#0F241D]'
                  }`}
                >
                  <Sparkles className="h-3 w-3 text-[#C5A059]" /> Brand Owners
                </button>
                <button
                  type="button"
                  onClick={() => onPersonaChange('distributor')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    persona === 'distributor'
                      ? 'bg-[#0F241D] text-[#DFC27C]'
                      : 'text-[#4A4F55] hover:text-[#0F241D]'
                  }`}
                >
                  <Building2 className="h-3 w-3 text-[#C5A059]" /> Wholesale Distributors
                </button>
              </div>
            </div>

            <h3 className="mt-3 font-heading text-2xl font-bold tracking-[-0.02em] text-[#0F241D]">
              Configured for {profile.label}:{' '}
              <span className="font-medium text-[#4A4F55]">{profile.heroFocus}</span>
            </h3>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {profile.priorities.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#DDD6C7] bg-[#F5F2EB] p-4"
                >
                  <div className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9E7B34]" />
                    <div>
                      <div className="text-xs font-bold text-[#0F241D]">{item.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#4A4F55]">{item.detail}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="shrink-0 rounded-xl border border-[#C5A059]/40 bg-[#0F241D] p-5 text-white lg:w-80">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C5A059]">
              Recommended Architecture
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#E6E2D8]">
              {profile.recommendedReason}
            </p>
            <button
              type="button"
              onClick={() => onSelectRecommended(profile.recommendedSku)}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-3.5 py-2.5 text-xs font-bold text-[#0F241D] shadow-gold transition hover:brightness-105"
            >
              <span>Inspect &amp; Quote Recommended</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
