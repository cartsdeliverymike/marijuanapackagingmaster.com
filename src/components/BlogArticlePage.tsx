import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Clock, Download, PackageCheck, Tag, User } from 'lucide-react';
import { BLOG_SEED } from '../data/blogSeed';
import { fetchPublicBlogBySlug } from '../lib/api';
import { BlogPost } from '../types/cms';
import { navigateTo } from '../utils/router';

interface BlogArticlePageProps {
  slug: string;
  initialPosts: BlogPost[];
  previewDraft?: boolean;
  onOpenCadDesk: (includeSampleKit?: boolean) => void;
}

function renderInlineFormatting(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-obsidian">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function renderMarkdownBlocks(content: string): React.ReactNode {
  const blocks = content.split(/\n\n+/);
  return blocks.map((block, idx) => {
    const trimmed = block.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('## ')) {
      return (
        <h2 key={idx} className="mt-8 font-sans text-2xl font-bold text-obsidian">
          {trimmed.slice(3)}
        </h2>
      );
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={idx} className="mt-6 font-sans text-xl font-bold text-obsidian">
          {trimmed.slice(4)}
        </h3>
      );
    }

    const lines = trimmed.split('\n');
    if (lines.every((l) => l.trim().startsWith('- '))) {
      return (
        <ul key={idx} className="mt-4 space-y-2.5 rounded-xl border border-hemp-border bg-white p-5">
          {lines.map((line, li) => (
            <li key={li} className="flex items-start gap-2.5 text-sm leading-relaxed text-obsidian/85">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cad" />
              <span>{renderInlineFormatting(line.trim().slice(2))}</span>
            </li>
          ))}
        </ul>
      );
    }

    return (
      <p key={idx} className="mt-4 text-base leading-relaxed text-obsidian/85">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  });
}

export const BlogArticlePage: React.FC<BlogArticlePageProps> = ({
  slug,
  initialPosts,
  previewDraft = false,
  onOpenCadDesk,
}) => {
  const matchedInitial =
    initialPosts.find((p) => p.slug === slug) ||
    (!previewDraft ? BLOG_SEED.find((p) => p.slug === slug) : null) ||
    null;

  const [post, setPost] = useState<BlogPost | null>(matchedInitial);
  const [loading, setLoading] = useState<boolean>(!matchedInitial);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublicBlogBySlug(slug, previewDraft)
      .then((fetched) => {
        if (active) setPost(fetched);
      })
      .catch(() => {
        // Strictly hide draft articles when public/unauthenticated API returns 404
        if (active) {
          setPost((prev) =>
            prev && prev.slug === slug && prev.status === 'published' && !previewDraft
              ? null
              : prev
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, previewDraft]);

  useEffect(() => {
    if (!post) return;
    const prevTitle = document.title;
    document.title = post.seoTitle || `${post.title} | Marijuana Packaging Master`;

    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (metaDesc && post.seoDescription) {
      metaDesc.setAttribute('content', post.seoDescription);
    }

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'dynamic-article-jsonld';
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.seoDescription || post.excerpt,
      author: { '@type': 'Organization', name: post.author || 'Marijuana Packaging Master' },
      datePublished: post.publishedAt,
      dateModified: post.updatedAt || post.publishedAt,
      mainEntityOfPage: `https://marijuanapackagingmaster.com/blog/${post.slug}`,
    });
    document.head.appendChild(script);

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
      script.remove();
    };
  }, [post]);

  if (loading && !post) {
    return (
      <div className="min-h-screen bg-hemp px-4 py-20 text-center text-sm font-medium text-obsidian">
        Loading technical engineering brief...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-hemp px-4 py-20 text-center text-obsidian">
        <h1 className="font-heading text-2xl font-bold tracking-[-0.02em]">Article Not Found</h1>
        <p className="mt-2 text-sm text-obsidian/70">
          The requested insight slug ({slug}) is not published.
        </p>
        <button
          type="button"
          onClick={() => navigateTo('/')}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-obsidian px-5 py-3 text-xs font-bold text-hemp"
        >
          <ArrowLeft className="h-4 w-4 text-cad" /> Return to Packaging Portal
        </button>
      </div>
    );
  }

  const publishedDate = new Date(post.publishedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-hemp text-obsidian">
      {previewDraft && post.status === 'draft' && (
        <div
          data-testid="draft-preview-banner"
          className="sticky top-0 z-50 border-b border-amber-500/40 bg-amber-400 px-4 py-2 text-xs font-bold text-[#0B0D0E]"
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <span>
              ADMIN DRAFT PREVIEW: This article is currently a Draft and hidden from public visitors.
            </span>
            <button
              type="button"
              onClick={() => navigateTo('/admin')}
              className="rounded-lg bg-[#0B0D0E] px-3 py-1 text-[11px] font-bold text-[#DFBD69]"
            >
              Back to /admin
            </button>
          </div>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-hemp-border bg-hemp/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo('/')}
            className="inline-flex items-center gap-2 rounded-lg border border-hemp-border bg-white px-3 py-1.5 text-xs font-semibold text-obsidian transition hover:border-obsidian"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-cad" />
            <span>Back to Factory Portal</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenCadDesk(false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-obsidian px-3.5 py-2 text-xs font-bold text-hemp transition hover:bg-obsidian-light"
          >
            <Download className="h-3.5 w-3.5 text-cad" />
            <span>Get Free CAD Dieline</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="flex flex-wrap items-center gap-3 text-xs text-obsidian/70">
          <span className="rounded-full bg-obsidian px-3 py-1 font-semibold text-cad">
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-cad" /> {publishedDate}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-cad" /> {post.readTimeMinutes} min read
          </span>
          <span className="inline-flex items-center gap-1">
            <User className="h-3.5 w-3.5 text-cad" /> {post.author}
          </span>
        </div>

        <h1 className="mt-4 font-heading text-3xl font-bold leading-tight tracking-[-0.02em] text-obsidian sm:text-4xl lg:text-[42px]">
          {post.title}
        </h1>

        <p className="mt-4 text-lg leading-relaxed text-obsidian/75">{post.excerpt}</p>

        <div className="mt-8 overflow-hidden rounded-2xl border border-hemp-border bg-obsidian shadow-paper">
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="max-h-[420px] w-full object-cover"
          />
        </div>

        <article className="mt-10">{renderMarkdownBlocks(post.content)}</article>

        {post.tags.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-hemp-border pt-6">
            <Tag className="h-4 w-4 text-cad" />
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-hemp-border bg-white px-2.5 py-1 text-xs font-medium text-obsidian/80"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl border border-obsidian/20 bg-obsidian p-7 text-hemp sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-cad">
              Engineering &amp; Sample Desk
            </div>
            <h2 className="mt-1 font-heading text-xl font-bold tracking-[-0.02em] text-white">
              Need Custom CAD Dielines or a Physical Sample Kit?
            </h2>
            <p className="mt-1 text-xs text-hemp/75">
              Configure your carton, rigid box, or CR tube dimensions and dispatch a direct factory
              RFQ.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onOpenCadDesk(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-3 text-xs font-bold text-[#0B0D0E] shadow-gold"
            >
              <Download className="h-4 w-4" /> Get Custom Quote
            </button>
            <button
              type="button"
              onClick={() => onOpenCadDesk(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#16191D] px-4 py-3 text-xs font-bold text-[#DFBD69]"
            >
              <PackageCheck className="h-4 w-4" /> Request Free Sample Kit
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
