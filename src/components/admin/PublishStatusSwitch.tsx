import React from 'react';
import { Loader2 } from 'lucide-react';
import { PublishStatus } from '../../types/cms';

interface PublishStatusSwitchProps {
  status: PublishStatus;
  onChange: (next: PublishStatus) => void;
  disabled?: boolean;
  busy?: boolean;
  size?: 'sm' | 'md';
  testId?: string;
  publishedLabel?: string;
  draftLabel?: string;
  showTextBadge?: boolean;
}

export const PublishStatusSwitch: React.FC<PublishStatusSwitchProps> = ({
  status,
  onChange,
  disabled = false,
  busy = false,
  size = 'sm',
  testId,
  publishedLabel = 'Published',
  draftLabel = 'Draft',
  showTextBadge = true,
}) => {
  const isPublished = status === 'published';
  const trackCls = size === 'md' ? 'h-6 w-11' : 'h-5 w-9';
  const thumbCls = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const translateCls =
    size === 'md'
      ? isPublished
        ? 'translate-x-5'
        : 'translate-x-1'
      : isPublished
        ? 'translate-x-4'
        : 'translate-x-0.5';

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={isPublished}
        aria-label={isPublished ? publishedLabel : draftLabel}
        data-testid={testId}
        disabled={disabled || busy}
        onClick={(e) => {
          e.stopPropagation();
          onChange(isPublished ? 'draft' : 'published');
        }}
        className={`relative inline-flex shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-[#DFBD69]/70 disabled:cursor-not-allowed disabled:opacity-60 ${trackCls} ${
          isPublished
            ? 'border-emerald-600 bg-emerald-500'
            : 'border-amber-400 bg-amber-300/70'
        }`}
      >
        <span
          className={`pointer-events-none flex items-center justify-center rounded-full bg-white shadow transition-transform ${thumbCls} ${translateCls}`}
        >
          {busy && <Loader2 className="h-2.5 w-2.5 animate-spin text-zinc-600" />}
        </span>
      </button>

      {showTextBadge && (
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
            isPublished
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border border-amber-300 bg-amber-50 text-amber-800'
          }`}
        >
          {isPublished ? publishedLabel : draftLabel}
        </span>
      )}
    </div>
  );
};
