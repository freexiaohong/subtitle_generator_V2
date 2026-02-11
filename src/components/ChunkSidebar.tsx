import { CheckCircle2, Circle, Loader2, AlertCircle, PlayCircle } from 'lucide-react';
import type { ChunkData } from '../types';
import { formatTime } from '../utils/timeFormat';

interface ChunkSidebarProps {
  chunks: ChunkData[];
  selectedChunkIndex: number;
  onSelectChunk: (index: number) => void;
  onTranscribeChunk: (index: number) => void;
  isTranscribing: boolean;
}

export function ChunkSidebar({
  chunks,
  selectedChunkIndex,
  onSelectChunk,
  onTranscribeChunk,
  isTranscribing,
}: ChunkSidebarProps) {
  const getStatusIcon = (status: ChunkData['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 size={16} className="text-green-500" />;
      case 'transcribing':
        return <Loader2 size={16} className="animate-spin text-blue-500" />;
      case 'failed':
        return <AlertCircle size={16} className="text-red-500" />;
      case 'not-started':
      default:
        return <Circle size={16} className="text-gray-500" />;
    }
  };

  const getStatusText = (chunk: ChunkData) => {
    switch (chunk.status) {
      case 'completed':
        return `${chunk.segments.length} segments`;
      case 'transcribing':
        return 'Transcribing...';
      case 'failed':
        return 'Failed';
      case 'not-started':
      default:
        return 'Not started';
    }
  };

  return (
    <div className="w-64 flex-shrink-0 border-r border-gray-800 bg-gray-950/50 p-4 overflow-y-auto">
      <h2 className="mb-4 text-sm font-semibold text-gray-400 uppercase tracking-wider">
        Chunks ({chunks.length})
      </h2>
      <div className="space-y-2">
        {chunks.map((chunk) => (
          <div
            key={chunk.index}
            className={`
              rounded-lg border p-3 transition-all cursor-pointer
              ${
                selectedChunkIndex === chunk.index
                  ? 'border-blue-500 bg-blue-950/30'
                  : 'border-gray-700 bg-gray-900/50 hover:border-gray-600'
              }
            `}
            onClick={() => onSelectChunk(chunk.index)}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                {getStatusIcon(chunk.status)}
                <span className="font-medium text-gray-200 text-sm truncate">
                  Chunk {chunk.index + 1}
                </span>
              </div>
              {chunk.status === 'not-started' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onTranscribeChunk(chunk.index);
                  }}
                  disabled={isTranscribing}
                  className="flex-shrink-0 p-1 rounded hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Transcribe this chunk"
                >
                  <PlayCircle size={16} className="text-blue-400" />
                </button>
              )}
            </div>
            <div className="text-xs text-gray-400 space-y-1">
              <div>
                {formatTime(chunk.startTime)} - {formatTime(chunk.startTime + chunk.duration)}
              </div>
              <div className="text-gray-500">{getStatusText(chunk)}</div>
              {chunk.errorMessage && (
                <div className="text-red-400 text-xs mt-1 truncate" title={chunk.errorMessage}>
                  {chunk.errorMessage}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
