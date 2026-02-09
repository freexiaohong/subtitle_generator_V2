import { Download } from 'lucide-react';
import type { Segment } from '../types';
import { generateSrt } from '../utils/srtFormatter';

interface ExportButtonProps {
  segments: Segment[];
  fileName: string;
  disabled: boolean;
}

function downloadFile(content: string, name: string) {
  const blob = new Blob([content], { type: 'application/x-subrip' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function ExportButton({ segments, fileName, disabled }: ExportButtonProps) {
  const hasTranslation = segments.some((s) => s.translatedText !== undefined);
  const baseName = fileName.replace(/\.[^.]+$/, '');

  const handleExport = () => {
    const originalSrt = generateSrt(segments, false);
    downloadFile(originalSrt, `${baseName}.srt`);

    if (hasTranslation) {
      const translatedSrt = generateSrt(segments, true);
      setTimeout(() => {
        downloadFile(translatedSrt, `${baseName}_translated.srt`);
      }, 100);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={disabled}
      className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Download size={16} />
      {hasTranslation ? 'Export SRT (2 files)' : 'Export SRT'}
    </button>
  );
}
