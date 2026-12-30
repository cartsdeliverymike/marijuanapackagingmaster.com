import React from 'react';
import { Building2, Compass, Sparkles } from 'lucide-react';
import { PersonaType } from '../data/personas';
import { BrandingSettings, SectionVisibility } from '../types/cms';
import { clampLogoHeight, resolveDarkSurfaceLogo } from '../utils/branding';

interface HeaderProps {
  persona: PersonaType;
  sectionVisibility?: SectionVisibility;
  branding?: BrandingSettings;
  companyName?: string;
  onPersonaChange: (p: PersonaType) => void;
  onOpenDrawer: (step?: 1 | 2 | 3, includeSampleKit?: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  persona,
  sectionVisibility,
  branding,
  companyName,
  onPersonaChange,
  onOpenDrawer,
}) => {
  const showPersonaSwitcher = sectionVisibility?.headerPersonaSwitcher !== false;
  const showRetail = sectionVisibility?.retailRigid !== false;
  const showCr = sectionVisibility?.crPackaging !== false;
  const showPrintOrLab =
    sectionVisibility?.printFinishes !== false ||
    sectionVisibility?.studio3D !== false ||
    sectionVisibility?.cadDielineLab !== false;
  const showFactory = sectionVisibility?.factoryTour !== false;
  const showRoi = sectionVisibility?.roiCalculator !== false;
  const showInsights = sectionVisibility?.blogInsights !== false;
  const headerLogoUrl = resolveDarkSurfaceLogo(branding);
  const logoHeightPx = clampLogoHeight(branding?.logoHeightPx);
  return (
    <header className="sticky top-0 z-40 border-b border-[#C5A059]/30 bg-[#0F241D]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <a href="#hero-factory" className="group flex shrink-0 items-center gap-2.5">
          {headerLogoUrl ? (
            <img
              data-testid="header-brand-logo"
              src={headerLogoUrl}
              alt={companyName || 'Marijuana Packaging Master'}
              style={{ height: `${logoHeightPx}px` }}
              className="w-auto max-w-[260px] object-contain transition-transform group-hover:scale-[1.02]"
            />
          ) : (
            <>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C5A059]/45 bg-[#0B1B15] text-[#C5A059] shadow-sm transition-transform group-hover:scale-105">
                <Compass className="h-5 w-5" />
              </div>
              <div className="whitespace-nowrap">
                <div className="font-heading text-sm font-bold tracking-[-0.02em] text-white">
                  {companyName || 'MARIJUANA PACKAGING MASTER'}
                </div>
                <p className="text-[10.5px] font-medium tracking-wide text-[#D6D3C9]">
                  One-Stop Custom Paper Packaging Plant
                </p>
              </div>
            </>
          )}
        </a>

        {/* Single-row Balanced Navigation */}
        <nav className="hidden items-center gap-4 whitespace-nowrap text-xs font-medium text-zinc-300 lg:flex xl:gap-5">
          {showRetail && (
            <a href="#retail-rigid" className="transition-colors hover:text-[#DFBD69]">
              Retail &amp; Rigid
            </a>
          )}
          {showCr && (
            <a href="#cr-packaging" className="transition-colors hover:text-[#DFBD69]">
              CR Packaging
            </a>
          )}
          {showPrintOrLab && (
            <a href="#print-finishes" className="transition-colors hover:text-[#DFBD69]">
              Print &amp; Finishes
            </a>
          )}
          {showFactory && (
            <a href="#factory-tour" className="transition-colors hover:text-[#DFBD69]">
              Factory Tour
            </a>
          )}
          {showRoi && (
            <a href="#roi-calculator" className="transition-colors hover:text-[#DFBD69]">
              ROI &amp; Specs
            </a>
          )}
          {showInsights && (
            <a href="#insights" className="transition-colors hover:text-[#DFBD69]">
              Insights
            </a>
          )}
        </nav>

        {/* Persona Switcher & Primary Brushed Gold Action */}
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          {showPersonaSwitcher && (
            <div
              role="group"
              aria-label="Buyer Persona Switcher"
              className="flex items-center rounded-lg border border-[#D4AF37]/25 bg-[#16191D] p-0.5"
            >
              <button
                type="button"
                onClick={() => onPersonaChange('brand')}
                className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-all ${
                  persona === 'brand'
                    ? 'bg-gradient-to-r from-[#DFBD69] to-[#B8860B] text-[#0B0D0E] shadow-sm'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Sparkles
                  className={`h-3 w-3 ${persona === 'brand' ? 'text-[#0B0D0E]' : 'text-[#DFBD69]'}`}
                />
                <span className="hidden sm:inline">Brand Owners</span>
                <span className="sm:hidden">Brand</span>
              </button>
              <button
                type="button"
                onClick={() => onPersonaChange('distributor')}
                className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-all ${
                  persona === 'distributor'
                    ? 'bg-gradient-to-r from-[#DFBD69] to-[#B8860B] text-[#0B0D0E] shadow-sm'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Building2
                  className={`h-3 w-3 ${
                    persona === 'distributor' ? 'text-[#0B0D0E]' : 'text-[#DFBD69]'
                  }`}
                />
                <span className="hidden sm:inline">Wholesale</span>
                <span className="sm:hidden">Bulk</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenDrawer(1, false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-3.5 py-2 text-xs font-bold text-[#0F241D] shadow-gold transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[#C5A059]"
          >
            <span>Get Custom Quote</span>
          </button>
        </div>
      </div>
    </header>
  );
};
