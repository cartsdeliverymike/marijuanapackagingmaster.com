import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import {
  fetchAdminVideoPipelineStatus,
  fetchMediaReferences,
  softDeleteAdminMedia,
  uploadAdminMedia,
} from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import { MediaAsset, MediaReference, VideoPipelineStatus } from '../../types/cms';
import { formatFileSize, UniversalDropzone } from '../UniversalDropzone';

interface AdminMediaTabProps {
  assets: MediaAsset[];
  onRefresh: () => Promise<void>;
  onOpenTrash?: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminMediaTab: React.FC<AdminMediaTabProps> = ({
  assets,
  onRefresh,
  onOpenTrash,
}) => {
  const { lang, t } = useAdminI18n();
  const [kindFilter, setKindFilter] = useState<'all' | 'image' | 'video'>('all');
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [activeFileSizeBytes, setActiveFileSizeBytes] = useState<number | null>(null);
  const [batchStatusText, setBatchStatusText] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [checkingUrl, setCheckingUrl] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    asset: MediaAsset;
    references: MediaReference[];
  } | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [pipelineStatus, setPipelineStatus] = useState<VideoPipelineStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminVideoPipelineStatus()
      .then((st) => {
        if (active) setPipelineStatus(st);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const hasPendingVideoJobs = useMemo(
    () =>
      assets.some(
        (a) =>
          a.videoOptimization?.status === 'queued' || a.videoOptimization?.status === 'processing'
      ),
    [assets]
  );

  useEffect(() => {
    if (!hasPendingVideoJobs) return;
    const timer = window.setInterval(() => {
      void onRefresh();
      void fetchAdminVideoPipelineStatus()
        .then((st) => setPipelineStatus(st))
        .catch(() => {});
    }, 3000);
    return () => window.clearInterval(timer);
  }, [hasPendingVideoJobs, onRefresh]);

  const filtered = useMemo(() => {
    if (kindFilter === 'all') return assets;
    return assets.filter((a) => a.kind === kindFilter);
  }, [assets, kindFilter]);

  const validateMediaFile = (file: File): string | null => {
    const isVideo =
      file.type.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(file.name);
    const isDoc =
      /\.(pdf|ai)$/i.test(file.name) ||
      file.type === 'application/pdf' ||
      file.type === 'application/postscript';
    const limit = isVideo
      ? 100 * 1024 * 1024
      : isDoc
      ? 25 * 1024 * 1024
      : 8 * 1024 * 1024;
    if (file.size > limit) {
      const actual = formatFileSize(file.size);
      const limitLabel = isVideo ? '100 MB' : isDoc ? '25 MB' : '8 MB';
      return lang === 'zh'
        ? `文件 "${file.name}"（${actual}）超过上限（${limitLabel}）。`
        : `File "${file.name}" (${actual}) exceeds the ${limitLabel} limit.`;
    }
    return null;
  };

  const handleFiles = async (incomingFiles: File[]) => {
    if (!incomingFiles || incomingFiles.length === 0) return;
    setUploadError(null);
    setUploading(true);
    setUploadProgress(0);
    const total = incomingFiles.length;
    const errors: string[] = [];
    let uploadedCount = 0;

    try {
      for (let idx = 0; idx < total; idx += 1) {
        const file = incomingFiles[idx];
        setActiveFileName(file.name);
        setActiveFileSizeBytes(file.size);
        setBatchStatusText(
          total > 1
            ? lang === 'zh'
              ? `批量 ${idx + 1} / ${total}`
              : `Batch ${idx + 1} / ${total}`
            : null
        );
        setUploadProgress(0);
        try {
          await uploadAdminMedia(file, (pct) => setUploadProgress(pct));
          uploadedCount += 1;
        } catch (err) {
          errors.push(
            `${file.name}: ${err instanceof Error ? err.message : 'Upload failed.'}`
          );
        }
      }
      if (uploadedCount > 0) {
        await onRefresh();
      }
      if (errors.length > 0) {
        setUploadError(errors.join(' | '));
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setActiveFileName(null);
      setActiveFileSizeBytes(null);
      setBatchStatusText(null);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRequestDelete = async (asset: MediaAsset) => {
    setUploadError(null);
    setCheckingUrl(asset.url);
    try {
      const references = await fetchMediaReferences(asset.url);
      setDeleteDialog({ asset, references });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Reference check failed.');
    } finally {
      setCheckingUrl(null);
    }
  };

  const handleConfirmMoveToTrash = async () => {
    if (!deleteDialog) return;
    setDeleting(true);
    try {
      await softDeleteAdminMedia(deleteDialog.asset.url);
      setDeleteDialog(null);
      await onRefresh();
      setToastMsg(t.media.movedToTrashToast);
      window.setTimeout(() => setToastMsg(null), 5000);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to move asset to Trash.');
      setDeleteDialog(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Dropzone */}
      <UniversalDropzone
        testId="admin-media-dropzone"
        inputTestId="admin-media-input"
        variant="light"
        lang={lang}
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml,video/mp4,video/webm,video/quicktime,.svg,.mov,.pdf,.ai"
        validateFile={validateMediaFile}
        uploading={uploading}
        progress={uploadProgress}
        activeFileName={activeFileName}
        activeFileSizeBytes={activeFileSizeBytes}
        batchStatusText={batchStatusText}
        error={uploadError}
        title={t.media.dropzoneTitle}
        subtitle={t.media.dropzoneHint}
        onFilesSelected={handleFiles}
      />

      {toastMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {toastMsg}
          </span>
          {onOpenTrash && (
            <button
              type="button"
              onClick={onOpenTrash}
              className="rounded-lg bg-[#0B0D0E] px-3 py-1 text-[11px] font-bold text-[#DFBD69] hover:brightness-110"
            >
              {t.media.openTrashLink} →
            </button>
          )}
        </div>
      )}

      {/* FFmpeg Auto-Transcode Engine Status Banner */}
      {pipelineStatus && (
        <div
          data-testid="ffmpeg-pipeline-status"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            pipelineStatus.ffmpeg.available
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Cpu
              className={`h-4 w-4 shrink-0 ${
                pipelineStatus.ffmpeg.available ? 'text-emerald-600' : 'text-amber-600'
              }`}
            />
            <span>
              {pipelineStatus.ffmpeg.available
                ? t.media.ffmpegReadyTitle
                : t.media.ffmpegMissingTitle}
            </span>
          </span>
          {(pipelineStatus.activeJob || pipelineStatus.queueLength > 0) && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D0E] px-2.5 py-0.5 text-[10.5px] font-bold text-[#DFBD69]">
              <Loader2 className="h-3 w-3 animate-spin" />
              {pipelineStatus.activeJob?.filename || ''} ({pipelineStatus.queueLength + (pipelineStatus.activeJob ? 1 : 0)})
            </span>
          )}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: `${t.media.filterAll} (${assets.length})` },
            {
              id: 'image',
              label: `${t.media.filterImages} (${assets.filter((a) => a.kind === 'image').length})`,
            },
            {
              id: 'video',
              label: `${t.media.filterVideos} (${assets.filter((a) => a.kind === 'video').length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id as 'all' | 'image' | 'video')}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                kindFilter === tab.id
                  ? 'border-[#0B0D0E] bg-[#0B0D0E] text-[#DFBD69]'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-zinc-500">{t.media.copyHint}</span>
      </div>

      {/* Asset Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((asset) => {
          const isChecking = checkingUrl === asset.url;
          return (
            <div
              key={`${asset.source}-${asset.url}`}
              data-testid={`media-card-${asset.name}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition hover:border-[#D4AF37]/60"
            >
              <div className="relative flex aspect-[4/3] items-center justify-center bg-[#0B0D0E]">
                {asset.kind === 'video' ? (
                  <video
                    src={asset.videoOptimization?.variants?.webHdMp4 || asset.url}
                    poster={asset.videoOptimization?.variants?.posterWebp}
                    muted
                    loop
                    playsInline
                    controls
                    className="h-full w-full object-cover"
                  />
                ) : asset.kind === 'document' ? (
                  <div className="flex flex-col items-center gap-2 text-[#DFBD69]">
                    <FileText className="h-10 w-10" />
                    <span className="text-[11px] font-bold uppercase">CAD FILE</span>
                  </div>
                ) : (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}

                {/* Top-Left Source / Kind Pill */}
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#0B0D0E]/90 px-2 py-0.5 text-[10px] font-bold text-[#DFBD69]">
                  {asset.kind === 'video' ? (
                    <Film className="h-2.5 w-2.5" />
                  ) : asset.kind === 'document' ? (
                    <FileText className="h-2.5 w-2.5" />
                  ) : (
                    <ImageIcon className="h-2.5 w-2.5" />
                  )}
                  {asset.source === 'factory-static' ? t.media.sourceBuiltin : t.media.sourceUploaded}
                </span>

                {/* Top-Right Trash Delete Button */}
                <button
                  type="button"
                  disabled={isChecking}
                  onClick={() => void handleRequestDelete(asset)}
                  data-testid="media-delete-btn"
                  data-asset-url={asset.url}
                  aria-label={`${t.media.deleteBtn} ${asset.name}`}
                  title={t.media.deleteBtn}
                  className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-400/50 bg-[#0B0D0E]/90 text-rose-400 shadow backdrop-blur-sm transition hover:border-rose-500 hover:bg-rose-600 hover:text-white disabled:opacity-60"
                >
                  {isChecking ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="truncate text-xs font-bold text-[#0B0D0E]"
                      title={asset.name}
                    >
                      {asset.name}
                    </div>
                    <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-zinc-700">
                      {formatBytes(asset.sizeBytes)}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] tabular-nums text-zinc-500">
                    {asset.url}
                  </div>
                  {asset.kind === 'video' && asset.videoOptimization && (
                    <div
                      data-testid={`media-opt-badge-${asset.name}`}
                      className="mt-1.5 flex flex-wrap items-center gap-1"
                    >
                      {asset.videoOptimization.status === 'ready' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {t.media.optReadyBadge}
                          {asset.videoOptimization.variants?.webHdMp4Bytes
                            ? ` · HD ${formatBytes(asset.videoOptimization.variants.webHdMp4Bytes)}`
                            : ''}
                          {asset.videoOptimization.variants?.previewMp4Bytes
                            ? ` · 480p ${formatBytes(asset.videoOptimization.variants.previewMp4Bytes)}`
                            : ''}
                        </span>
                      ) : asset.videoOptimization.status === 'queued' ||
                        asset.videoOptimization.status === 'processing' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          {t.media.optProcessingBadge}
                        </span>
                      ) : asset.videoOptimization.status === 'skipped_no_ffmpeg' ? (
                        <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                          {t.media.optDirectBadge}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          {t.media.optFailedBadge}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy(asset.url)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-[#FAFAFA] px-2.5 py-1.5 text-xs font-semibold text-[#0B0D0E] transition hover:border-[#0B0D0E]"
                >
                  {copiedUrl === asset.url ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" /> {t.media.copiedPath}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-[#9A7209]" /> {t.media.copyUrl}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reference-Check Delete Confirmation Modal */}
      {deleteDialog && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="media-delete-confirm-modal"
          onClick={() => setDeleteDialog(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0B0D0E] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className={`h-5 w-5 ${
                    deleteDialog.references.length > 0 ? 'text-amber-400' : 'text-[#DFBD69]'
                  }`}
                />
                <h3 className="font-heading text-sm font-bold text-white">
                  {deleteDialog.references.length > 0
                    ? t.media.confirmTitleReferenced
                    : t.media.confirmTitleSafe}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteDialog(null)}
                className="rounded-lg border border-white/15 p-1 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2.5 text-xs">
                <span className="truncate font-bold text-[#0B0D0E]">{deleteDialog.asset.name}</span>
                <span className="shrink-0 font-semibold tabular-nums text-zinc-500">
                  {formatBytes(deleteDialog.asset.sizeBytes)}
                </span>
              </div>

              {deleteDialog.references.length > 0 ? (
                <div
                  data-testid="media-reference-warning-box"
                  className="space-y-2 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-900"
                >
                  <p className="font-semibold leading-relaxed">{t.media.referencedWarningBody}</p>
                  <ul className="space-y-1 pl-4 font-bold">
                    {deleteDialog.references.map((ref, idx) => (
                      <li key={`${ref.scope}-${idx}`} className="list-disc">
                        {lang === 'zh' ? ref.labelZh : ref.labelEn}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-zinc-600">{t.media.safeDeleteBody}</p>
              )}

              <div className="flex justify-end gap-2 border-t border-zinc-100 pt-3">
                <button
                  type="button"
                  onClick={() => setDeleteDialog(null)}
                  className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700"
                >
                  {t.media.cancel}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  data-testid="media-confirm-trash-btn"
                  onClick={() => void handleConfirmMoveToTrash()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {deleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {deleteDialog.references.length > 0
                      ? t.media.moveAnywayBtn
                      : t.media.moveToTrashBtn}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
