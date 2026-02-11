import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AzureConfig, ContextFields, HistoryEntry } from '../types';
import { useTranscriptionHistory } from '../hooks/useTranscriptionHistory';
import { buildContextString } from '../utils/contextBuilder';
import { FileUploader } from '../components/FileUploader';
import { ContextForm } from '../components/ContextForm';
import { TranscriptionHistory } from '../components/TranscriptionHistory';
import { AlertCircle, X } from 'lucide-react';

interface HomePageProps {
  azureConfig: AzureConfig;
  configValid: boolean;
}

export function HomePage({ azureConfig, configValid }: HomePageProps) {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [contextFields, setContextFields] = useState<ContextFields>({
    type: '',
    speakers: '',
    topic: '',
    keyTerms: '',
    notes: '',
  });

  const { history, createHistoryEntry, deleteHistoryEntry } = useTranscriptionHistory();

  const handleFileSelected = useCallback((selectedFile: File) => {
    setFile(selectedFile);
  }, []);

  const handleRemoveFile = useCallback(() => {
    setFile(null);
  }, []);

  const handleTranscribe = useCallback(async () => {
    if (!file || !configValid) return;

    const context = buildContextString(contextFields);

    // Create history entry immediately with 'transcribing' status
    const historyId = createHistoryEntry(file.name, contextFields, 'transcribing');

    // Navigate to edit page with file and config in state
    navigate(`/edit/${historyId}`, {
      state: {
        file,
        azureConfig,
        context: context || undefined,
      },
    });
  }, [file, configValid, contextFields, azureConfig, createHistoryEntry, navigate]);

  const handleLoadHistory = useCallback(
    (entry: HistoryEntry) => {
      navigate(`/edit/${entry.id}`);
    },
    [navigate]
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-gray-100">Subtitle Generator</h1>
        <p className="mt-1 text-sm text-gray-400">
          Generate subtitles from audio or video using Azure OpenAI Whisper
        </p>
      </header>

      <div className="space-y-6">
        {!configValid && (
          <div className="flex items-start gap-3 rounded-lg border border-yellow-900/50 bg-yellow-950/50 p-4">
            <AlertCircle size={20} className="mt-0.5 flex-shrink-0 text-yellow-400" />
            <div>
              <p className="font-medium text-yellow-300">Missing configuration</p>
              <p className="mt-1 text-sm text-yellow-400/80">
                Set VITE_AZURE_ENDPOINT, VITE_AZURE_WHISPER_DEPLOYMENT, and
                VITE_AZURE_API_KEY in your .env file.
              </p>
            </div>
          </div>
        )}

        {!file ? (
          <FileUploader onFileSelected={handleFileSelected} disabled={!configValid} />
        ) : (
          <div className="rounded-lg border border-gray-800 bg-gray-900/50 overflow-hidden">
            {/* File Info Section */}
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-200">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {(file.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
                <button
                  onClick={handleRemoveFile}
                  className="rounded-lg border border-gray-700 p-2 text-gray-400 transition-colors hover:border-gray-500 hover:text-gray-300"
                  title="Remove file"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-800" />

            {/* Context Section */}
            <div className="p-4">
              <ContextForm value={contextFields} onChange={setContextFields} />
            </div>

            {/* Divider */}
            <div className="border-t border-gray-800" />

            {/* Action Section */}
            <div className="p-4">
              <button
                onClick={handleTranscribe}
                disabled={!configValid}
                className="w-full rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Transcribe
              </button>
            </div>
          </div>
        )}

        <TranscriptionHistory
          history={history}
          onLoadEntry={handleLoadHistory}
          onDeleteEntry={deleteHistoryEntry}
        />
      </div>
    </div>
  );
}
