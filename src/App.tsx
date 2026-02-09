import { useState, useCallback, useEffect } from 'react';
import type { AppState, AzureConfig, ContextFields, Segment } from './types';
import { useTranscription } from './hooks/useTranscription';
import { useTranslation } from './hooks/useTranslation';
import { translateSingleText } from './services/gptApi';
import { buildContextString } from './utils/contextBuilder';
import { FileUploader } from './components/FileUploader';
import { ContextForm } from './components/ContextForm';
import { TranscriptionProgress } from './components/TranscriptionProgress';
import { TopProgressBar } from './components/TopProgressBar';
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
  const [contextFields, setContextFields] = useState<ContextFields>({ type: '', speakers: '', topic: '', keyTerms: '', notes: '' });
  const [translatingRows, setTranslatingRows] = useState<Set<number>>(new Set());
  const { transcribe, cancel, clearError, isLoading, error, progress, partialSegments } = useTranscription();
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
    setSegments([]); // Clear previous segments

    const context = buildContextString(contextFields);
    const result = await transcribe(file, azureConfig, context || undefined);
    if (result) {
      setSegments(result);
      setAppState('editing');
    } else if (!isLoading) {
      setAppState('error');
    }
  }, [file, transcribe, isLoading, contextFields]);

  // Sync partial segments to main segments state during transcription
  useEffect(() => {
    if (appState === 'transcribing' && partialSegments.length > 0) {
      setSegments(partialSegments);
    }
  }, [partialSegments, appState]);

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
      const context = buildContextString(contextFields);

      // Find segments that need translation (don't have translatedText)
      const segmentsToTranslate: Segment[] = [];
      const indexMap: number[] = []; // Maps translated result index to original segment index

      segments.forEach((seg, index) => {
        if (!seg.translatedText) {
          segmentsToTranslate.push(seg);
          indexMap.push(index);
        }
      });

      // If no segments need translation, we're done
      if (segmentsToTranslate.length === 0) {
        return;
      }

      const translated = await translate(segmentsToTranslate, targetLanguage, azureConfig, context);
      if (translated) {
        setSegments((prev) =>
          prev.map((seg, i) => {
            // Check if this segment was translated in this batch
            const translatedIndex = indexMap.indexOf(i);
            if (translatedIndex !== -1) {
              return { ...seg, translatedText: translated[translatedIndex] };
            }
            // Keep existing translation
            return seg;
          })
        );
      }
    },
    [segments, translate, clearTranslationError, contextFields]
  );

  const handleTranslateSingle = useCallback(
    async (index: number) => {
      setTranslatingRows((prev) => new Set(prev).add(index));
      try {
        const context = buildContextString(contextFields);
        const translated = await translateSingleText(
          segments[index].text,
          targetLanguage,
          azureConfig,
          context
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
    [segments, targetLanguage, contextFields]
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

          <ContextForm value={contextFields} onChange={setContextFields} />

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
        <>
          {segments.length === 0 ? (
            // Show centered progress when no content yet
            <TranscriptionProgress
              fileName={file.name}
              onCancel={handleCancel}
              progress={progress}
            />
          ) : (
            // Show compact top bar once we have content
            <div className="space-y-4">
              <TopProgressBar
                fileName={file.name}
                onCancel={handleCancel}
                progress={progress}
              />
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
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-sm text-gray-400">
                      Preview ({segments.length} segment{segments.length !== 1 ? 's' : ''} so far)
                    </p>
                  </div>
                  <SubtitleEditor
                    segments={segments}
                    onSegmentChange={handleSegmentChange}
                    onTranslatedSegmentChange={handleTranslatedSegmentChange}
                    onTranslateSingle={handleTranslateSingle}
                    translatingRows={translatingRows}
                  />
                </div>
              </div>
              <div className="sticky bottom-0 z-10 -mx-4 border-t border-gray-800 bg-gray-950/90 px-4 py-3 backdrop-blur">
                <div className="flex items-center justify-end">
                  <ExportButton
                    segments={segments}
                    fileName={file.name}
                    disabled={segments.length === 0}
                  />
                </div>
              </div>
            </div>
          )}
        </>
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
          <div className="sticky bottom-0 z-10 -mx-4 border-t border-gray-800 bg-gray-950/90 px-4 py-3 backdrop-blur">
            <div className="flex items-center justify-between">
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
