import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Package,
  RotateCcw,
  Ruler,
  Trash2,
  X,
} from 'lucide-react';
import {
  emptyAdminTrash,
  permanentDeleteAdminTrashItem,
  restoreAdminTrashItem,
} from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import { TrashEntityType, TrashItem } from '../../types/cms';

interface AdminTrashTabProps {
  items: TrashItem[];
  canPurge?: boolean;
  onRefresh: () => Promise<void>;
}

function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AdminTrashTab: React.FC<AdminTrashTabProps> = ({
  items,
  canPurge = true,
  onRefresh,
}) => {
  const { lang, t } = useAdminI18n();
  const [filter, setFilter] = useState<'all' | TrashEntityType>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emptying, setEmptying] = useState<boolean>(false);
  const [confirmTarget, setConfirmTarget] = useState<
    { mode: 'single'; item: TrashItem } | { mode: 'empty' } | null
  >(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: items.length,
      media: items.filter((i) => i.entityType === 'media').length,
      product: items.filter((i) => i.entityType === 'product').length,
      cad_template: items.filter((i) => i.entityType === 'cad_template').length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.entityType === filter);
  }, [items, filter]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 4000);
  };

  const handleRestore = async (item: TrashItem) => {
    setErrorMsg(null);
    setBusyId(item.id);
    try {
      await restoreAdminTrashItem(item.id);
      await onRefresh();
      showToast(t.trash.restoredToast);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmPurge = async () => {
    if (!confirmTarget) return;
    setErrorMsg(null);
    if (confirmTarget.mode === 'empty') {
      setEmptying(true);
      try {
        await emptyAdminTrash();
        setConfirmTarget(null);
        await onRefresh();
        showToast(t.trash.emptiedToast);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Empty trash failed.');
      } finally {
        setEmptying(false);
      }
      return;
    }

    const { item } = confirmTarget;
    setBusyId(item.id);
    try {
      await permanentDeleteAdminTrashItem(item.id);
      setConfirmTarget(null);
      await onRefresh();
      showToast(t.trash.purgedToast);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Permanent delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const renderTypeBadge = (item: TrashItem) => {
    if (item.entityType === 'media') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-sky-800">
          {item.mediaKind === 'video' ? (
            <Film className="h-3 w-3" />
          ) : item.mediaKind === 'document' ? (
            <FileText className="h-3 w-3" />
          ) : (
            <ImageIcon className="h-3 w-3" />
          )}
          {t.trash.typeMedia}
        </span>
      );
    }
    if (item.entityType === 'product') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-[#9A7209]">
          <Package className="h-3 w-3" />
          {t.trash.typeProduct}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
        <Ruler className="h-3 w-3" />
        {t.trash.typeCad}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/25 bg-[#0B0D0E] px-5 py-4 text-white">
        <div className="max-w-2xl">
          <h2 className="font-heading text-lg font-bold tracking-[-0.02em] text-white">
            {t.trash.pageTitle} ({items.length})
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-300">{t.trash.pageDesc}</p>
        </div>

        {canPurge && (
          <button
            type="button"
            disabled={items.length === 0 || emptying}
            onClick={() => setConfirmTarget({ mode: 'empty' })}
            data-testid="empty-trash-btn"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {emptying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            <span>{emptying ? t.trash.emptyingBtn : t.trash.emptyTrashBtn}</span>
          </button>
        )}
      </div>

      {!canPurge && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>{t.trash.noPurgePermHint}</span>
        </div>
      )}

      {toastMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `${t.trash.filterAll} (${counts.all})` },
            { id: 'media', label: `${t.trash.filterMedia} (${counts.media})` },
            { id: 'product', label: `${t.trash.filterProducts} (${counts.product})` },
            { id: 'cad_template', label: `${t.trash.filterCad} (${counts.cad_template})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-testid={`trash-filter-${tab.id}`}
            onClick={() => setFilter(tab.id)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold tabular-nums transition ${
              filter === tab.id
                ? 'border-[#0B0D0E] bg-[#0B0D0E] text-[#DFBD69]'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Item List / Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-100 text-zinc-400">
            <Trash2 className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-medium text-zinc-500">{t.trash.emptyState}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const displayTitle =
              lang === 'zh' ? item.titleZh || item.titleEn : item.titleEn || item.titleZh;
            const secondaryTitle =
              lang === 'zh' && item.titleEn && item.titleEn !== displayTitle ? item.titleEn : '';
            const isBusy = busyId === item.id;

            return (
              <div
                key={item.id}
                data-testid={`trash-card-${item.entityId}`}
                className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
              >
                <div className="relative flex aspect-[16/9] items-center justify-center bg-[#0B0D0E]">
                  {item.entityType === 'media' && item.mediaKind === 'video' ? (
                    <video
                      src={item.previewUrl}
                      muted
                      playsInline
                      className="h-full w-full object-cover opacity-80"
                    />
                  ) : item.entityType === 'media' && item.mediaKind === 'document' ? (
                    <div className="flex flex-col items-center gap-2 text-[#DFBD69]">
                      <FileText className="h-10 w-10" />
                      <span className="text-xs font-bold uppercase">CAD FILE</span>
                    </div>
                  ) : (
                    <img
                      src={item.previewUrl || '/media/product-folding-carton.jpg'}
                      alt={displayTitle}
                      className="h-full w-full object-cover opacity-85"
                    />
                  )}

                  <div className="absolute left-3 top-3">{renderTypeBadge(item)}</div>
                  {item.sizeBytes ? (
                    <span className="absolute right-3 top-3 rounded-full bg-black/80 px-2.5 py-0.5 text-[10.5px] font-bold tabular-nums text-white">
                      {formatBytes(item.sizeBytes)}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="line-clamp-1 font-heading text-sm font-bold text-[#0B0D0E]">
                      {displayTitle}
                    </h3>
                    {secondaryTitle && (
                      <div className="mt-0.5 truncate text-xs font-medium text-emerald-700">
                        {secondaryTitle}
                      </div>
                    )}
                    <div className="mt-1 truncate text-[11px] text-zinc-500">{item.subtitle}</div>
                    <div className="mt-1.5 text-[10.5px] tabular-nums text-zinc-400">
                      {t.trash.deletedAtPrefix}: {new Date(item.deletedAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-zinc-200 pt-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      data-testid="trash-restore-btn"
                      onClick={() => void handleRestore(item)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-600 hover:text-white disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5" />
                      )}
                      <span>{t.trash.restoreBtn}</span>
                    </button>

                    {canPurge && (
                      <button
                        type="button"
                        disabled={isBusy}
                        data-testid="trash-purge-btn"
                        onClick={() => setConfirmTarget({ mode: 'single', item })}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{t.trash.permanentDeleteBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Permanent Delete / Empty Trash Modal */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-2xl border border-rose-500/40 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#0B0D0E] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-rose-400" />
                <h3 className="font-heading text-sm font-bold text-white">
                  {confirmTarget.mode === 'empty'
                    ? t.trash.confirmEmptyTitle
                    : t.trash.confirmPermanentTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-lg border border-white/15 p-1 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {confirmTarget.mode === 'single' && (
                <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] px-3 py-2 text-xs font-bold text-[#0B0D0E]">
                  {lang === 'zh'
                    ? confirmTarget.item.titleZh || confirmTarget.item.titleEn
                    : confirmTarget.item.titleEn}
                </div>
              )}

              <p className="text-xs leading-relaxed text-zinc-600">
                {confirmTarget.mode === 'empty'
                  ? t.trash.confirmEmptyBody
                  : t.trash.confirmPermanentBody}
              </p>

              <div className="flex justify-end gap-2 border-t border-zinc-100 pt-3">
                <button
                  type="button"
                  onClick={() => setConfirmTarget(null)}
                  className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700"
                >
                  {t.trash.cancelBtn}
                </button>
                <button
                  type="button"
                  data-testid="trash-confirm-purge-btn"
                  onClick={() => void handleConfirmPurge()}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  {confirmTarget.mode === 'empty'
                    ? t.trash.confirmEmptyActionBtn
                    : t.trash.confirmActionBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
