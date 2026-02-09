import { useState, useCallback } from 'react';
import type { AppState, AzureConfig, Segment } from './types';
import { useTranscription } from './hooks/useTranscription';
import { useTranslation } from './hooks/useTranslation';
import { translateSingleText } from './services/gptApi';
import { FileUploader } from './components/FileUploader';
import { TranscriptionProgress } from './components/TranscriptionProgress';
import { SubtitleEditor } from './components/SubtitleEditor';
import { ExportButton } from './components/ExportButton';
import { TranslationControls, LANGUAGES } from './components/TranslationControls';
import { RotateCcw, AlertCircle } from 'lucide-react';

const azureConfig: AzureConfig = {
  endpoint: import.meta.env.VITE_AZURE_ENDPOINT ?? '',
  deploymentName: import.meta.env.VITE_AZURE_WHISPER_DEPLOYMENT ?? '',
  gptDeploymentName: import.meta.env.VITE_AZURE_GPT_DEPLOYMENT ?? '',
  apiKey: import.meta.env.VITE_AZURE_API_KEY ?? '',
};

const configValid = !!(
  azureConfig.endpoint.trim() &&
  azureConfig.deploymentName.trim() &&
  azureConfig.apiKey.trim()
);

function App() {
  const [appState, setAppState] = useState<AppState>('setup');
  const [file, setFile] = useState<File | null>(null);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [targetLanguage, setTargetLanguage] = useState(LANGUAGES[0]);
  const [translatingRows, setTranslatingRows] = useState<Set<number>>(new Set());
  const { transcribe, cancel, clearError, isLoading, error, progress } = useTranscription();
  const {
    translate,
    cancelTranslation,
    clearTranslationError,
    isTranslating,
    translationError,
  } = useTranslation();

  const handleFileSelected = useCallback((selectedFile: File) => {
    setFile(selectedFile);
  }, []);

  const handleTranscribe = useCallback(async () => {
    if (!file || !configValid) return;
    setAppState('transcribing');

    const result = await transcribe(file, azureConfig);
    if (result) {
      setSegments(result);
      setAppState('editing');
    } else if (!isLoading) {
      setAppState('error');
    }
  }, [file, transcribe, isLoading]);

  const handleCancel = useCallback(() => {
    cancel();
    setAppState('setup');
  }, [cancel]);

  const handleSegmentChange = useCallback((index: number, newText: string) => {
    setSegments((prev) =>
      prev.map((seg, i) => (i === index ? { ...seg, text: newText } : seg))
    );
  }, []);

  const handleTranslatedSegmentChange = useCallback((index: number, newText: string) => {
    setSegments((prev) =>
      prev.map((seg, i) => (i === index ? { ...seg, translatedText: newText } : seg))
    );
  }, []);

  const handleTranslate = useCallback(
    async (targetLanguage: string) => {
      clearTranslationError();
      const translated = await translate(segments, targetLanguage, azureConfig);
      if (translated) {
        setSegments((prev) =>
          prev.map((seg, i) => ({ ...seg, translatedText: translated[i] }))
        );
      }
    },
    [segments, translate, clearTranslationError]
  );

  const handleTranslateSingle = useCallback(
    async (index: number) => {
      setTranslatingRows((prev) => new Set(prev).add(index));
      try {
        const translated = await translateSingleText(
          segments[index].text,
          targetLanguage,
          azureConfig
        );
        setSegments((prev) =>
          prev.map((seg, i) => (i === index ? { ...seg, translatedText: translated } : seg))
        );
      } catch {
        // Silently fail for single row — user can retry
      } finally {
        setTranslatingRows((prev) => {
          const next = new Set(prev);
          next.delete(index);
          return next;
        });
      }
    },
    [segments, targetLanguage]
  );

  const handleStartOver = useCallback(() => {
    setFile(null);
    setSegments([]);
    clearError();
    clearTranslationError();
    setAppState('setup');
  }, [clearError, clearTranslationError]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-gray-100">Subtitle Generator</h1>
        <p className="mt-1 text-sm text-gray-400">
          Generate subtitles from audio or video using Azure OpenAI Whisper
        </p>
      </header>

      {appState === 'setup' && (
        <div className="space-y-6">
          {!configValid && (
            <div className="flex items-start gap-3 rounded-lg border border-yellow-900/50 bg-yellow-950/50 p-4">
              <AlertCircle size={20} className="mt-0.5 flex-shrink-0 text-yellow-400" />
              <div>
                <p className="font-medium text-yellow-300">Missing configuration</p>
                <p className="mt-1 text-sm text-yellow-400/80">
                  Set VITE_AZURE_ENDPOINT, VITE_AZURE_WHISPER_DEPLOYMENT, and VITE_AZURE_API_KEY in your .env file.
                </p>
              </div>
            </div>
          )}
          <FileUploader
            onFileSelected={handleFileSelected}
            disabled={!configValid}
          />

          {file && (
            <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-200">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {(file.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
                <button
                  onClick={handleTranscribe}
                  disabled={!configValid}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Transcribe
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {appState === 'transcribing' && file && (
        <TranscriptionProgress
          fileName={file.name}
          onCancel={handleCancel}
          progress={progress}
        />
      )}

      {appState === 'editing' && (
        <div className="space-y-4">
          {azureConfig.gptDeploymentName.trim() && (
            <TranslationControls
              onTranslate={handleTranslate}
              onCancel={cancelTranslation}
              isTranslating={isTranslating}
              translationError={translationError}
              disabled={segments.length === 0}
              targetLanguage={targetLanguage}
              onTargetLanguageChange={setTargetLanguage}
            />
          )}
          <SubtitleEditor
            segments={segments}
            onSegmentChange={handleSegmentChange}
            onTranslatedSegmentChange={handleTranslatedSegmentChange}
            onTranslateSingle={handleTranslateSingle}
            translatingRows={translatingRows}
          />
          <div className="flex items-center justify-between border-t border-gray-800 pt-4">
            <button
              onClick={handleStartOver}
              className="flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2.5 text-sm text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
            >
              <RotateCcw size={16} />
              Start Over
            </button>
            <ExportButton
              segments={segments}
              fileName={file?.name ?? 'subtitle'}
              disabled={segments.length === 0}
            />
          </div>
        </div>
      )}

      {appState === 'error' && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-red-900/50 bg-red-950/50 p-4">
            <AlertCircle size={20} className="mt-0.5 flex-shrink-0 text-red-400" />
            <div>
              <p className="font-medium text-red-300">Transcription failed</p>
              <p className="mt-1 text-sm text-red-400/80">
                {error || 'An unexpected error occurred.'}
              </p>
            </div>
          </div>
          <button
            onClick={handleStartOver}
            className="flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2.5 text-sm text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
          >
            <RotateCcw size={16} />
            Start Over
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
