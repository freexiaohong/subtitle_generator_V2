import { memo, useCallback, useEffect, useRef } from 'react';
import type { Segment } from '../types';
import { formatSrtTime } from '../utils/timeFormat';

interface SubtitleRowProps {
  index: number;
  segment: Segment;
  onChange: (index: number, text: string) => void;
  onTranslatedChange?: (index: number, text: string) => void;
}

export const SubtitleRow = memo(function SubtitleRow({
  index,
  segment,
  onChange,
  onTranslatedChange,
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
        <div className="flex min-w-0 flex-1 gap-2">
          <textarea
            ref={textareaRef}
            value={segment.text}
            onChange={(e) => {
              onChange(index, e.target.value);
              autoResize(textareaRef.current);
            }}
            rows={1}
            className="min-h-[2.5rem] w-1/2 resize-none rounded border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
          className="min-h-[2.5rem] w-full resize-none rounded border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      )}
    </div>
  );
});
