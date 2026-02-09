import { useState, useRef, useCallback } from 'react';
import { translateSegments } from '../services/gptApi';
import type { AzureConfig, Segment } from '../types';

export function useTranslation() {
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const translate = useCallback(
    async (
      segments: Segment[],
      targetLanguage: string,
      config: AzureConfig,
      context?: string
    ): Promise<string[] | null> => {
      setIsTranslating(true);
      setTranslationError(null);
      abortControllerRef.current = new AbortController();

      try {
        const translated = await translateSegments(
          segments,
          targetLanguage,
          config,
          abortControllerRef.current.signal,
          context
        );
        return translated;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null;
        }
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred';
        setTranslationError(message);
        return null;
      } finally {
        setIsTranslating(false);
        abortControllerRef.current = null;
      }
    },
    []
  );

  const cancelTranslation = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const clearTranslationError = useCallback(() => {
    setTranslationError(null);
  }, []);

  return {
    translate,
    cancelTranslation,
    clearTranslationError,
    isTranslating,
    translationError,
  };
}
