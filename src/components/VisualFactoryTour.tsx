import React, { useState } from 'react';
import { CheckCircle2, Expand, Factory, PlayCircle, Video, X } from 'lucide-react';
import { FACTORY_TOUR_ITEMS, FactoryTourItem } from '../data/factoryTour';

interface VisualFactoryTourProps {
  stations?: FactoryTourItem[];
  onScheduleAudit: () => void;
}

export const VisualFactoryTour: React.FC<VisualFactoryTourProps> = ({
  stations,
  onScheduleAudit,
}) => {
  const [activeStation, setActiveStation] = useState<FactoryTourItem | null>(null);
  const items = stations && stations.length > 0 ? stations : FACTORY_TOUR_ITEMS;

  return (
    <section
      id="factory-tour"
      className="luxury-paper-bg border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
              <Factory className="h-3.5 w-3.5" /> VISUAL FACTORY TOUR
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D] sm:text-4xl">
              Immersive Digital Factory Audit
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4F55] sm:text-base">
              Step directly onto our ISO-clean production floor: 8-color offset presses,
              high-speed spiral winding lines, digital CPSC torque labs, and flat-pack pallet
              staging.
            </p>
          </div>
          <button
            type="button"
            onClick={onScheduleAudit}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-5 py-3 text-xs font-bold text-[#0F241D] shadow-gold transition hover:brightness-105"
          >
            <Video className="h-4 w-4" />
            <span>Book Live Video Factory Audit</span>
          </button>
        </div>

        {/* Asymmetric Masonry / Waterfall Media Grid */}
        <div className="mt-10 grid auto-rows-[230px] gap-4 md:grid-cols-3 lg:auto-rows-[250px]">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveStation(item)}
              className={`group relative overflow-hidden rounded-2xl border border-zinc-200 bg-[#0B0D0E] text-left shadow-sm transition-all hover:border-[#D4AF37] hover:shadow-paper focus:outline-none focus:ring-2 focus:ring-[#D4AF37] ${item.gridSpanClass}`}
            >
              {item.mediaType === 'video' && item.videoUrl ? (
                <video
                  poster={item.videoOptimized?.posterWebp || item.imageUrl}
                  preload="metadata"
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                >
                  {item.videoOptimized?.webHdWebm && (
                    <source src={item.videoOptimized.webHdWebm} type="video/webm" />
                  )}
                  {item.videoOptimized?.webHdMp4 && (
                    <source src={item.videoOptimized.webHdMp4} type="video/mp4" />
                  )}
                  <source
                    src={item.videoUrl}
                    type={
                      item.videoUrl.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4'
                    }
                  />
                </video>
              ) : (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              )}

              {/* Gradient Readability Mask */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B0D0E] via-[#0B0D0E]/45 to-transparent opacity-90 transition-opacity group-hover:opacity-95"
              />

              {/* Top Badges */}
              <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#0B0D0E]/85 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#DFBD69] backdrop-blur-sm">
                  {item.mediaType === 'video' && <PlayCircle className="h-3 w-3" />}
                  {item.stationCode}
                </span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D4AF37]/30 bg-[#0B0D0E]/80 text-white backdrop-blur-sm transition group-hover:border-[#DFBD69] group-hover:bg-gradient-to-r group-hover:from-[#DFBD69] group-hover:to-[#B8860B] group-hover:text-[#0B0D0E]">
                  <Expand className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Bottom Caption & Metric */}
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-zinc-300">{item.subtitle}</div>
                    <h3 className="mt-0.5 font-heading text-base font-bold tracking-[-0.02em] text-white sm:text-lg">
                      {item.title}
                    </h3>
                  </div>
                  <div className="shrink-0 rounded-lg border border-[#D4AF37]/30 bg-[#0B0D0E]/90 px-2.5 py-1.5 text-right backdrop-blur-sm">
                    <div className="text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                      {item.metricLabel}
                    </div>
                    <div className="text-xs font-bold tabular-nums text-[#DFBD69]">
                      {item.metricValue}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activeStation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeStation.title}
          onClick={() => setActiveStation(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#0B0D0E] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 px-5 py-3.5">
              <div>
                <div className="text-[11px] font-semibold tracking-wide text-[#DFBD69]">
                  {activeStation.stationCode}
                </div>
                <h3 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
                  {activeStation.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStation(null)}
                aria-label="Close factory station lightbox"
                className="rounded-lg border border-[#D4AF37]/30 p-2 text-zinc-300 hover:bg-[#16191D] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-6 overflow-y-auto p-5 md:grid-cols-12">
              <div className="overflow-hidden rounded-xl border border-[#D4AF37]/20 bg-black md:col-span-7">
                {activeStation.mediaType === 'video' && activeStation.videoUrl ? (
                  <video
                    src={activeStation.videoUrl}
                    poster={activeStation.imageUrl}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="h-full max-h-[380px] w-full object-cover"
                  />
                ) : (
                  <img
                    src={activeStation.imageUrl}
                    alt={activeStation.title}
                    className="h-full max-h-[380px] w-full object-cover"
                  />
                )}
              </div>

              <div className="flex flex-col justify-between md:col-span-5">
                <div>
                  <div className="inline-block rounded-lg border border-[#D4AF37]/40 bg-[#16191D] px-3 py-1 text-xs font-bold tabular-nums text-[#DFBD69]">
                    {activeStation.metricLabel}: {activeStation.metricValue}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                    {activeStation.caption}
                  </p>
                  <ul className="mt-4 space-y-2.5 border-t border-[#D4AF37]/20 pt-4 text-xs text-zinc-300">
                    {activeStation.specs.map((sp) => (
                      <li key={sp} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#DFBD69]" />
                        <span>{sp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveStation(null);
                    onScheduleAudit();
                  }}
                  className="mt-6 w-full rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold transition hover:brightness-105"
                >
                  Schedule Live Video Factory Audit →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
