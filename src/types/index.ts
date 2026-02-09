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
