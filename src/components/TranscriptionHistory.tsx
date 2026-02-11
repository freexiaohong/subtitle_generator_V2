import { Trash2, Clock, FileText, Radio } from 'lucide-react';
import type { HistoryEntry } from '../types';
import { formatRelativeTime } from '../utils/timeFormat';
import { splitFileName } from '../utils/fileHelpers';
import { useTranscriptionContext } from '../contexts/TranscriptionContext';

interface TranscriptionHistoryProps {
  history: HistoryEntry[];
  onLoadEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
}

export function TranscriptionHistory({
  history,
  onLoadEntry,
  onDeleteEntry,
}: TranscriptionHistoryProps) {
  const transcriptionContext = useTranscriptionContext();

  if (history.length === 0) return null;

  return (
    <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-200">Transcription History</h3>
        <p className="text-xs text-gray-500">{history.length} item{history.length !== 1 ? 's' : ''}</p>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {history.map((entry) => {
          const { name, extension } = splitFileName(entry.fileName);
          const isActiveTranscription = transcriptionContext.activeTranscriptionId === entry.id;
          return (
            <div
              key={entry.id}
              className={`rounded-lg border p-3 transition-colors ${
                isActiveTranscription
                  ? 'border-blue-500 bg-blue-950/30 hover:border-blue-400'
                  : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {isActiveTranscription ? (
                      <Radio size={14} className="flex-shrink-0 text-blue-400 animate-pulse" />
                    ) : (
                      <FileText size={14} className="flex-shrink-0 text-gray-400" />
                    )}
                    <p className={`text-sm font-medium truncate ${isActiveTranscription ? 'text-blue-200' : 'text-gray-200'}`}>
                      {name}
                    </p>
                    {extension && (
                      <span className="flex-shrink-0 rounded px-1.5 py-0.5 text-xs bg-gray-800 text-gray-300 border border-gray-700">
                        {extension}
                      </span>
                    )}
                    {entry.contextFields.type && (
                      <span className="flex-shrink-0 rounded px-1.5 py-0.5 text-xs bg-blue-900/50 text-blue-300 border border-blue-800">
                        {entry.contextFields.type}
                      </span>
                    )}
                  </div>

                <div className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {formatRelativeTime(entry.createdAt)}
                  </span>
                  <span>•</span>
                  <span>{entry.segmentCount} segment{entry.segmentCount !== 1 ? 's' : ''}</span>
                  <span>•</span>
                  <span>
                    {entry.hasTranslation && entry.targetLanguage
                      ? `Translated to ${entry.targetLanguage}`
                      : 'No translation'}
                  </span>
                  {entry.status && entry.status !== 'completed' && (
                    <>
                      <span>•</span>
                      <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${
                        entry.status === 'transcribing' ? 'bg-blue-900/50 text-blue-300 border border-blue-800' :
                        entry.status === 'paused' ? 'bg-yellow-900/50 text-yellow-300 border border-yellow-800' :
                        entry.status === 'stopped' ? 'bg-gray-900/50 text-gray-300 border border-gray-800' :
                        'bg-red-900/50 text-red-300 border border-red-800'
                      }`}>
                        {entry.status}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onLoadEntry(entry)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                >
                  Load
                </button>
                <button
                  onClick={() => onDeleteEntry(entry.id)}
                  className="rounded-lg border border-gray-700 p-1.5 text-gray-400 transition-colors hover:border-red-600 hover:text-red-400"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
