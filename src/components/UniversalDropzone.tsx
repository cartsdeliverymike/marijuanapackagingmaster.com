import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Clipboard, FileUp, Loader2, Upload } from 'lucide-react';

export interface UniversalDropzoneProps {
  onFilesSelected: (files: File[]) => void | Promise<void>;
  accept?: string;
  multiple?: boolean;
  maxSizeBytes?: number;
  maxSizeLabel?: string;
  validateFile?: (file: File) => string | null;
  disabled?: boolean;
  uploading?: boolean;
  progress?: number | null;
  activeFileName?: string | null;
  activeFileSizeBytes?: number | null;
  batchStatusText?: string | null;
  error?: string | null;
  title: string;
  subtitle?: string;
  dropHint?: string;
  lang?: 'en' | 'zh';
  variant?: 'light' | 'dark';
  compact?: boolean;
  showPasteHint?: boolean;
  testId?: string;
  inputTestId?: string;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Formats byte count into a human-readable string (e.g. "42.8 MB", "640 KB").
 */
export function formatFileSize(bytes?: number | null): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return '';
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// Reference counter so window-level dragover/drop prevention stays active while any dropzone is mounted
let activeDropzoneMounts = 0;

function attachGlobalDragPrevention(): () => void {
  activeDropzoneMounts += 1;
  const preventDefault = (e: DragEvent) => {
    e.preventDefault();
  };
  if (activeDropzoneMounts === 1 && typeof window !== 'undefined') {
    window.addEventListener('dragover', preventDefault, false);
    window.addEventListener('drop', preventDefault, false);
    // Store reference on window so cleanup removes the exact listener even across HMR
    (window as unknown as Record<string, unknown>).__udPreventDrag = preventDefault;
  }
  return () => {
    activeDropzoneMounts = Math.max(0, activeDropzoneMounts - 1);
    if (activeDropzoneMounts === 0 && typeof window !== 'undefined') {
      const fn = (window as unknown as Record<string, unknown>).__udPreventDrag as
        | ((e: DragEvent) => void)
        | undefined;
      if (fn) {
        window.removeEventListener('dragover', fn, false);
        window.removeEventListener('drop', fn, false);
        delete (window as unknown as Record<string, unknown>).__udPreventDrag;
      }
    }
  };
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const tokens = accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const fileName = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase().split(';')[0].trim();

  return tokens.some((token) => {
    if (token === '*/*') return true;
    if (token.startsWith('.')) {
      return fileName.endsWith(token);
    }
    if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1); // e.g. "image/" or "video/"
      if (mime.startsWith(prefix)) return true;
      // Fallback for browsers leaving mime empty on known extensions
      if (!mime) {
        if (prefix === 'image/' && /\.(png|jpe?g|webp|avif|gif|svg|ico)$/i.test(fileName)) {
          return true;
        }
        if (prefix === 'video/' && /\.(mp4|mov|webm|m4v)$/i.test(fileName)) {
          return true;
        }
      }
      return false;
    }
    if (mime === token) return true;
    // Handle common browser MIME quirks for CAD / vector / PDF files when extensions match
    if (
      token === 'image/svg+xml' &&
      fileName.endsWith('.svg') &&
      (!mime || mime === 'text/plain' || mime === 'text/xml' || mime === 'application/xml' || mime === 'application/octet-stream')
    ) {
      return true;
    }
    if (
      (token === 'application/postscript' || token === 'application/illustrator') &&
      fileName.endsWith('.ai') &&
      (!mime || mime === 'application/pdf' || mime === 'application/octet-stream')
    ) {
      return true;
    }
    if (
      token === 'application/pdf' &&
      fileName.endsWith('.pdf') &&
      (!mime || mime === 'application/octet-stream')
    ) {
      return true;
    }
    if (
      (token === 'image/x-icon' || token === 'image/vnd.microsoft.icon') &&
      fileName.endsWith('.ico')
    ) {
      return true;
    }
    return false;
  });
}

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA') return true;
  if (tag === 'INPUT') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return ['text', 'search', 'url', 'email', 'password', 'tel', 'number'].includes(type);
  }
  return (el as HTMLElement).isContentEditable === true;
}

