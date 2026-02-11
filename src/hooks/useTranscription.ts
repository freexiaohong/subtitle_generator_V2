import { useState, useRef, useCallback } from 'react';
import { transcribeAudio } from '../services/whisperApi';
import { transcribeChunks, transcribeSingleChunk } from '../services/chunkedTranscription';
import { chunkAudioFile } from '../utils/audioChunker';
import type { AudioChunk } from '../utils/audioChunker';
import { DIRECT_UPLOAD_LIMIT } from '../utils/fileValidation';
import type { AzureConfig, Segment, TranscriptionProgress } from '../types';

export function useTranscription() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<TranscriptionProgress | null>(null);
  const [partialSegments, setPartialSegments] = useState<Segment[]>([]);
  const [chunks, setChunks] = useState<AudioChunk[]>([]);
  const [totalDuration, setTotalDuration] = useState<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const transcribe = useCallback(
    async (file: File, config: AzureConfig, prompt?: string): Promise<Segment[] | null> => {
      setIsLoading(true);
      setError(null);
      setProgress(null);
      setPartialSegments([]);
      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;

      try {
        if (file.size <= DIRECT_UPLOAD_LIMIT) {
          // Small file: send directly
          const response = await transcribeAudio(file, config, signal, prompt);
          return (response.segments || []).map((seg, idx) => ({
            id: idx + 1,
            start: seg.start,
            end: seg.end,
            text: seg.text,
          }));
        }

        // Large file: chunk and transcribe
        setProgress({ phase: 'preparing', currentChunk: 0, totalChunks: 0 });
        const { chunks } = await chunkAudioFile(file);

        if (signal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }

        const segments = await transcribeChunks(
          chunks,
          config,
          (p) => {
            setProgress(p);
            if (p.partialSegments) {
              setPartialSegments(p.partialSegments);
            }
          },
          signal,
          prompt
        );

        return segments;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null;
        }
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred';
        setError(message);
        throw err; // Re-throw to let TranscriptionContext handle it properly
      } finally {
        setIsLoading(false);
        setProgress(null);
        setPartialSegments([]);
        abortControllerRef.current = null;
      }
    },
    []
  );

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Prepare audio file for chunked transcription without auto-transcribing
   * Returns chunks that can be transcribed individually
   */
  const prepareChunks = useCallback(
    async (file: File): Promise<{ chunks: AudioChunk[]; totalDuration: number }> => {
      setIsLoading(true);
      setError(null);
      setChunks([]);
      setTotalDuration(0);

      try {
        const result = await chunkAudioFile(file);
        setChunks(result.chunks);
        setTotalDuration(result.totalDuration);
        return result;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to prepare audio chunks';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  /**
   * Transcribe a single chunk by index
   */
  const transcribeChunk = useCallback(
    async (
      chunkIndex: number,
      audioChunks: AudioChunk[],
      config: AzureConfig,
      prompt?: string
    ): Promise<Segment[]> => {
      if (chunkIndex < 0 || chunkIndex >= audioChunks.length) {
        throw new Error('Invalid chunk index');
      }

      setIsLoading(true);
      setError(null);
      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;

      try {
        setProgress({
          phase: 'transcribing',
          currentChunk: chunkIndex + 1,
          totalChunks: audioChunks.length,
          uploadProgress: 0,
        });

        const segments = await transcribeSingleChunk(
          audioChunks[chunkIndex],
          config,
          signal,
          prompt,
          (uploadPercent) => {
            setProgress({
              phase: 'transcribing',
              currentChunk: chunkIndex + 1,
              totalChunks: audioChunks.length,
              uploadProgress: uploadPercent,
            });
          }
        );

        return segments;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        const message = err instanceof Error ? err.message : 'An unexpected error occurred';
        setError(message);
        throw err;
      } finally {
        setIsLoading(false);
        setProgress(null);
        abortControllerRef.current = null;
      }
    },
    []
  );

  return {
    transcribe,
    cancel,
    clearError,
    isLoading,
    error,
    progress,
    partialSegments,
    prepareChunks,
    transcribeChunk,
    chunks,
    totalDuration,
  };
}
