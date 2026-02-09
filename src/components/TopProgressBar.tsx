import { X } from 'lucide-react';
import type { TranscriptionProgress as ProgressInfo } from '../types';

interface TopProgressBarProps {
  fileName: string;
  onCancel: () => void;
  progress: ProgressInfo | null;
}

export function TopProgressBar({ fileName, onCancel, progress }: TopProgressBarProps) {
  // Calculate progress based on completed chunks only
  // A chunk is complete when its segments are added (not during upload/processing)
  const completedChunks = progress?.partialSegments ?
    Math.max(0, progress.currentChunk - 1) : 0;

  const totalProgress = progress && progress.totalChunks > 0
    ? (completedChunks / progress.totalChunks) * 100
    : 0;

  // Determine status text
  const isUploading = progress?.uploadProgress !== undefined && progress.uploadProgress < 100;

  const statusText = !progress
    ? 'Transcribing...'
    : progress.phase === 'preparing'
      ? 'Preparing audio...'
      : isUploading
        ? `Uploading part ${progress.currentChunk} of ${progress.totalChunks}`
        : `Processing part ${progress.currentChunk} of ${progress.totalChunks}`;

  const subText = isUploading && progress?.uploadProgress !== undefined
    ? `${Math.round(progress.uploadProgress)}% uploaded`
    : '';

  return (
    <div className="sticky top-0 z-20 border-b border-gray-800 bg-gray-950/95 backdrop-blur">
      {/* Progress bar */}
      <div className="h-1 w-full overflow-hidden bg-gray-800">
        <div
          className="h-full bg-blue-500 transition-all duration-300 ease-out"
          style={{ width: `${totalProgress}%` }}
        />
      </div>

      {/* Content */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-gray-200 truncate">{statusText}</p>
            {subText && (
              <span className="text-xs text-blue-400 flex-shrink-0">({subText})</span>
            )}
          </div>
          <p className="text-xs text-gray-400 truncate">{fileName}</p>
        </div>
        <button
          onClick={onCancel}
          className="ml-4 flex-shrink-0 flex items-center gap-1.5 rounded-md border border-gray-700 px-3 py-1.5 text-xs text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
        >
          <X size={14} />
          Cancel
        </button>
      </div>
    </div>
  );
}
