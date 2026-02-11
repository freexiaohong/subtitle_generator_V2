import { StopCircle, Pause, Play } from 'lucide-react';

interface TranscriptionControlsProps {
  isTranscribing: boolean;
  isPaused: boolean;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
}

export function TranscriptionControls({
  isTranscribing,
  isPaused,
  onStop,
  onPause,
  onResume,
}: TranscriptionControlsProps) {
  if (!isTranscribing) return null;

  return (
    <div className="flex items-center gap-2 rounded-lg border border-gray-800 bg-gray-900/50 px-4 py-3">
      <div className="flex items-center gap-2">
        {isPaused ? (
          <button
            onClick={onResume}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Play size={16} />
            Resume
          </button>
        ) : (
          <button
            onClick={onPause}
            className="flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
          >
            <Pause size={16} />
            Pause
          </button>
        )}
        <button
          onClick={onStop}
          className="flex items-center gap-2 rounded-lg border border-red-700 px-4 py-2 text-sm font-medium text-red-400 transition-colors hover:border-red-600 hover:bg-red-950/50 hover:text-red-300"
        >
          <StopCircle size={16} />
          Stop
        </button>
      </div>
      <div className="ml-auto text-sm text-gray-400">
        {isPaused ? 'Paused' : 'Transcribing...'}
      </div>
    </div>
  );
}
