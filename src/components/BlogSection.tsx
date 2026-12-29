import React from 'react';
import { ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react';
import { BlogPost } from '../types/cms';
import { navigateTo } from '../utils/router';

interface BlogSectionProps {
  posts: BlogPost[];
  isDraftPreview?: boolean;
}

export const BlogSection: React.FC<BlogSectionProps> = ({
  posts,
  isDraftPreview = false,
}) => {
  const visiblePosts = isDraftPreview
    ? posts
    : posts.filter((p) => p.status === 'published');
  if (!visiblePosts.length) return null;

  return (
    <section
      id="insights"
      className="luxury-paper-bg border-b border-[#D8D1C2] py-16 text-[#1C1E21] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#9E7B34]">
              <BookOpen className="h-3.5 w-3.5" /> PACKAGING ENGINEERING &amp; COMPLIANCE INSIGHTS
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-[#0F241D] sm:text-4xl">
              Production Guides, Material Benchmarks &amp; Regulatory Updates
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4F55] sm:text-base">
              Deep-dive technical briefs published by our structural engineers covering custom folding
              cartons, rigid setup boxes, CPSC child-resistant lab testing, and EU/UK packaging tax
              strategy.
            </p>
          </div>
          <span className="text-xs font-medium tabular-nums text-zinc-500">
            {visiblePosts.length} Published Articles · Indexed for AI Search
          </span>
        </div>

        <div className="mt-10 grid gap-7 md:grid-cols-3">
          {visiblePosts.map((post) => {
            const formattedDate = new Date(post.publishedAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <article
                key={post.id}
                onClick={() =>
                  navigateTo(
                    `/blog/${encodeURIComponent(post.slug)}${
                      isDraftPreview ? '?preview=draft' : ''
                    }`
                  )
                }
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37] hover:shadow-paper"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B0D0E]">
                  <img
                    src={post.coverImageUrl}
                    alt={post.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full border border-[#D4AF37]/35 bg-[#0B0D0E]/90 px-2.5 py-1 text-[11px] font-semibold text-[#DFBD69] backdrop-blur-sm">
                    {post.category}
                  </span>
                  {isDraftPreview && post.status === 'draft' && (
                    <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-[#0B0D0E]">
                      DRAFT PREVIEW
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-3 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3 w-3 text-[#9A7209]" />
                        {formattedDate}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3 text-[#9A7209]" />
                        {post.readTimeMinutes} min read
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-heading text-lg font-bold leading-snug tracking-[-0.02em] text-[#0B0D0E] transition-colors group-hover:text-zinc-700">
                      {post.title}
                    </h3>

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-zinc-600">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-3.5">
                    <span className="text-xs font-medium text-zinc-600">{post.author}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B0D0E] group-hover:text-[#9A7209]">
                      Read Brief <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
