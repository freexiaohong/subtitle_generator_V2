import { createContext, useContext, useState, useCallback, useRef, useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { AzureConfig, Segment, TranscriptionProgress, ChunkData } from '../types';
import type { AudioChunk } from '../utils/audioChunker';
import { useTranscription } from '../hooks/useTranscription';
import { useTranscriptionHistory } from '../hooks/useTranscriptionHistory';

interface ActiveTranscription {
  id: string;
  fileName: string;
  azureConfig: AzureConfig;
  context?: string;
  isPaused: boolean;
}

interface TranscriptionContextType {
  activeTranscriptionId: string | null;
  progress: TranscriptionProgress | null;
  partialSegments: Segment[];
  isTranscribing: boolean;
  isPaused: boolean;
  startTranscription: (
    id: string,
    file: File,
    azureConfig: AzureConfig,
    context?: string
  ) => Promise<Segment[] | null>;
  pauseTranscription: () => void;
  resumeTranscription: () => void;
  stopTranscription: () => void;
  getTranscriptionState: (id: string) => {
    isActive: boolean;
    progress: TranscriptionProgress | null;
    partialSegments: Segment[];
    isPaused: boolean;
  } | null;
  // Chunk-based transcription
  prepareChunkedTranscription: (
    id: string,
    file: File,
    azureConfig: AzureConfig,
    context?: string
  ) => Promise<void>;
  transcribeChunkById: (
    id: string,
    chunkIndex: number
  ) => Promise<void>;
}

const TranscriptionContext = createContext<TranscriptionContextType | undefined>(undefined);

export function TranscriptionProvider({ children }: { children: ReactNode }) {
  const [activeTranscription, setActiveTranscription] = useState<ActiveTranscription | null>(null);
  const { transcribe, cancel, progress, partialSegments, prepareChunks, transcribeChunk } = useTranscription();
  const { updateHistorySegments, updateHistoryStatus, updateHistoryEntry, getHistoryEntry } = useTranscriptionHistory();
  const transcriptionPromiseRef = useRef<Promise<Segment[] | null> | null>(null);

  // Store audio chunks and config for chunk-based transcription
  const [audioChunks, setAudioChunks] = useState<AudioChunk[]>([]);
  const [chunkAzureConfig, setChunkAzureConfig] = useState<AzureConfig | null>(null);
  const [chunkPrompt, setChunkPrompt] = useState<string | undefined>(undefined);

  // Automatically save partial segments to history as they arrive
  useEffect(() => {
    if (activeTranscription && partialSegments.length > 0) {
      console.log(`[TranscriptionContext] Saving ${partialSegments.length} segments for ${activeTranscription.id}`);
      updateHistorySegments(activeTranscription.id, partialSegments);
    }
  }, [activeTranscription, partialSegments, updateHistorySegments]);

  const startTranscription = useCallback(
    async (id: string, file: File, azureConfig: AzureConfig, context?: string) => {
      // Set active transcription
      setActiveTranscription({
        id,
        fileName: file.name,
        azureConfig,
        context,
        isPaused: false,
      });

      try {
        // Start transcription
        console.log(`[TranscriptionContext] Starting transcription for ${id}`);
        const promise = transcribe(file, azureConfig, context);
        transcriptionPromiseRef.current = promise;
        const result = await promise;

        // Save final result and update status
        if (result) {
          console.log(`[TranscriptionContext] Transcription completed for ${id}, saving ${result.length} segments`);
          updateHistorySegments(id, result);
          updateHistoryStatus(id, 'completed');
        } else {
          console.log(`[TranscriptionContext] Transcription stopped for ${id}`);
          updateHistoryStatus(id, 'stopped');
        }

        // Clear active transcription when done
        setActiveTranscription(null);
        transcriptionPromiseRef.current = null;

        return result;
      } catch (error) {
        // Handle error
        console.error(`[TranscriptionContext] Transcription error for ${id}:`, error);
        updateHistoryStatus(id, 'error', error instanceof Error ? error.message : 'Unknown error');
        setActiveTranscription(null);
        transcriptionPromiseRef.current = null;
        throw error;
      }
    },
    [transcribe, updateHistorySegments, updateHistoryStatus]
  );

  const pauseTranscription = useCallback(() => {
    if (activeTranscription) {
      setActiveTranscription({ ...activeTranscription, isPaused: true });
      // TODO: Implement actual pause logic in transcription hook
    }
  }, [activeTranscription]);

  const resumeTranscription = useCallback(() => {
    if (activeTranscription) {
      setActiveTranscription({ ...activeTranscription, isPaused: false });
      // TODO: Implement actual resume logic in transcription hook
    }
  }, [activeTranscription]);

  const stopTranscription = useCallback(() => {
    const id = activeTranscription?.id;
    cancel();
    if (id) {
      updateHistoryStatus(id, 'stopped');
    }
    setActiveTranscription(null);
    transcriptionPromiseRef.current = null;
  }, [cancel, activeTranscription, updateHistoryStatus]);

  const getTranscriptionState = useCallback(
    (id: string) => {
      if (activeTranscription?.id === id) {
        return {
          isActive: true,
          progress,
          partialSegments,
          isPaused: activeTranscription.isPaused,
        };
      }
      return null;
    },
    [activeTranscription, progress, partialSegments]
  );

  /**
   * Prepare file for chunk-based transcription (only auto-transcribe first chunk)
   */
  const prepareChunkedTranscription = useCallback(
    async (id: string, file: File, azureConfig: AzureConfig, context?: string) => {
      try {
        console.log(`[TranscriptionContext] Preparing chunks for ${id}`);
        const { chunks, totalDuration } = await prepareChunks(file);

        // Store chunks and config for later use
        setAudioChunks(chunks);
        setChunkAzureConfig(azureConfig);
        setChunkPrompt(context);

        // Initialize chunk data in history
        const chunkData: ChunkData[] = chunks.map((chunk, index) => ({
          index,
          startTime: chunk.startTime,
          duration: chunk.duration,
          status: index === 0 ? 'transcribing' : 'not-started',
          segments: [],
        }));

        // Update history with chunk data
        updateHistoryEntry(id, [], null, {
          chunks: chunkData,
          totalDuration,
        });

        // Auto-transcribe first chunk only
        if (chunks.length > 0) {
          console.log(`[TranscriptionContext] Auto-transcribing chunk 0 for ${id}`);
          setActiveTranscription({ id, fileName: file.name, azureConfig, context, isPaused: false });

          const segments = await transcribeChunk(0, chunks, azureConfig, context);

          // Update the first chunk with transcribed segments
          chunkData[0].status = 'completed';
          chunkData[0].segments = segments;

          updateHistoryEntry(id, segments, null, { chunks: chunkData });
          updateHistoryStatus(id, 'completed');
          setActiveTranscription(null);

          console.log(`[TranscriptionContext] Chunk 0 completed with ${segments.length} segments`);
        }
      } catch (error) {
        console.error(`[TranscriptionContext] Error preparing chunks for ${id}:`, error);
        updateHistoryStatus(id, 'error', error instanceof Error ? error.message : 'Unknown error');
        throw error;
      }
    },
    [prepareChunks, transcribeChunk, updateHistoryEntry, updateHistoryStatus]
  );

  /**
   * Transcribe a specific chunk by index
   */
  const transcribeChunkById = useCallback(
    async (id: string, chunkIndex: number) => {
      const entry = getHistoryEntry(id);
      if (!entry || !entry.chunks || !audioChunks.length || !chunkAzureConfig) {
        throw new Error('Chunk data not found. Please restart transcription.');
      }

      const chunkData = entry.chunks[chunkIndex];
      if (!chunkData) {
        throw new Error('Invalid chunk index');
      }

      if (chunkData.status === 'completed') {
        console.log(`[TranscriptionContext] Chunk ${chunkIndex} already completed`);
        return;
      }

      try {
        console.log(`[TranscriptionContext] Transcribing chunk ${chunkIndex} for ${id}`);
        setActiveTranscription({ id, fileName: entry.fileName, azureConfig: chunkAzureConfig, context: chunkPrompt, isPaused: false });

        // Update chunk status to transcribing
        const updatedChunks = [...entry.chunks];
        updatedChunks[chunkIndex] = { ...chunkData, status: 'transcribing' };
        updateHistoryEntry(id, entry.segments, entry.targetLanguage, { chunks: updatedChunks });

        // Transcribe the chunk
        const segments = await transcribeChunk(chunkIndex, audioChunks, chunkAzureConfig, chunkPrompt);

        // Update chunk with results
        updatedChunks[chunkIndex] = {
          ...chunkData,
          status: 'completed',
          segments,
        };

        // Merge all completed chunk segments
        const allSegments = updatedChunks.flatMap(c => c.segments);

        updateHistoryEntry(id, allSegments, entry.targetLanguage, { chunks: updatedChunks });
        setActiveTranscription(null);

        console.log(`[TranscriptionContext] Chunk ${chunkIndex} completed with ${segments.length} segments`);
      } catch (error) {
        console.error(`[TranscriptionContext] Error transcribing chunk ${chunkIndex}:`, error);

        // Update chunk status to failed
        const updatedChunks = [...entry.chunks];
        updatedChunks[chunkIndex] = {
          ...chunkData,
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        };
        updateHistoryEntry(id, entry.segments, entry.targetLanguage, { chunks: updatedChunks });
        setActiveTranscription(null);
        throw error;
      }
    },
    [audioChunks, chunkAzureConfig, chunkPrompt, transcribeChunk, getHistoryEntry, updateHistoryEntry]
  );

  const contextValue = useMemo(
    () => ({
      activeTranscriptionId: activeTranscription?.id ?? null,
      progress,
      partialSegments,
      isTranscribing: !!activeTranscription,
      isPaused: activeTranscription?.isPaused ?? false,
      startTranscription,
      pauseTranscription,
      resumeTranscription,
      stopTranscription,
      getTranscriptionState,
      prepareChunkedTranscription,
      transcribeChunkById,
    }),
    [
      activeTranscription,
      progress,
      partialSegments,
      startTranscription,
      pauseTranscription,
      resumeTranscription,
      stopTranscription,
      getTranscriptionState,
      prepareChunkedTranscription,
      transcribeChunkById,
    ]
  );

  return (
    <TranscriptionContext.Provider value={contextValue}>
      {children}
    </TranscriptionContext.Provider>
  );
}

export function useTranscriptionContext() {
  const context = useContext(TranscriptionContext);
  if (!context) {
    throw new Error('useTranscriptionContext must be used within TranscriptionProvider');
  }
  return context;
}
