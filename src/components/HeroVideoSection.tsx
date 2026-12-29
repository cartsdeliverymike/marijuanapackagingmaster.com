import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Factory,
  Layers,
  PackageCheck,
  Pause,
  Play,
} from 'lucide-react';
import { PersonaProfile } from '../data/personas';
import { ContactSettings, HeroSettings } from '../types/cms';
import { computeHeroOverlay } from '../utils/heroOverlay';

interface HeroVideoSectionProps {
  personaProfile: PersonaProfile;
  heroSettings?: HeroSettings;
  contactSettings?: ContactSettings;
  onOpenDrawer: (step: 1 | 2 | 3, includeSampleKit?: boolean) => void;
}

export const HeroVideoSection: React.FC<HeroVideoSectionProps> = ({
  personaProfile,
  heroSettings,
  contactSettings,
  onOpenDrawer,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const overlay = computeHeroOverlay(heroSettings?.overlayOpacity);

  const toggleVideo = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const rawVideoUrl = heroSettings?.videoUrl || '/media/factory-hero.mp4';
  const hdWebm = heroSettings?.videoOptimized?.webHdWebm;
  const hdMp4 = heroSettings?.videoOptimized?.webHdMp4;
  const hasCustomPoster =
    Boolean(heroSettings?.posterUrl) &&
    heroSettings?.posterUrl !== '/media/factory-hero-poster.jpg';
  const resolvedPoster = hasCustomPoster
    ? heroSettings!.posterUrl
    : heroSettings?.videoOptimized?.posterWebp ||
      heroSettings?.posterUrl ||
      '/media/factory-hero-poster.jpg';

  return (
    <section
      id="hero-factory"
      className="relative flex min-h-[82vh] flex-col justify-between overflow-hidden border-b border-[#D4AF37]/20 bg-[#0B0D0E] text-white lg:min-h-[88vh]"
    >
      {/* Full-Bleed Auto-Playing Muted Factory Video Background */}
      <video
        ref={videoRef}
        key={`${hdWebm || ''}|${hdMp4 || ''}|${rawVideoUrl}`}
        className="absolute inset-0 h-full w-full object-cover object-center opacity-100"
        poster={resolvedPoster}
        preload="auto"
        autoPlay
        muted
        loop
        playsInline
      >
        {hdWebm && <source src={hdWebm} type="video/webm" />}
        {hdMp4 && <source src={hdMp4} type="video/mp4" />}
        <source
          src={rawVideoUrl}
          type={rawVideoUrl.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4'}
        />
      </video>

      {/* Dynamic Left-Dark-to-Right-Transparent Gradient Overlay */}
      <div
        aria-hidden="true"
        data-testid="hero-video-overlay"
        data-overlay-opacity={overlay.pct}
        style={{ background: overlay.horizontalGradient }}
        className="absolute inset-0 transition-all duration-300"
      />
      <div
        aria-hidden="true"
        style={{ background: overlay.bottomGradient }}
        className="pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="product-gold-glow pointer-events-none absolute -right-24 top-1/4 h-[460px] w-[460px] rounded-full opacity-35 blur-2xl"
      />

      {/* Top Subtle Factory Status Strip */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 pt-6 sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#16191D]/80 px-3.5 py-1.5 backdrop-blur-md">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#DFBD69]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-100">
            {heroSettings?.factoryBadgeLabel || 'Direct Export Packaging Plant'} · {personaProfile.badge}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleVideo}
          aria-label={isPlaying ? 'Pause factory background video' : 'Play factory background video'}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#16191D]/80 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition hover:border-[#DFBD69] hover:text-white"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 text-[#DFBD69]" />
          ) : (
            <Play className="h-3.5 w-3.5 text-[#DFBD69]" />
          )}
          <span className="hidden sm:inline">{isPlaying ? 'Pause Reel' : 'Play Reel'}</span>
        </button>
      </div>

      {/* Main Centerpiece Headline & Brushed Gold CTAs */}
      <div className="relative z-10 mx-auto my-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#DFBD69] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
            <Factory className="h-4 w-4" />
            <span>
              {heroSettings?.eyebrow ||
                'Custom Retail Cartons, Rigid Gift Boxes & Certified CR Manufacturing'}
            </span>
          </div>

          <h1 className="mt-4 font-heading text-4xl font-bold leading-[1.08] tracking-[-0.02em] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)] sm:text-5xl lg:text-[54px]">
            {heroSettings?.headline || personaProfile.headline}
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-lg">
            {heroSettings?.subheadline || personaProfile.subheadline}
          </p>

          {/* Dual High-Contrast Champagne Gold CTAs */}
          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => onOpenDrawer(1, false)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-6 py-4 text-sm font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[#DFBD69]"
            >
              <span>{heroSettings?.primaryCtaLabel || 'Get Custom Quote'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenDrawer(2, true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#16191D]/85 px-6 py-4 text-sm font-bold text-[#DFBD69] backdrop-blur-md transition hover:bg-gradient-to-r hover:from-[#DFBD69] hover:to-[#B8860B] hover:text-[#0B0D0E] focus:outline-none focus:ring-2 focus:ring-[#DFBD69]"
            >
              <PackageCheck className="h-4 w-4" />
              <span>{heroSettings?.secondaryCtaLabel || 'Request Free Sample Kit'}</span>
            </button>

            <a
              href="#products"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:text-[#DFBD69]"
            >
              <span>Explore All 6 Packaging Lines</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Luxury Botanical Green + Gold KPI Bar */}
      <div className="relative z-10 border-t border-[#C5A059]/30 bg-[#0F241D]/92 backdrop-blur-md">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-4 sm:grid-cols-4 sm:px-6 lg:px-8">
          {personaProfile.primaryKpis.map((kpi) => (
            <div key={kpi.label} className="border-l-2 border-[#D4AF37]/75 pl-3">
              <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                {kpi.label}
              </div>
              <div className="mt-0.5 font-heading text-base font-bold tabular-nums tracking-[-0.02em] text-white sm:text-lg">
                {kpi.value}
              </div>
              <div className="text-[11px] text-zinc-400">{kpi.note}</div>
            </div>
          ))}
          <div className="border-l-2 border-[#DFBD69] pl-3">
            <div className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[#DFBD69]">
              <Layers className="h-3.5 w-3.5" /> Full-Line Capacity
            </div>
            <div className="mt-0.5 font-heading text-base font-bold tracking-[-0.02em] text-white sm:text-lg">
              {contactSettings?.defaultMoq || 'Retail · Rigid · CR'}
            </div>
            <div className="text-[11px] text-zinc-400">
              {contactSettings?.defaultLeadTimeDays || 'Cartons, Gift Boxes & CPSC CR'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
