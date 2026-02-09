import { useState, useRef, useCallback } from 'react';
import { transcribeAudio } from '../services/whisperApi';
import { transcribeChunks } from '../services/chunkedTranscription';
import { chunkAudioFile } from '../utils/audioChunker';
import { DIRECT_UPLOAD_LIMIT } from '../utils/fileValidation';
import type { AzureConfig, Segment, TranscriptionProgress } from '../types';

export function useTranscription() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<TranscriptionProgress | null>(null);
  const [partialSegments, setPartialSegments] = useState<Segment[]>([]);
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
        return null;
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

  return { transcribe, cancel, clearError, isLoading, error, progress, partialSegments };
}
