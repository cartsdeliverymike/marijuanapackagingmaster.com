import React, { useState } from 'react';
import { Bot, ChevronDown, ExternalLink } from 'lucide-react';
import { FAQ_ENTRIES, FaqEntry } from '../data/faq';

interface GeoFaqSectionProps {
  faqs?: FaqEntry[];
  isDraftPreview?: boolean;
}

export const GeoFaqSection: React.FC<GeoFaqSectionProps> = ({
  faqs,
  isDraftPreview = false,
}) => {
  const sourceFaqs = Array.isArray(faqs) ? faqs : FAQ_ENTRIES;
  const faqItems = isDraftPreview
    ? sourceFaqs
    : sourceFaqs.filter((f) => f.status !== 'draft');
  const [openId, setOpenId] = useState<string>(faqItems[0]?.id ?? '');

  if (faqItems.length === 0) return null;

  return (
    <section
      id="geo-faq"
      className="hemp-grain border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left GEO & llms.txt Summary */}
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
              TECHNICAL FAQ &amp; GEO INDEX
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D]">
              Engineering Answers &amp; Machine-Readable Specs
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600">
              All technical facts below are synchronized with embedded{' '}
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-semibold text-[#0B0D0E]">
                FAQPage
              </span>{' '}
              &amp;{' '}
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-semibold text-[#0B0D0E]">
                Product
              </span>{' '}
              JSON-LD schemas and exposed via our root AI crawler index.
            </p>

            <div className="mt-6 rounded-2xl border border-[#C5A059]/40 bg-[#0F241D] p-5 text-white shadow-paper">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-[#C5A059]">
                <Bot className="h-4 w-4" />
                <span>AI SEARCH ENGINE INDEX (/llms.txt)</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#E6E2D8]">
                Direct plain-text specification feed formatted for Perplexity, ChatGPT Search,
                Claude, and Google AI Overviews.
              </p>
              <a
                href="/llms.txt"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059]/45 bg-[#0B1B15] px-3 py-2 text-xs font-semibold text-[#DFC27C] transition hover:bg-gradient-to-r hover:from-[#DFC27C] hover:to-[#A67E35] hover:text-[#0F241D]"
              >
                <span>Inspect /llms.txt</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Right FAQ Accordion */}
          <div className="space-y-3 lg:col-span-7">
            {faqItems.map((faq) => {
              const isOpen = openId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="overflow-hidden rounded-xl border border-zinc-200 bg-[#FAFAFA] shadow-sm"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? '' : faq.id)}
                    className="flex w-full items-start justify-between gap-4 p-5 text-left transition hover:bg-white"
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A7209]">
                        {faq.tag}
                      </span>
                      {isDraftPreview && faq.status === 'draft' && (
                        <span className="ml-2 rounded-full bg-amber-300 px-2 py-0.5 text-[9.5px] font-bold text-[#0B0D0E]">
                          DRAFT PREVIEW
                        </span>
                      )}
                      <h3 className="mt-1 font-heading text-sm font-bold tracking-[-0.02em] text-[#0B0D0E] sm:text-base">
                        {faq.question}
                      </h3>
                    </div>
                    <ChevronDown
                      className={`mt-1 h-5 w-5 shrink-0 text-zinc-500 transition-transform ${
                        isOpen ? 'rotate-180 text-[#9A7209]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-zinc-200 bg-white px-5 py-4 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
