import type { Segment } from '../types';
import { SubtitleRow } from './SubtitleRow';

interface SubtitleEditorProps {
  segments: Segment[];
  onSegmentChange: (index: number, newText: string) => void;
  onTranslatedSegmentChange?: (index: number, newText: string) => void;
  onTranslateSingle?: (index: number) => void;
  translatingRows?: Set<number>;
}

export function SubtitleEditor({ segments, onSegmentChange, onTranslatedSegmentChange, onTranslateSingle, translatingRows }: SubtitleEditorProps) {
  const hasTranslation = segments.some((s) => s.translatedText !== undefined);

  if (segments.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-400">No speech detected in this file.</p>
        <p className="mt-1 text-sm text-gray-500">
          The file may be silent or in an unsupported language.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">
          {segments.length} subtitle segment{segments.length !== 1 ? 's' : ''} — edit text below
        </p>
        {hasTranslation && (
          <div className="flex gap-2 text-xs text-gray-500">
            <span className="w-1/2 text-center">Original</span>
            <span className="w-1/2 text-center">Translated</span>
          </div>
        )}
      </div>
      <div className="space-y-2">
        {segments.map((segment, index) => (
          <SubtitleRow
            key={segment.id}
            index={index}
            segment={segment}
            onChange={onSegmentChange}
            onTranslatedChange={onTranslatedSegmentChange}
            onTranslateSingle={onTranslateSingle}
            isRowTranslating={translatingRows?.has(index)}
          />
        ))}
      </div>
    </div>
  );
}
