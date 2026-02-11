import { useCallback, useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import type { AzureConfig, Segment, ChunkData } from '../types';
import { useTranscriptionContext } from '../contexts/TranscriptionContext';
import { useTranscriptionHistory } from '../hooks/useTranscriptionHistory';
import { useTranslation } from '../hooks/useTranslation';
import { translateSingleText } from '../services/gptApi';
import { buildContextString } from '../utils/contextBuilder';
import { splitFileName } from '../utils/fileHelpers';
import { DIRECT_UPLOAD_LIMIT } from '../utils/fileValidation';
import { SubtitleEditor } from '../components/SubtitleEditor';
import { TranslationControls } from '../components/TranslationControls';
import { TranscriptionControls } from '../components/TranscriptionControls';
import { ExportButton } from '../components/ExportButton';
import { TranscriptionProgress } from '../components/TranscriptionProgress';
import { TopProgressBar } from '../components/TopProgressBar';
import { ChunkSidebar } from '../components/ChunkSidebar';
import { Home, AlertCircle } from 'lucide-react';

interface EditPageProps {
  azureConfig: AzureConfig;
}

export function EditPage({ azureConfig }: EditPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { history, updateHistoryEntry, updateHistorySegments, updateHistoryStatus } =
    useTranscriptionHistory();
  const { translate, cancelTranslation, clearTranslationError, isTranslating, translationError } =
    useTranslation();
  const transcriptionContext = useTranscriptionContext();

  const [segments, setSegments] = useState<Segment[]>([]);
  const [targetLanguage, setTargetLanguage] = useState('Chinese (Simplified)');
  const [fileName, setFileName] = useState('subtitle');
  const [contextFields, setContextFields] = useState({
    type: '',
    speakers: '',
    topic: '',
    keyTerms: '',
    notes: '',
  });
  const [translatingRows, setTranslatingRows] = useState<Set<number>>(new Set());
  const [notFound, setNotFound] = useState(false);
  const [isTranscribingEntry, setIsTranscribingEntry] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [selectedChunkIndex, setSelectedChunkIndex] = useState<number | null>(null);
  const [chunks, setChunks] = useState<ChunkData[]>([]);

  // Load history entry (runs on mount and when id changes, or when the specific entry's segment/chunk count changes)
  const currentEntryData = useMemo(() => {
    const entry = history.find((h) => h.id === id);
    return {
      segmentCount: entry?.segments.length ?? 0,
      chunkCount: entry?.chunks?.length ?? 0,
    };
  }, [history, id]);

  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setIsInitialLoad(false);
      return;
    }

    const entry = history.find((h) => h.id === id);
    if (!entry) {
      // Give localStorage sync a moment to complete on initial load
      if (isInitialLoad) {
        const timer = setTimeout(() => {
          const retryEntry = history.find((h) => h.id === id);
          if (!retryEntry) {
            setNotFound(true);
          }
          setIsInitialLoad(false);
        }, 100);
        return () => clearTimeout(timer);
      }
      setNotFound(true);
      return;
    }

    setIsInitialLoad(false);

    console.log(`[EditPage] Loading entry ${id}: ${entry.segments.length} segments, status: ${entry.status}`);
    setSegments(entry.segments);
    setFileName(entry.fileName);
    setContextFields(entry.contextFields);
    if (entry.targetLanguage) {
      setTargetLanguage(entry.targetLanguage);
    }

    // Load chunks if available
    if (entry.chunks) {
      setChunks(entry.chunks);
      // Auto-select first chunk if not already selected
      if (selectedChunkIndex === null) {
        setSelectedChunkIndex(0);
      }
    } else {
      setChunks([]);
      setSelectedChunkIndex(null);
    }
  }, [id, currentEntryData.segmentCount, currentEntryData.chunkCount, selectedChunkIndex]);

  // Check if we should connect to or start transcription (runs only on mount)
  useEffect(() => {
    if (!id) return;

    const entry = history.find((h) => h.id === id);
    if (!entry) return;

    // Check if transcription is already running for this entry
    const isAlreadyTranscribing = transcriptionContext.activeTranscriptionId === id;
    if (isAlreadyTranscribing) {
      console.log(`[EditPage] Reconnecting to active transcription for ${id}`);
      setIsTranscribingEntry(true);
      return;
    }

    // Check if we need to start transcription (only on first navigation from HomePage)
    const locationState = location.state as {
      file?: File;
      azureConfig?: AzureConfig;
      context?: string;
    } | null;

    if (entry.status === 'transcribing' && locationState?.file && !transcriptionContext.isTranscribing) {
      const file = locationState.file;
      const config = locationState.azureConfig || azureConfig;
      const context = locationState.context;

      // Use chunked transcription for large files
      if (file.size > DIRECT_UPLOAD_LIMIT) {
        console.log(`[EditPage] Starting chunked transcription for ${id}`);
        setIsTranscribingEntry(true);
        transcriptionContext
          .prepareChunkedTranscription(id, file, config, context)
          .then(() => {
            setIsTranscribingEntry(false);
          })
          .catch(() => {
            setIsTranscribingEntry(false);
          });
      } else {
        // Use direct transcription for small files
        console.log(`[EditPage] Starting direct transcription for ${id}`);
        setIsTranscribingEntry(true);
        transcriptionContext
          .startTranscription(id, file, config, context)
          .then(() => {
            setIsTranscribingEntry(false);
          })
          .catch(() => {
            setIsTranscribingEntry(false);
          });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Update segments from live transcription
  useEffect(() => {
    if (transcriptionContext.activeTranscriptionId === id && transcriptionContext.partialSegments.length > 0) {
      setSegments(transcriptionContext.partialSegments);
      // Also update history with partial segments
      if (id) {
        updateHistorySegments(id, transcriptionContext.partialSegments);
      }
    }
  }, [id, transcriptionContext.activeTranscriptionId, transcriptionContext.partialSegments, updateHistorySegments]);

  const handleSegmentChange = useCallback((index: number, newText: string) => {
    setSegments((prev) => prev.map((seg, i) => (i === index ? { ...seg, text: newText } : seg)));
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

      // Find segments that need translation
      const segmentsToTranslate: Segment[] = [];
      const indexMap: number[] = [];

      segments.forEach((seg, index) => {
        if (!seg.translatedText) {
          segmentsToTranslate.push(seg);
          indexMap.push(index);
        }
      });

      if (segmentsToTranslate.length === 0) {
        return;
      }

      const translated = await translate(segmentsToTranslate, targetLanguage, azureConfig, context);
      if (translated) {
        const updatedSegments = segments.map((seg, i) => {
          const translatedIndex = indexMap.indexOf(i);
          if (translatedIndex !== -1) {
            return { ...seg, translatedText: translated[translatedIndex] };
          }
          return seg;
        });

        setSegments(updatedSegments);

        // Update history entry
        if (id) {
          updateHistoryEntry(id, updatedSegments, targetLanguage);
        }
      }
    },
    [
      segments,
      translate,
      clearTranslationError,
      contextFields,
      azureConfig,
      id,
      updateHistoryEntry,
    ]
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
        // Silently fail for single row
      } finally {
        setTranslatingRows((prev) => {
          const next = new Set(prev);
          next.delete(index);
          return next;
        });
      }
    },
    [segments, targetLanguage, contextFields, azureConfig]
  );

  const handleBackToHome = useCallback(() => {
    navigate('/');
  }, [navigate]);

  const handleStopTranscription = useCallback(() => {
    transcriptionContext.stopTranscription();
    setIsTranscribingEntry(false);
  }, [transcriptionContext]);

  const handlePauseTranscription = useCallback(() => {
    transcriptionContext.pauseTranscription();
    if (id) {
      updateHistoryStatus(id, 'paused');
    }
  }, [id, transcriptionContext, updateHistoryStatus]);

  const handleResumeTranscription = useCallback(() => {
    transcriptionContext.resumeTranscription();
    if (id) {
      updateHistoryStatus(id, 'transcribing');
    }
  }, [id, transcriptionContext, updateHistoryStatus]);

  const handleTranscribeChunk = useCallback(
    async (chunkIndex: number) => {
      if (!id) return;

      try {
        setIsTranscribingEntry(true);
        await transcriptionContext.transcribeChunkById(id, chunkIndex);
      } catch (error) {
        console.error(`[EditPage] Error transcribing chunk ${chunkIndex}:`, error);
      } finally {
        setIsTranscribingEntry(false);
      }
    },
    [id, transcriptionContext]
  );

  // Get segments to display based on selection
  const displaySegments = useMemo(() => {
    if (!chunks.length) {
      return segments; // No chunks, show all segments
    }

    if (selectedChunkIndex === null) {
      return segments; // "All" view, show all segments
    }

    // Show only segments for selected chunk
    const chunk = chunks[selectedChunkIndex];
    return chunk?.segments || [];
  }, [chunks, selectedChunkIndex, segments]);

  const { name: displayName, extension } = useMemo(() => splitFileName(fileName), [fileName]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-red-900/50 bg-red-950/50 p-4">
            <AlertCircle size={20} className="mt-0.5 flex-shrink-0 text-red-400" />
            <div>
              <p className="font-medium text-red-300">Transcription not found</p>
              <p className="mt-1 text-sm text-red-400/80">
                The transcription you're looking for doesn't exist or has been deleted.
              </p>
            </div>
          </div>
          <button
            onClick={handleBackToHome}
            className="flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2.5 text-sm text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
          >
            <Home size={16} />
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const transcriptionState = transcriptionContext.getTranscriptionState(id || '');
  const showProgress = isTranscribingEntry && transcriptionState?.progress;
  const hasChunks = chunks.length > 0;

  return (
    <div className="flex h-screen">
      {/* Chunk Sidebar */}
      {hasChunks && (
        <ChunkSidebar
          chunks={chunks}
          selectedChunkIndex={selectedChunkIndex ?? 0}
          onSelectChunk={setSelectedChunkIndex}
          onTranscribeChunk={handleTranscribeChunk}
          isTranscribing={isTranscribingEntry}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-100">{displayName}</h1>
            {extension && (
              <span className="rounded px-2 py-1 text-xs font-medium bg-gray-800 text-gray-300 border border-gray-700">
                {extension}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-400">
            {hasChunks && selectedChunkIndex !== null ? (
              <>
                Chunk {selectedChunkIndex + 1} of {chunks.length} • {displaySegments.length} segment{displaySegments.length !== 1 ? 's' : ''}
                {isTranscribingEntry && ' (transcribing...)'}
              </>
            ) : (
              <>
                {segments.length} segment{segments.length !== 1 ? 's' : ''}
                {isTranscribingEntry && ' (transcribing...)'}
              </>
            )}
          </p>
        </div>
        <button
          onClick={handleBackToHome}
          className="flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2.5 text-sm text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
        >
          <Home size={16} />
          Back to Home
        </button>
      </header>

      <div className="space-y-4">
        {showProgress && segments.length === 0 ? (
          // Show centered progress when no content yet
          <TranscriptionProgress
            fileName={fileName}
            onCancel={handleStopTranscription}
            progress={transcriptionState.progress}
          />
        ) : (
          <>
            {showProgress && transcriptionState.progress && (
              // Show compact top bar when we have content
              <TopProgressBar
                fileName={fileName}
                onCancel={handleStopTranscription}
                progress={transcriptionState.progress}
              />
            )}

            <TranscriptionControls
              isTranscribing={isTranscribingEntry}
              isPaused={transcriptionContext.isPaused}
              onStop={handleStopTranscription}
              onPause={handlePauseTranscription}
              onResume={handleResumeTranscription}
            />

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
              segments={displaySegments}
              onSegmentChange={handleSegmentChange}
              onTranslatedSegmentChange={handleTranslatedSegmentChange}
              onTranslateSingle={handleTranslateSingle}
              translatingRows={translatingRows}
            />

            <div className="sticky bottom-0 z-10 -mx-4 border-t border-gray-800 bg-gray-950/90 px-4 py-3 backdrop-blur">
              <div className="flex items-center justify-between">
                {hasChunks && selectedChunkIndex !== null && (
                  <div className="text-xs text-gray-400">
                    Exporting: Chunk {selectedChunkIndex + 1}
                  </div>
                )}
                <div className={hasChunks && selectedChunkIndex !== null ? '' : 'ml-auto'}>
                  <ExportButton
                    segments={selectedChunkIndex !== null && hasChunks ? displaySegments : segments}
                    fileName={hasChunks && selectedChunkIndex !== null ? `${fileName.replace(/\.[^.]+$/, '')}_chunk${selectedChunkIndex + 1}` : fileName}
                    disabled={displaySegments.length === 0}
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
    </div>
    </div>
  );
}
