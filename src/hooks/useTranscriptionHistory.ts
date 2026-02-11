import { useCallback, useMemo, useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { HistoryEntry, Segment, ContextFields, TranscriptionStatus } from '../types';

const HISTORY_KEY = 'transcription_history';
const MAX_HISTORY_ITEMS = 50;

export function useTranscriptionHistory() {
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>(HISTORY_KEY, []);

  // Migrate old entries to have status field (runs once on mount)
  useEffect(() => {
    const needsMigration = history.some((entry) => !entry.status);
    if (needsMigration) {
      setHistory((prev) =>
        prev.map((entry) => ({
          ...entry,
          status: entry.status || ('completed' as TranscriptionStatus),
        }))
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // Create a new history entry (typically before transcription starts)
  const createHistoryEntry = useCallback((
    fileName: string,
    contextFields: ContextFields,
    status: TranscriptionStatus = 'transcribing'
  ): string => {
    const newEntry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fileName,
      createdAt: Date.now(),
      contextFields,
      segments: [],
      targetLanguage: null,
      hasTranslation: false,
      segmentCount: 0,
      status,
    };

    setHistory(prev => {
      const updated = [newEntry, ...prev];
      return updated.slice(0, MAX_HISTORY_ITEMS);
    });

    return newEntry.id;
  }, [setHistory]);

  // Legacy method for backward compatibility
  const addHistoryEntry = useCallback((
    fileName: string,
    segments: Segment[],
    contextFields: ContextFields,
    targetLanguage: string | null
  ): string => {
    const hasTranslation = segments.some(s => s.translatedText !== undefined);

    const newEntry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fileName,
      createdAt: Date.now(),
      contextFields,
      segments,
      targetLanguage: hasTranslation ? targetLanguage : null,
      hasTranslation,
      segmentCount: segments.length,
      status: 'completed',
    };

    setHistory(prev => {
      const updated = [newEntry, ...prev];
      return updated.slice(0, MAX_HISTORY_ITEMS);
    });

    return newEntry.id;
  }, [setHistory]);

  // Update segments for an entry (for partial results)
  const updateHistorySegments = useCallback((
    id: string,
    segments: Segment[]
  ) => {
    setHistory(prev => {
      const entryExists = prev.some(entry => entry.id === id);
      if (!entryExists) {
        console.warn(`[useTranscriptionHistory] Entry ${id} not found in history!`);
        return prev;
      }

      const updated = prev.map(entry => {
        if (entry.id === id) {
          return {
            ...entry,
            segments,
            segmentCount: segments.length,
          };
        }
        return entry;
      });

      console.log(`[useTranscriptionHistory] Updated entry ${id} with ${segments.length} segments`);
      return updated;
    });
  }, [setHistory]);

  // Update status of an entry
  const updateHistoryStatus = useCallback((
    id: string,
    status: TranscriptionStatus,
    errorMessage?: string
  ) => {
    setHistory(prev => prev.map(entry => {
      if (entry.id === id) {
        return {
          ...entry,
          status,
          errorMessage,
        };
      }
      return entry;
    }));
  }, [setHistory]);

  // Update translation for an entry (and optionally chunk data)
  const updateHistoryEntry = useCallback((
    id: string,
    segments: Segment[],
    targetLanguage: string | null,
    additionalData?: Partial<HistoryEntry>
  ) => {
    setHistory(prev => prev.map(entry => {
      if (entry.id === id) {
        return {
          ...entry,
          segments,
          targetLanguage: targetLanguage ?? entry.targetLanguage,
          hasTranslation: targetLanguage ? true : entry.hasTranslation,
          segmentCount: segments.length,
          ...additionalData,
        };
      }
      return entry;
    }));
  }, [setHistory]);

  // Get a single history entry
  const getHistoryEntry = useCallback((id: string): HistoryEntry | undefined => {
    return history.find(entry => entry.id === id);
  }, [history]);

  const deleteHistoryEntry = useCallback((id: string) => {
    setHistory(prev => prev.filter(entry => entry.id !== id));
  }, [setHistory]);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, [setHistory]);

  const sortedHistory = useMemo(() => {
    return [...history].sort((a, b) => b.createdAt - a.createdAt);
  }, [history]);

  return {
    history: sortedHistory,
    createHistoryEntry,
    addHistoryEntry,
    updateHistorySegments,
    updateHistoryStatus,
    updateHistoryEntry,
    getHistoryEntry,
    deleteHistoryEntry,
    clearHistory,
  };
}
