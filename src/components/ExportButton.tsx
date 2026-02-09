import { useState, useRef, useEffect } from 'react';
import { Download, ChevronDown } from 'lucide-react';
import type { Segment } from '../types';
import { generateSrt } from '../utils/srtFormatter';

interface ExportButtonProps {
  segments: Segment[];
  fileName: string;
  disabled: boolean;
}

type ExportOption = 'both' | 'original' | 'translation';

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
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const hasTranslation = segments.some((s) => s.translatedText !== undefined);
  const baseName = fileName.replace(/\.[^.]+$/, '');

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExport = (option: ExportOption) => {
    if (option === 'both' || option === 'original') {
      const originalSrt = generateSrt(segments, false);
      downloadFile(originalSrt, `${baseName}.srt`);
    }

    if (option === 'both' || option === 'translation') {
      if (hasTranslation) {
        const translatedSrt = generateSrt(segments, true);
        setTimeout(() => {
          downloadFile(translatedSrt, `${baseName}_translated.srt`);
        }, 100);
      }
    }

    setShowMenu(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => hasTranslation ? setShowMenu(!showMenu) : handleExport('original')}
        disabled={disabled}
        className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Download size={16} />
        Export SRT
        {hasTranslation && <ChevronDown size={16} />}
      </button>

      {showMenu && hasTranslation && (
        <div className="absolute bottom-full right-0 mb-2 w-56 rounded-lg border border-gray-700 bg-gray-900 shadow-lg">
          <div className="p-1">
            <button
              onClick={() => handleExport('both')}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-gray-200 transition-colors hover:bg-gray-800"
            >
              <div className="font-medium">Both Files</div>
              <div className="text-xs text-gray-400">Original + Translation</div>
            </button>
            <button
              onClick={() => handleExport('original')}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-gray-200 transition-colors hover:bg-gray-800"
            >
              <div className="font-medium">Original Only</div>
              <div className="text-xs text-gray-400">Without translation</div>
            </button>
            <button
              onClick={() => handleExport('translation')}
              className="w-full rounded-md px-3 py-2 text-left text-sm text-gray-200 transition-colors hover:bg-gray-800"
            >
              <div className="font-medium">Translation Only</div>
              <div className="text-xs text-gray-400">Translated text</div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
