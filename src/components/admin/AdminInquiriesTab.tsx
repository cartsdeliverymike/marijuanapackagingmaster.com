import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Mail,
  MessageCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { deleteAdminInquiry, updateAdminInquiry } from '../../lib/api';
import { useAdminI18n } from '../../locales/adminI18n';
import {
  annotateBarrierType,
  annotateBoardStock,
  annotateEmailStatus,
  annotatePersona,
  annotateProductName,
  extractCraftHintsFromNotes,
} from '../../locales/packagingGlossary';
import { InquiryRecord, InquiryStatus } from '../../types/cms';
import { triggerTextDownload } from '../../utils/dielineSvg';

interface AdminInquiriesTabProps {
  inquiries: InquiryRecord[];
  onRefresh: () => Promise<void>;
}

export const AdminInquiriesTab: React.FC<AdminInquiriesTabProps> = ({
  inquiries,
  onRefresh,
}) => {
  const { lang, t } = useAdminI18n();
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [search, setSearch] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(inquiries[0]?.id || null);
  const [notesDraft, setNotesDraft] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [emailPreviewOpen, setEmailPreviewOpen] = useState<boolean>(false);

  const statusMeta: Record<InquiryStatus, { label: string; badgeClass: string }> = {
    new: { label: t.inquiries.statusNew, badgeClass: 'bg-amber-500/15 text-[#9A7209] border-amber-500/40' },
    quoted: {
      label: t.inquiries.statusQuoted,
      badgeClass: 'bg-sky-500/15 text-sky-800 border-sky-500/30',
    },
    sample_sent: {
      label: t.inquiries.statusSampleSent,
      badgeClass: 'bg-purple-500/15 text-purple-800 border-purple-500/30',
    },
    won: {
      label: t.inquiries.statusWon,
      badgeClass: 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30',
    },
    archived: {
      label: t.inquiries.statusArchived,
      badgeClass: 'bg-zinc-200 text-zinc-700 border-zinc-300',
    },
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== 'all' && inq.status !== statusFilter) return false;
      if (!q) return true;
      return [
        inq.inquiryCode,
        inq.contactName,
        inq.companyName,
        inq.email,
        inq.sku,
        inq.productName,
        inq.shippingCity,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [inquiries, statusFilter, search]);

  const activeInquiry =
    filtered.find((i) => i.id === selectedId) ||
    inquiries.find((i) => i.id === selectedId) ||
    filtered[0] ||
    null;

  const selectInquiry = (inq: InquiryRecord) => {
    setSelectedId(inq.id);
    setNotesDraft(inq.adminNotes || '');
  };

  const handleStatusChange = async (id: string, nextStatus: InquiryStatus) => {
    setSaving(true);
    try {
      await updateAdminInquiry(id, { status: nextStatus });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!activeInquiry) return;
    setSaving(true);
    try {
      await updateAdminInquiry(activeInquiry.id, { adminNotes: notesDraft });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.inquiries.deleteConfirm)) return;
    await deleteAdminInquiry(id);
    setSelectedId(null);
    await onRefresh();
  };

  const handleExportCsv = () => {
    const header = [
      'InquiryCode',
      'Date',
      'Status',
      'Persona',
      'SKU',
      'ProductName',
      'Dimensions',
      'Quantity',
      'UnitPriceUSD',
      'SampleKit',
      'NDA',
      'ContactName',
      'Company',
      'Email',
      'Phone',
      'ShippingCity',
      'EmailStatus',
    ];
    const rows = filtered.map((i) =>
      [
        i.inquiryCode,
        i.createdAt,
        i.status,
        i.persona,
        i.sku,
        annotateProductName(i.productName, i.structureId, lang),
        i.dimensionsLabel,
        i.quantity,
        i.estimatedUnitPrice,
        i.includeSampleKit ? 'Yes' : 'No',
        i.ndaExecuted ? 'Yes' : 'No',
        i.contactName,
        i.companyName,
        i.email,
        i.phone,
        i.shippingCity,
        i.emailStatus,
      ]
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    );
    triggerTextDownload(
      `mpm-inquiries-${new Date().toISOString().slice(0, 10)}.csv`,
      [header.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
  };

  const bulkCount = inquiries.filter((i) => i.quantity >= 50000).length;
  const sampleCount = inquiries.filter((i) => i.includeSampleKit).length;
  const newCount = inquiries.filter((i) => i.status === 'new').length;

  const detectedCraftHints = useMemo(() => {
    if (!activeInquiry) return [];
    return extractCraftHintsFromNotes(
      `${activeInquiry.notes || ''} ${activeInquiry.productName || ''}`
    );
  }, [activeInquiry]);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t.inquiries.kpiTotal, value: inquiries.length, note: t.inquiries.kpiTotalNote },
          { label: t.inquiries.kpiNew, value: newCount, note: t.inquiries.kpiNewNote },
          { label: t.inquiries.kpiSample, value: sampleCount, note: t.inquiries.kpiSampleNote },
          { label: t.inquiries.kpiBulk, value: bulkCount, note: t.inquiries.kpiBulkNote },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="tabular-nums text-xs font-medium text-zinc-500">{kpi.label}</div>
            <div className="mt-1 font-heading text-2xl font-bold tabular-nums text-[#0B0D0E]">
              {kpi.value}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500">{kpi.note}</div>
          </div>
        ))}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'new', 'quoted', 'sample_sent', 'won', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'border-[#0B0D0E] bg-[#0B0D0E] text-[#DFBD69]'
                  : 'border-zinc-200 bg-[#FAFAFA] text-zinc-700 hover:border-zinc-400'
              }`}
            >
              {st === 'all' ? t.inquiries.statusAll : statusMeta[st].label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.inquiries.searchPlaceholder}
              className="rounded-lg border border-zinc-200 bg-[#FAFAFA] py-1.5 pl-8 pr-3 text-xs text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B0D0E] bg-white px-3 py-1.5 text-xs font-bold text-[#0B0D0E] hover:bg-zinc-100"
          >
            <Download className="h-3.5 w-3.5 text-[#9A7209]" /> {t.inquiries.exportCsv}
          </button>
        </div>
      </div>

      {/* Main Split View: Inquiry List + Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm lg:col-span-7">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-500">{t.inquiries.emptyList}</div>
          ) : (
            <div className="divide-y divide-zinc-200">
              {filtered.map((inq) => {
                const isSelected = activeInquiry?.id === inq.id;
                const statusInfo = statusMeta[inq.status] || statusMeta.new;
                return (
                  <button
                    key={inq.id}
                    type="button"
                    onClick={() => selectInquiry(inq)}
                    className={`flex w-full items-start justify-between gap-4 p-4 text-left transition ${
                      isSelected
                        ? 'bg-[#0B0D0E] text-white'
                        : 'bg-white text-[#0B0D0E] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold tabular-nums text-[#DFBD69]">
                          {inq.inquiryCode}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            isSelected
                              ? 'border-[#D4AF37]/40 bg-[#16191D] text-[#DFBD69]'
                              : statusInfo.badgeClass
                          }`}
                        >
                          {statusInfo.label}
                        </span>
                        {inq.includeSampleKit && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-500">
                            {t.inquiries.sampleKitTag}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 truncate font-sans text-sm font-bold">
                        {inq.companyName || inq.contactName}{' '}
                        <span className="font-normal opacity-75">({inq.contactName})</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] tabular-nums opacity-80">
                        <span className="font-semibold">{inq.sku}</span>
                        <span>· {annotateProductName(inq.productName, inq.structureId, lang)}</span>
                        <span>· {inq.dimensionsLabel}</span>
                        <span>
                          · {inq.quantity.toLocaleString()} {t.inquiries.unitsSuffix}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right text-[11px] tabular-nums">
                      <div className="opacity-70">
                        {new Date(inq.createdAt).toLocaleDateString()}
                      </div>
                      <div className="mt-1 font-semibold text-[#DFBD69]">
                        ${inq.estimatedUnitPrice.toFixed(3)}
                        {t.inquiries.unitPriceSuffix}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Inquiry Detail Inspector */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm lg:col-span-5">
          {!activeInquiry ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              {t.inquiries.emptyInspector}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-zinc-200 pb-3">
                <div>
                  <div className="text-xs font-bold tabular-nums text-[#9A7209]">
                    {activeInquiry.inquiryCode} · {annotatePersona(activeInquiry.persona, lang)}
                  </div>
                  <h3 className="mt-0.5 font-heading text-lg font-bold tracking-[-0.02em] text-[#0B0D0E]">
                    {activeInquiry.contactName}
                  </h3>
                  <div className="text-xs text-zinc-600">
                    {activeInquiry.companyName || t.inquiries.directBuyer} · {activeInquiry.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(activeInquiry.id)}
                  aria-label="Delete inquiry"
                  className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Status Updater */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-zinc-600">
                  {t.inquiries.leadStatus}
                </span>
                <select
                  value={activeInquiry.status}
                  disabled={saving}
                  onChange={(e) =>
                    void handleStatusChange(activeInquiry.id, e.target.value as InquiryStatus)
                  }
                  className="rounded-lg border border-zinc-200 bg-[#FAFAFA] px-3 py-1.5 text-xs font-semibold text-[#0B0D0E]"
                >
                  <option value="new">{t.inquiries.statusNew}</option>
                  <option value="quoted">{t.inquiries.statusQuoted}</option>
                  <option value="sample_sent">{t.inquiries.statusSampleSent}</option>
                  <option value="won">{t.inquiries.statusWon}</option>
                  <option value="archived">{t.inquiries.statusArchived}</option>
                </select>
              </div>

              {/* Bilingual Technical Spec Grid */}
              <dl className="space-y-2.5 rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3.5 text-xs tabular-nums">
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-zinc-500">{t.inquiries.labelStructure}</dt>
                  <dd className="text-right font-bold text-[#0B0D0E]">
                    {activeInquiry.sku} ·{' '}
                    {annotateProductName(activeInquiry.productName, activeInquiry.structureId, lang)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-zinc-500">{t.inquiries.labelDimensions}</dt>
                  <dd className="text-right font-bold text-[#0B0D0E]">
                    {activeInquiry.dimensionsLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-zinc-500">{t.inquiries.labelBoardBarrier}</dt>
                  <dd className="text-right text-[#0B0D0E]">
                    <div>{annotateBoardStock(activeInquiry.boardStock, lang)}</div>
                    <div className="text-[11px] text-zinc-600">
                      {annotateBarrierType(activeInquiry.barrierType, lang)}
                    </div>
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-zinc-500">{t.inquiries.labelVolumePrice}</dt>
                  <dd className="text-right font-bold text-[#0B0D0E]">
                    {activeInquiry.quantity.toLocaleString()} {t.inquiries.unitsSuffix} @ $
                    {activeInquiry.estimatedUnitPrice.toFixed(3)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-zinc-500">{t.inquiries.labelDeliverables}</dt>
                  <dd className="text-right text-[#0B0D0E]">
                    {[
                      activeInquiry.includeDielineBundle ? t.inquiries.deliverableCad : null,
                      activeInquiry.includeSampleKit ? t.inquiries.deliverableSample : null,
                      activeInquiry.ndaExecuted ? t.inquiries.deliverableNda : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-zinc-500">{t.inquiries.labelShipPhone}</dt>
                  <dd className="text-right text-[#0B0D0E]">
                    {activeInquiry.shippingCity || '—'} · {activeInquiry.phone || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="shrink-0 text-zinc-500">{t.inquiries.labelEmailDispatch}</dt>
                  <dd className="text-right font-semibold text-emerald-700">
                    {annotateEmailStatus(activeInquiry.emailStatus, lang)}
                  </dd>
                </div>
              </dl>

              {(activeInquiry.artworkImageUrl ||
                activeInquiry.mockupSnapshotUrl ||
                activeInquiry.mockup3dSpec) && (
                <div
                  data-testid="admin-inquiry-3d-artwork"
                  className="space-y-3 rounded-xl border border-[#D4AF37]/35 bg-[#FDF9EC] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#9A7209]">{t.inquiries.mockup3dTitle}</span>
                    {activeInquiry.artworkFileName && (
                      <span className="max-w-[180px] truncate rounded bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#0B0D0E]">
                        {activeInquiry.artworkFileName}
                      </span>
                    )}
                  </div>

                  {activeInquiry.mockup3dSpec && (
                    <div className="rounded-lg border border-[#D4AF37]/25 bg-white px-3 py-2 text-[11px] text-[#0B0D0E]">
                      <span className="font-semibold text-zinc-500">
                        {t.inquiries.mockup3dSpecPrefix}:{' '}
                      </span>
                      <span className="font-bold">
                        {activeInquiry.mockup3dSpec.boxType} · {activeInquiry.mockup3dSpec.finish} ·{' '}
                        {activeInquiry.mockup3dSpec.baseColor} (Scale{' '}
                        {Math.round(Number(activeInquiry.mockup3dSpec.artworkScale || 1) * 100)}%)
                      </span>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeInquiry.mockupSnapshotUrl && (
                      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-[#0B0D0E] p-2 text-white">
                        <div className="mb-1.5 flex items-center justify-between text-[10.5px]">
                          <span className="font-semibold text-[#DFBD69]">
                            {t.inquiries.mockup3dSnapshotLabel}
                          </span>
                          <a
                            href={activeInquiry.mockupSnapshotUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="underline hover:text-[#DFBD69]"
                          >
                            {t.inquiries.mockup3dOpenOriginal}
                          </a>
                        </div>
                        <img
                          src={activeInquiry.mockupSnapshotUrl}
                          alt="3D Mockup Snapshot"
                          className="h-32 w-full rounded object-contain"
                        />
                      </div>
                    )}

                    {activeInquiry.artworkImageUrl && (
                      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white p-2">
                        <div className="mb-1.5 flex items-center justify-between text-[10.5px]">
                          <span className="font-semibold text-[#0B0D0E]">
                            {t.inquiries.mockup3dArtworkLabel}
                          </span>
                          <a
                            href={activeInquiry.artworkImageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-[#9A7209] underline"
                          >
                            {t.inquiries.mockup3dOpenOriginal}
                          </a>
                        </div>
                        <img
                          src={activeInquiry.artworkImageUrl}
                          alt="Buyer Uploaded Artwork"
                          className="h-32 w-full rounded bg-zinc-50 object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeInquiry.notes && (
                <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-3 text-xs">
                  <div className="text-[10.5px] font-bold text-zinc-500">
                    {t.inquiries.buyerNotesTitle}
                  </div>
                  <p className="text-[#0B0D0E]">{activeInquiry.notes}</p>
                  {lang === 'zh' && detectedCraftHints.length > 0 && (
                    <div className="border-t border-zinc-100 pt-2">
                      <div className="mb-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#9A7209]">
                        <Sparkles className="h-3 w-3" /> {t.inquiries.craftGlossaryTitle}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {detectedCraftHints.map((chip) => (
                          <span
                            key={chip}
                            className="rounded-md border border-[#D4AF37]/35 bg-[#FAFAFA] px-2 py-0.5 text-[11px] font-semibold text-[#0B0D0E]"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Internal Admin Notes */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold text-zinc-500">
                    {t.inquiries.internalNotesTitle}
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveNotes()}
                    className="text-xs font-bold text-[#9A7209] hover:underline"
                  >
                    {saving ? t.inquiries.savingNotes : t.inquiries.saveNotes}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder={t.inquiries.internalNotesPlaceholder}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-[#FAFAFA] p-2.5 text-xs text-[#0B0D0E] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              {(activeInquiry.lastUpdatedBy ||
                (activeInquiry.followUpLog && activeInquiry.followUpLog.length > 0)) && (
                <div className="rounded-xl border border-zinc-200 bg-[#FAFAFA] p-3 text-xs">
                  {activeInquiry.lastUpdatedBy && (
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-zinc-500">
                        {t.inquiries.lastUpdatedByLabel}
                      </span>
                      <span className="rounded-full bg-[#0B0D0E] px-2.5 py-0.5 text-[11px] font-bold text-[#DFBD69]">
                        {activeInquiry.lastUpdatedBy}
                      </span>
                    </div>
                  )}
                  {activeInquiry.followUpLog && activeInquiry.followUpLog.length > 0 && (
                    <div className="mt-2 border-t border-zinc-200 pt-2">
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        {t.inquiries.followUpLogTitle}
                      </div>
                      <ul className="space-y-1 text-[11px] text-zinc-600">
                        {activeInquiry.followUpLog.slice(0, 4).map((entry, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2">
                            <span>
                              <strong className="text-[#0B0D0E]">{entry.by}</strong> · {entry.action}
                            </span>
                            <span className="shrink-0 tabular-nums text-[10px] text-zinc-400">
                              {new Date(entry.at).toLocaleString()}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEmailPreviewOpen(true)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B0D0E] px-3 py-2.5 text-xs font-bold text-[#DFBD69] hover:bg-[#16191D]"
                >
                  <Eye className="h-3.5 w-3.5" /> {t.inquiries.previewEmail}
                </button>
                <a
                  href={`mailto:${activeInquiry.email}?subject=${encodeURIComponent(
                    `Re: ${activeInquiry.inquiryCode} (${activeInquiry.sku}) Custom CAD & Quote`
                  )}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B0D0E] bg-white px-3 py-2.5 text-xs font-bold text-[#0B0D0E] hover:bg-zinc-100"
                >
                  <Mail className="h-3.5 w-3.5 text-[#9A7209]" /> {t.inquiries.replyEmail}
                </a>
                {activeInquiry.phone && (
                  <a
                    href={`https://wa.me/${activeInquiry.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> {t.inquiries.replyWhatsapp}
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Resend HTML Email Preview Modal */}
      {emailPreviewOpen && activeInquiry && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setEmailPreviewOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#D4AF37]/20 bg-[#0B0D0E] px-5 py-3.5 text-white">
              <div>
                <div className="text-[10.5px] font-semibold text-[#DFBD69]">
                  {t.inquiries.emailModalHeader} ({activeInquiry.emailStatus})
                </div>
                <div className="text-sm font-bold text-white">
                  {activeInquiry.inquiryCode} — {activeInquiry.sku}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmailPreviewOpen(false)}
                className="rounded-lg border border-white/20 p-1.5 text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              title={t.inquiries.emailIframeTitle}
              sandbox=""
              srcDoc={activeInquiry.emailPreviewHtml}
              className="h-full w-full flex-1 bg-[#FAFAFA]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
