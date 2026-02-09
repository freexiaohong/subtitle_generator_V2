import { Loader2, X } from 'lucide-react';
import type { TranscriptionProgress as ProgressInfo } from '../types';

interface TranscriptionProgressProps {
  fileName: string;
  onCancel: () => void;
  progress: ProgressInfo | null;
}

export function TranscriptionProgress({ fileName, onCancel, progress }: TranscriptionProgressProps) {
  const statusText = !progress
    ? 'Transcribing...'
    : progress.phase === 'preparing'
      ? 'Preparing audio...'
      : `Transcribing part ${progress.currentChunk} of ${progress.totalChunks}...`;

  const subText = !progress
    ? 'This may take a moment'
    : progress.phase === 'preparing'
      ? 'Decoding and splitting audio into chunks'
      : `Processing chunk ${progress.currentChunk} of ${progress.totalChunks}`;

  return (
    <div className="flex flex-col items-center justify-center space-y-4 py-16">
      <Loader2 size={40} className="animate-spin text-blue-500" />
      <div className="text-center">
        <p className="text-lg text-gray-200">{statusText}</p>
        <p className="mt-1 text-sm text-gray-400">{fileName}</p>
        <p className="mt-1 text-xs text-gray-500">{subText}</p>
      </div>
      <button
        onClick={onCancel}
        className="mt-4 flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
      >
        <X size={16} />
        Cancel
      </button>
    </div>
  );
}
