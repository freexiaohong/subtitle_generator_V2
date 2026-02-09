import { Loader2, X } from 'lucide-react';
import type { TranscriptionProgress as ProgressInfo } from '../types';

interface TranscriptionProgressProps {
  fileName: string;
  onCancel: () => void;
  progress: ProgressInfo | null;
}

export function TranscriptionProgress({ fileName, onCancel, progress }: TranscriptionProgressProps) {
  const isUploading = progress?.uploadProgress !== undefined && progress.uploadProgress < 100;

  const statusText = !progress
    ? 'Transcribing...'
    : progress.phase === 'preparing'
      ? 'Preparing audio...'
      : isUploading
        ? `Uploading part ${progress.currentChunk} of ${progress.totalChunks}...`
        : `Transcribing part ${progress.currentChunk} of ${progress.totalChunks}...`;

  const subText = !progress
    ? 'This may take a moment'
    : progress.phase === 'preparing'
      ? 'Decoding and splitting audio into chunks'
      : isUploading && progress.uploadProgress !== undefined
        ? `${Math.round(progress.uploadProgress)}% uploaded`
        : `Processing chunk ${progress.currentChunk} of ${progress.totalChunks}`;

  // Calculate progress based on completed chunks only
  const completedChunks = progress?.partialSegments && progress.currentChunk ?
    Math.max(0, progress.currentChunk - 1) : 0;

  const progressPercent = progress && progress.phase === 'transcribing' && progress.totalChunks > 0
    ? (completedChunks / progress.totalChunks) * 100
    : 0;

  const isPreparing = !progress || progress.phase === 'preparing';

  return (
    <div className="flex flex-col items-center justify-center space-y-6 py-16">
      <Loader2 size={48} className="animate-spin text-blue-500" />
      <div className="text-center space-y-3">
        <p className="text-lg font-medium text-gray-200">{statusText}</p>
        <p className="text-sm text-gray-400">{fileName}</p>

        {/* Progress bar */}
        <div className="w-80 max-w-full mx-auto">
          {isPreparing ? (
            // Indeterminate progress bar for preparing phase
            <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
              <div className="h-full w-1/3 bg-blue-500 animate-pulse" />
            </div>
          ) : (
            // Real progress bar for transcribing phase
            <div className="space-y-2">
              <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-300 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 text-center">
                {Math.round(progressPercent)}% complete
              </p>
            </div>
          )}
        </div>

        <p className="text-xs text-gray-500">{subText}</p>
      </div>
      <button
        onClick={onCancel}
        className="mt-2 flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
      >
        <X size={16} />
        Cancel
      </button>
    </div>
  );
}
