import React, { useState } from 'react';
import {
  Edit3,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { deleteAdminBlogPost, saveAdminBlogPost, uploadAdminMedia } from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import { BlogPost, MediaAsset, PublishStatus } from '../../types/cms';
import { navigateTo } from '../../utils/router';
import { UniversalDropzone } from '../UniversalDropzone';
import { PublishStatusSwitch } from './PublishStatusSwitch';

interface AdminBlogTabProps {
  posts: BlogPost[];
  mediaAssets: MediaAsset[];
  onRefresh: () => Promise<void>;
}

const EMPTY_POST: Partial<BlogPost> = {
  title: '',
  slug: '',
  excerpt: '',
  content:
    '## Key Packaging Engineering Takeaways\n\nWrite detailed production specs, substrate comparisons, or state compliance guidance here.\n\n- Benefit 1: Flat-shipped pallet density\n- Benefit 2: PFAS-free soy ink & foil tolerances',
  coverImageUrl: '/media/factory-printing.jpg',
  category: 'Structural Engineering',
  tags: ['Custom Packaging', 'FSC Paperboard'],
  author: 'MPM Engineering Desk',
  readTimeMinutes: 5,
  seoTitle: '',
  seoDescription: '',
  status: 'draft',
};

function slugify(val: string): string {
  return val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const AdminBlogTab: React.FC<AdminBlogTabProps> = ({
  posts,
  mediaAssets,
  onRefresh,
}) => {
  const { lang, t } = useAdminI18n();
  const [editing, setEditing] = useState<Partial<BlogPost> | null>(null);
  const [tagsInput, setTagsInput] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingCover, setUploadingCover] = useState<boolean>(false);
  const [coverProgress, setCoverProgress] = useState<number>(0);
  const [coverFileName, setCoverFileName] = useState<string | null>(null);
  const [coverFileSize, setCoverFileSize] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const openEditor = (post?: BlogPost) => {
    setErrorMsg(null);
    setPickerOpen(false);
    if (post) {
      setEditing({ ...post });
      setTagsInput((post.tags || []).join(', '));
    } else {
      setEditing({ ...EMPTY_POST });
      setTagsInput((EMPTY_POST.tags || []).join(', '));
    }
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setUploadingCover(true);
    setCoverProgress(0);
    setCoverFileName(file.name);
    setCoverFileSize(file.size);
    try {
      const asset = await uploadAdminMedia(file, (pct) => setCoverProgress(pct));
      setEditing((prev) => (prev ? { ...prev, coverImageUrl: asset.url } : prev));
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingCover(false);
      setCoverProgress(0);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const tags = tagsInput
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
      await saveAdminBlogPost({
        ...editing,
        slug: editing.slug || slugify(editing.title || 'article'),
        tags,
      });
      await onRefresh();
      setEditing(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`${t.blog.deleteConfirmPrefix} "${title}"?`)) return;
    await deleteAdminBlogPost(id);
    await onRefresh();
  };

  const handleToggleStatus = async (post: BlogPost, next: PublishStatus) => {
    setTogglingId(post.id);
    setErrorMsg(null);
    try {
      await saveAdminBlogPost({
        ...post,
        status: next,
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setTogglingId(null);
    }
  };

  const imageAssets = mediaAssets.filter((a) => a.kind === 'image');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-[-0.02em] text-[#0B0D0E]">
            {t.blog.heading} ({posts.length})
          </h2>
          <p className="text-xs text-zinc-600">{t.blog.subheading}</p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-4 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105"
        >
          <Plus className="h-4 w-4" /> {t.blog.newArticleBtn}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
          >
            <div className="relative aspect-[16/9] bg-[#0B0D0E]">
              <img
                src={post.coverImageUrl}
                alt={post.title}
                className="h-full w-full object-cover"
              />
              <span
                className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  post.status === 'published'
                    ? 'bg-emerald-500 text-[#0B0D0E]'
                    : 'bg-amber-400 text-[#0B0D0E]'
                }`}
              >
                {post.status === 'published' ? t.blog.statusPublished : t.blog.statusDraft}
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <div className="text-[11px] font-semibold tabular-nums text-[#9A7209]">
                  {post.category} · {post.readTimeMinutes} {t.blog.minRead}
                </div>
                <h3 className="mt-1 line-clamp-2 font-heading text-base font-bold tracking-[-0.02em] text-[#0B0D0E]">
                  {post.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-zinc-600">{post.excerpt}</p>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-zinc-200 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <PublishStatusSwitch
                    status={post.status === 'published' ? 'published' : 'draft'}
                    busy={togglingId === post.id}
                    testId={`blog-status-switch-${post.id}`}
                    publishedLabel={t.publishControl.publishedBadge}
                    draftLabel={t.publishControl.draftBadge}
                    onChange={(next) => void handleToggleStatus(post, next)}
                  />
                  {post.status === 'draft' ? (
                    <button
                      type="button"
                      data-testid={`blog-preview-btn-${post.id}`}
                      onClick={() =>
                        navigateTo(`/blog/${encodeURIComponent(post.slug)}?preview=draft`)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                    >
                      <Eye className="h-3 w-3" /> {t.publishControl.previewDraftBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid={`blog-preview-btn-${post.id}`}
                      onClick={() => navigateTo(`/blog/${encodeURIComponent(post.slug)}`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B0D0E] hover:border-[#D4AF37]"
                    >
                      <ExternalLink className="h-3 w-3 text-[#9A7209]" /> {t.blog.viewBtn}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditor(post)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0B0D0E] bg-[#FAFAFA] px-3 py-2 text-xs font-bold text-[#0B0D0E] transition hover:bg-[#0B0D0E] hover:text-[#DFBD69]"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> {t.blog.editBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(post.id, post.title)}
                    aria-label={`Delete ${post.title}`}
                    className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Article Editor Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#FAFAFA] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 bg-[#0B0D0E] px-6 py-4 text-white">
              <div>
                <div className="text-[11px] font-semibold text-[#DFBD69]">
                  {t.blog.modalEyebrow}
                </div>
                <h3 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
                  {editing.id ? t.blog.modalEditTitle : t.blog.modalNewTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-white/20 p-2 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-6">
              {errorMsg && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-semibold text-rose-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.blog.headlineLabel}
                  </span>
                  <input
                    type="text"
                    required
                    value={editing.title || ''}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              title: nextTitle,
                              slug: prev.id ? prev.slug : slugify(nextTitle),
                            }
                          : prev
                      );
                    }}
                    placeholder={t.blog.headlinePlaceholder}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-sm font-semibold"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.blog.slugLabel}
                  </span>
                  <input
                    type="text"
                    required
                    value={editing.slug || ''}
                    onChange={(e) =>
                      setEditing((prev) =>
                        prev ? { ...prev, slug: slugify(e.target.value) } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                  />
                </label>

                <div className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.blog.statusCategoryLabel}
                  </span>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <PublishStatusSwitch
                      size="md"
                      testId="blog-modal-status-switch"
                      status={editing.status === 'published' ? 'published' : 'draft'}
                      publishedLabel={t.publishControl.publishedBadge}
                      draftLabel={t.publishControl.draftBadge}
                      onChange={(next) =>
                        setEditing((prev) => (prev ? { ...prev, status: next } : prev))
                      }
                    />
                    <input
                      type="text"
                      value={editing.category || ''}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, category: e.target.value } : prev
                        )
                      }
                      placeholder="Engineering"
                      className="min-w-[140px] flex-1 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                    />
                  </div>
                </div>

                {/* Cover Image Upload & Picker */}
                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                      {t.blog.coverImageLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPickerOpen((v) => !v)}
                      className="text-xs font-semibold text-[#9A7209] hover:underline"
                    >
                      {t.blog.pickFromLibrary}
                    </button>
                  </div>
                  <div className="mt-1.5 space-y-2">
                    <UniversalDropzone
                      testId="blog-cover-dropzone"
                      inputTestId="blog-cover-input"
                      variant="light"
                      lang={lang}
                      compact
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      maxSizeBytes={8 * 1024 * 1024}
                      maxSizeLabel="8 MB"
                      uploading={uploadingCover}
                      progress={coverProgress}
                      activeFileName={coverFileName}
                      activeFileSizeBytes={coverFileSize}
                      title={t.blog.uploadCover}
                      subtitle="JPG, PNG, WEBP, AVIF (max 8 MB)"
                      onFilesSelected={(files) => {
                        if (files[0]) void handleCoverUpload(files[0]);
                      }}
                    />
                    <input
                      type="text"
                      value={editing.coverImageUrl || ''}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, coverImageUrl: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                    />
                  </div>
                  {pickerOpen && (
                    <div className="mt-2 grid max-h-28 grid-cols-3 gap-1.5 overflow-y-auto rounded-lg border border-[#D4AF37]/40 bg-[#FAFAFA] p-2 sm:grid-cols-6">
                      {imageAssets.map((a) => (
                        <button
                          key={a.url}
                          type="button"
                          onClick={() => {
                            setEditing((prev) =>
                              prev ? { ...prev, coverImageUrl: a.url } : prev
                            );
                            setPickerOpen(false);
                          }}
                          className="truncate rounded border border-zinc-200 bg-white px-2 py-1 text-[10px] hover:border-[#D4AF37]"
                        >
                          {a.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.blog.excerptLabel}
                  </span>
                  <textarea
                    rows={2}
                    value={editing.excerpt || ''}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, excerpt: e.target.value } : prev))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.blog.contentLabel}
                  </span>
                  <textarea
                    rows={7}
                    value={editing.content || ''}
                    onChange={(e) =>
                      setEditing((prev) => (prev ? { ...prev, content: e.target.value } : prev))
                    }
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs leading-relaxed"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.blog.tagsLabel}
                  </span>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                    {t.blog.readTimeAuthorLabel}
                  </span>
                  <div className="mt-1 grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={editing.readTimeMinutes ?? 5}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, readTimeMinutes: Number(e.target.value) } : prev
                        )
                      }
                      className="rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs tabular-nums"
                    />
                    <input
                      type="text"
                      value={editing.author || ''}
                      onChange={(e) =>
                        setEditing((prev) => (prev ? { ...prev, author: e.target.value } : prev))
                      }
                      className="col-span-2 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-2 text-xs"
                    />
                  </div>
                </label>
              </div>

              {/* SEO Metadata & Google SERP Preview */}
              <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B0D0E]">
                  <Search className="h-3.5 w-3.5 text-[#9A7209]" /> {t.blog.seoBoxTitle}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="tabular-nums text-[11px] text-zinc-600">
                      {t.blog.seoMetaTitle} (
                      {(editing.seoTitle || editing.title || '').length}/65 {t.blog.charsSuffix})
                    </span>
                    <input
                      type="text"
                      value={editing.seoTitle || ''}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, seoTitle: e.target.value } : prev
                        )
                      }
                      placeholder={editing.title || 'SEO Title'}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="tabular-nums text-[11px] text-zinc-600">
                      {t.blog.seoMetaDesc} (
                      {(editing.seoDescription || editing.excerpt || '').length}/160{' '}
                      {t.blog.charsSuffix})
                    </span>
                    <input
                      type="text"
                      value={editing.seoDescription || ''}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev ? { ...prev, seoDescription: e.target.value } : prev
                        )
                      }
                      placeholder={editing.excerpt || 'Meta description for search snippets'}
                      className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-1.5 text-xs"
                    />
                  </label>
                </div>

                {/* SERP Snippet Box */}
                <div className="rounded-lg border border-zinc-200 bg-[#FAFAFA] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-700">
                    <Globe className="h-3 w-3" />
                    marijuanapackagingmaster.com/blog/{editing.slug || 'article-slug'}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-blue-700">
                    {editing.seoTitle || editing.title || t.blog.serpFallbackTitle}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-xs text-zinc-600">
                    {editing.seoDescription || editing.excerpt || t.blog.serpFallbackDesc}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-[#0B0D0E]"
                >
                  {t.blog.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#DFBD69] to-[#B8860B] px-5 py-2.5 text-xs font-bold text-[#0B0D0E] shadow-gold hover:brightness-105 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{t.blog.savePublish}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
