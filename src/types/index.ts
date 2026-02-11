export interface WhisperSegment {
  id: number;
  seek: number;
  start: number;
  end: number;
  text: string;
  tokens: number[];
  temperature: number;
  avg_logprob: number;
  compression_ratio: number;
  no_speech_prob: number;
}

export interface WhisperResponse {
  task: string;
  language: string;
  duration: number;
  text: string;
  segments: WhisperSegment[];
}

export interface Segment {
  id: number;
  start: number;
  end: number;
  text: string;
  translatedText?: string;
}

export interface AzureConfig {
  endpoint: string;
  deploymentName: string;
  gptDeploymentName: string;
  apiKey: string;
}

export type AppState = 'setup' | 'transcribing' | 'editing' | 'error';

export interface TranscriptionProgress {
  phase: 'preparing' | 'transcribing';
  currentChunk: number;
  totalChunks: number;
  partialSegments?: Segment[];
  uploadProgress?: number; // 0-100 percentage for current chunk upload
}

export interface ContextFields {
  type: string;
  speakers: string;
  topic: string;
  keyTerms: string;
  notes: string;
}

export type TranscriptionStatus = 'transcribing' | 'paused' | 'completed' | 'stopped' | 'error';

export type ChunkStatus = 'not-started' | 'transcribing' | 'completed' | 'failed';

export interface ChunkData {
  index: number;
  startTime: number;
  duration: number;
  status: ChunkStatus;
  segments: Segment[];
  errorMessage?: string;
}

export interface HistoryEntry {
  id: string;
  fileName: string;
  createdAt: number;
  contextFields: ContextFields;
  segments: Segment[];
  targetLanguage: string | null;
  hasTranslation: boolean;
  segmentCount: number;
  status: TranscriptionStatus;
  errorMessage?: string;
  // Chunk-based transcription data
  chunks?: ChunkData[];
  totalDuration?: number;
}