function normalizePastedFile(raw: File, idx: number): File {
  const mime = (raw.type || '').toLowerCase();
  const extFromMime = mime.includes('png')
    ? 'png'
    : mime.includes('jpeg') || mime.includes('jpg')
    ? 'jpg'
    : mime.includes('webp')
    ? 'webp'
    : mime.includes('svg')
    ? 'svg'
    : mime.includes('pdf')
    ? 'pdf'
    : 'png';

  const cleanName = (raw.name || '').trim();
  const isGenericName = !cleanName || /^image\.(png|jpg|jpeg|webp)$/i.test(cleanName);
  if (!isGenericName) return raw;

  const generatedName = `pasted-screenshot-${Date.now()}${idx > 0 ? `-${idx + 1}` : ''}.${extFromMime}`;
  try {
    return new File([raw], generatedName, { type: raw.type || `image/${extFromMime}` });
  } catch {
    return raw;
  }
}

export const UniversalDropzone: React.FC<UniversalDropzoneProps> = ({
  onFilesSelected,
  accept,
  multiple = false,
  maxSizeBytes,
  maxSizeLabel,
  validateFile,
  disabled = false,
  uploading = false,
  progress = null,
  activeFileName = null,
  activeFileSizeBytes = null,
  batchStatusText = null,
  error = null,
  title,
  subtitle,
  dropHint,
  lang = 'en',
  variant = 'light',
  compact = false,
  showPasteHint = true,
  testId,
  inputTestId,
  className = '',
  children,
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragDepthRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);

  const [isDragging, setIsDragging] = useState(false);
  const [isHoveredOrFocused, setIsHoveredOrFocused] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isBusy = disabled || uploading;
  const displayedError = error || localError;
  const isDark = variant === 'dark';

  const strings = useMemo(() => {
    if (lang === 'zh') {
      return {
        dropPrompt: dropHint || '松开鼠标立即上传',
        pasteBadge: '支持 Ctrl+V 粘贴截图',
        uploadingFallback: '正在上传...',
        unsupportedType: (name: string) => `不支持的文件格式：${name}`,
        tooLarge: (name: string, actual: string, limit: string) =>
          `文件 "${name}"（${actual}）超过允许的最大体积（${limit}）。`,
      };
    }
    return {
      dropPrompt: dropHint || 'Drop files here to upload',
      pasteBadge: 'Ctrl+V / ⌘V Paste',
      uploadingFallback: 'Uploading...',
      unsupportedType: (name: string) => `Unsupported file format: ${name}`,
      tooLarge: (name: string, actual: string, limit: string) =>
        `File "${name}" (${actual}) exceeds the ${limit} upload limit.`,
    };
  }, [dropHint, lang]);

  // Ref-counted global browser drop prevention + drag state reset safety net
  useEffect(() => {
    const detachGlobal = attachGlobalDragPrevention();
    const resetDrag = () => {
      dragDepthRef.current = 0;
      setIsDragging(false);
    };
    window.addEventListener('drop', resetDrag, false);
    window.addEventListener('dragend', resetDrag, false);
    return () => {
      detachGlobal();
      window.removeEventListener('drop', resetDrag, false);
      window.removeEventListener('dragend', resetDrag, false);
    };
  }, []);

  const processIncomingFiles = useCallback(
    (incoming: File[]) => {
      if (isBusy || incoming.length === 0) return;
      setLocalError(null);

      const candidates = multiple ? incoming : [incoming[0]];
      const valid: File[] = [];
      const errors: string[] = [];

      for (const file of candidates) {
        if (!matchesAccept(file, accept)) {
          errors.push(strings.unsupportedType(file.name));
          continue;
        }
        if (maxSizeBytes && file.size > maxSizeBytes) {
          const limitStr = maxSizeLabel || formatFileSize(maxSizeBytes);
          errors.push(strings.tooLarge(file.name, formatFileSize(file.size), limitStr));
          continue;
        }
        if (validateFile) {
          const customErr = validateFile(file);
          if (customErr) {
            errors.push(customErr);
            continue;
          }
        }
        valid.push(file);
      }

      if (errors.length > 0) {
        setLocalError(errors[0]);
      }

      if (valid.length > 0) {
        void onFilesSelected(multiple ? valid : [valid[0]]);
      }
    },
    [accept, isBusy, maxSizeBytes, maxSizeLabel, multiple, onFilesSelected, strings, validateFile]
  );

  // Clipboard paste (Ctrl+V / Cmd+V) when hovered or focused
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (isBusy) return;
      if (!isHoveredRef.current && !isFocusedRef.current) return;

      const activeEl = document.activeElement;
      const dropzoneOwnsFocus =
        containerRef.current && activeEl && containerRef.current.contains(activeEl);

      // Never hijack plain text paste inside inputs/textareas unless dropzone itself is hovered/focused and clipboard carries files
      const clipboard = e.clipboardData;
      if (!clipboard) return;

      const extractedFiles: File[] = [];
      if (clipboard.files && clipboard.files.length > 0) {
        for (let i = 0; i < clipboard.files.length; i += 1) {
          const f = clipboard.files[i];
          if (f) extractedFiles.push(normalizePastedFile(f, i));
        }
      } else if (clipboard.items && clipboard.items.length > 0) {
        let idx = 0;
        for (let i = 0; i < clipboard.items.length; i += 1) {
          const item = clipboard.items[i];
          if (item && item.kind === 'file') {
            const f = item.getAsFile();
            if (f) {
              extractedFiles.push(normalizePastedFile(f, idx));
              idx += 1;
            }
          }
        }
      }

      if (extractedFiles.length === 0) return;

      if (isEditableElement(activeEl) && !dropzoneOwnsFocus && !isHoveredRef.current) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      processIncomingFiles(extractedFiles);
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [isBusy, processIncomingFiles]);

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isBusy) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isBusy) return;
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (isBusy) return;
    const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      processIncomingFiles(files);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length > 0) {
      processIncomingFiles(files);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isBusy) return;
    if (e.key === 'Enter' || e.key === ' ') {
      // Only open dialog if user presses Enter/Space directly on the dropzone container
      if (e.target === containerRef.current) {
        e.preventDefault();
        inputRef.current?.click();
      }
    }
  };

  const clampedProgress =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(100, Math.round(progress)))
      : null;

  const formattedActiveSize = formatFileSize(activeFileSizeBytes);

  const containerClasses = isDark
    ? isDragging
      ? 'border-2 border-dashed border-[#DFBD69] bg-[#DFBD69]/15 ring-2 ring-[#DFBD69]/35 text-[#F5F2EB]'
      : isHoveredOrFocused
      ? 'border border-dashed border-[#D4AF37]/60 bg-[#1B1F24] text-[#F5F2EB]'
      : 'border border-dashed border-white/20 bg-[#14171B] text-[#F5F2EB] hover:border-[#D4AF37]/50 hover:bg-[#1B1F24]'
    : isDragging
    ? 'border-2 border-dashed border-[#C5A059] bg-[#C5A059]/12 ring-2 ring-[#C5A059]/30 text-[#0F241D]'
    : isHoveredOrFocused
    ? 'border border-dashed border-[#0F241D]/45 bg-[#FBF9F4] text-[#0F241D]'
    : 'border border-dashed border-slate-300 bg-white/80 text-slate-800 hover:border-[#C5A059] hover:bg-[#FBF9F4]';

  return (
    <div
      ref={containerRef}
      tabIndex={isBusy ? -1 : 0}
      role="button"
      aria-label={title}
      aria-disabled={isBusy}
      data-testid={testId}
      data-dragging={isDragging ? 'true' : 'false'}
      onMouseEnter={() => {
        isHoveredRef.current = true;
        setIsHoveredOrFocused(true);
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        setIsHoveredOrFocused(isFocusedRef.current);
      }}
      onFocus={() => {
        isFocusedRef.current = true;
        setIsHoveredOrFocused(true);
      }}
      onBlur={() => {
        isFocusedRef.current = false;
        setIsHoveredOrFocused(isHoveredRef.current);
      }}
      onClick={(e) => {
        if (isBusy) return;
        // Avoid double-triggering if click comes from an interactive child button
        if ((e.target as HTMLElement)?.closest('button, a')) return;
        inputRef.current?.click();
      }}
      onKeyDown={handleKeyDown}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-xl transition-all duration-150 select-none focus:outline-none ${
        compact ? 'px-3 py-3' : 'px-4 py-4'
      } ${isBusy ? 'cursor-wait opacity-90' : 'cursor-pointer'} ${containerClasses} ${className}`}
    >
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={isBusy}
        data-testid={inputTestId}
        onChange={handleInputChange}
        className="sr-only"
      />

      {/* Drag-Over Highlight Overlay */}
      {isDragging && (
        <div
          className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl backdrop-blur-[2px] ${
            isDark ? 'bg-[#0B0D0E]/85' : 'bg-[#F5F2EB]/92'
          }`}
        >
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide shadow-sm ${
              isDark
                ? 'bg-gradient-to-r from-[#DFBD69] to-[#B8860B] text-[#0B0D0E]'
                : 'border border-[#C5A059] bg-[#0F241D] text-[#DFBD69]'
            }`}
          >
            <FileUp className="h-4 w-4 animate-bounce" />
            <span>{strings.dropPrompt}</span>
          </div>
        </div>
      )}

      {/* Main Content or Active Upload Progress */}
      {uploading ? (
        <div className="space-y-2 py-0.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <Loader2
                className={`h-4 w-4 shrink-0 animate-spin ${
                  isDark ? 'text-[#DFBD69]' : 'text-[#B8860B]'
                }`}
              />
              <span
                className={`truncate font-semibold ${
                  isDark ? 'text-[#F5F2EB]' : 'text-[#0F241D]'
                }`}
              >
                {activeFileName || strings.uploadingFallback}
              </span>
              {formattedActiveSize && (
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    isDark ? 'bg-white/10 text-zinc-300' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {formattedActiveSize}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] font-bold">
              {batchStatusText && (
                <span className={isDark ? 'text-zinc-400' : 'text-slate-500'}>
                  {batchStatusText}
                </span>
              )}
              {clampedProgress !== null && (
                <span className={isDark ? 'text-[#DFBD69]' : 'text-[#B8860B]'}>
                  {clampedProgress}%
                </span>
              )}
            </div>
          </div>
          <div
            className={`h-2 w-full overflow-hidden rounded-full ${
              isDark ? 'bg-white/10' : 'bg-slate-200'
            }`}
          >
            {clampedProgress !== null ? (
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#DFBD69] to-[#B8860B] transition-all duration-200"
                style={{ width: `${clampedProgress}%` }}
              />
            ) : (
              <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#DFBD69] to-[#B8860B]" />
            )}
          </div>
        </div>
      ) : (
        <div
          className={`flex ${
            compact
              ? 'flex-wrap items-center justify-between gap-2.5 text-left'
              : 'flex-col items-center gap-1.5 text-center'
          }`}
        >
          <div className={`flex min-w-0 items-center gap-3 ${compact ? 'min-w-[155px] flex-1' : 'flex-col gap-1.5'}`}>
            <div
              className={`flex shrink-0 items-center justify-center rounded-lg ${
                compact ? 'h-9 w-9' : 'h-10 w-10'
              } ${
                isDark
                  ? 'bg-[#D4AF37]/15 text-[#DFBD69]'
                  : 'border border-[#C5A059]/30 bg-[#F5F2EB] text-[#0F241D]'
              }`}
            >
              <Upload className={compact ? 'h-4 w-4' : 'h-5 w-5'} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-xs font-semibold leading-snug break-words ${
                    isDark ? 'text-[#F5F2EB]' : 'text-[#0F241D]'
                  }`}
                >
                  {title}
                </span>
                {activeFileName && !compact && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      isDark
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span className="max-w-[160px] truncate">{activeFileName}</span>
                    {formattedActiveSize ? <span>({formattedActiveSize})</span> : null}
                  </span>
                )}
              </div>

              {subtitle && (
                <p
                  className={`mt-0.5 text-[11px] leading-snug break-words ${
                    isDark ? 'text-zinc-400' : 'text-slate-500'
                  }`}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {showPasteHint && (
            <div
              className={`shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium ${
                compact ? 'inline-flex' : 'mt-1 inline-flex'
              } ${
                isDark
                  ? 'border border-white/10 bg-white/5 text-zinc-400'
                  : 'border border-slate-200 bg-slate-100/80 text-slate-500'
              }`}
            >
              <Clipboard className="h-3 w-3" />
              <span>{strings.pasteBadge}</span>
            </div>
          )}
        </div>
      )}

      {/* Optional Footer Content */}
      {children ? <div className="mt-2">{children}</div> : null}

      {/* Inline Validation / Upload Error Banner */}
      {displayedError && (
        <div
          role="alert"
          className={`mt-2.5 flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium ${
            isDark
              ? 'border border-red-500/30 bg-red-500/10 text-red-300'
              : 'border border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="break-words">{displayedError}</span>
        </div>
      )}
    </div>
  );
};
