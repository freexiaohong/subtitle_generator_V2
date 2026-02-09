import { memo, useCallback, useEffect, useRef } from 'react';
import { RefreshCw, Loader2 } from 'lucide-react';
import type { Segment } from '../types';
import { formatSrtTime } from '../utils/timeFormat';

interface SubtitleRowProps {
  index: number;
  segment: Segment;
  onChange: (index: number, text: string) => void;
  onTranslatedChange?: (index: number, text: string) => void;
  onTranslateSingle?: (index: number) => void;
  isRowTranslating?: boolean;
}

export const SubtitleRow = memo(function SubtitleRow({
  index,
  segment,
  onChange,
  onTranslatedChange,
  onTranslateSingle,
  isRowTranslating,
}: SubtitleRowProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const translatedTextareaRef = useRef<HTMLTextAreaElement>(null);

  const autoResize = useCallback((el: HTMLTextAreaElement | null) => {
    if (el) {
      el.style.height = 'auto';
      el.style.height = el.scrollHeight + 'px';
    }
  }, []);

  useEffect(() => {
    autoResize(textareaRef.current);
    autoResize(translatedTextareaRef.current);
  }, [autoResize, segment.translatedText]);

  const hasTranslation = segment.translatedText !== undefined;

  return (
    <div className="flex gap-4 rounded-lg border border-gray-800 bg-gray-900/50 p-3">
      <div className="flex-shrink-0 space-y-1">
        <span className="inline-block rounded bg-gray-800 px-2 py-0.5 text-xs font-mono text-gray-400">
          #{segment.id}
        </span>
        <p className="whitespace-nowrap text-xs font-mono text-gray-500">
          {formatSrtTime(segment.start)}
        </p>
        <p className="whitespace-nowrap text-xs font-mono text-gray-500">
          {formatSrtTime(segment.end)}
        </p>
      </div>
      {hasTranslation ? (
        <div className="flex min-w-0 flex-1 items-stretch gap-2">
          <textarea
            ref={textareaRef}
            value={segment.text}
            onChange={(e) => {
              onChange(index, e.target.value);
              autoResize(textareaRef.current);
            }}
            rows={1}
            className="min-h-[2.5rem] w-1/2 resize-none rounded border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-gray-300 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <textarea
            ref={translatedTextareaRef}
            value={segment.translatedText}
            onChange={(e) => {
              onTranslatedChange?.(index, e.target.value);
              autoResize(translatedTextareaRef.current);
            }}
            rows={1}
            className="min-h-[2.5rem] w-1/2 resize-none rounded border border-blue-900/50 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {onTranslateSingle && (
            <button
              onClick={() => onTranslateSingle(index)}
              disabled={isRowTranslating}
              title="Re-translate this line"
              className="flex-shrink-0 self-start mt-1.5 rounded p-1 text-gray-500 transition-colors hover:text-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRowTranslating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <RefreshCw size={14} />
              )}
            </button>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          value={segment.text}
          onChange={(e) => {
            onChange(index, e.target.value);
            autoResize(textareaRef.current);
          }}
          rows={1}
          className="min-h-[2.5rem] w-full self-stretch resize-none rounded border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      )}
    </div>
  );
});
