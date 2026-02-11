import type { AzureConfig, Segment, TranscriptionProgress } from '../types';
import type { AudioChunk } from '../utils/audioChunker';
import { transcribeAudio } from './whisperApi';

// Detect if the same text is repeating (hallucination detection)
// Returns the number of repeated segments to remove, or 0 if no repetition
function detectRepetition(segments: Segment[], threshold = 3): number {
  if (segments.length < threshold * 2) return 0;

  // Check last few segments for repetition
  const recentSegments = segments.slice(-threshold * 2);
  const texts = recentSegments.map(s => s.text.trim().toLowerCase());

  // Count consecutive identical texts from the end
  let repeatCount = 1;
  const lastText = texts[texts.length - 1];

  if (!lastText || lastText.length === 0) return 0;

  for (let i = texts.length - 2; i >= 0; i--) {
    if (texts[i] === lastText) {
      repeatCount++;
    } else {
      break; // Stop at first non-matching text
    }
  }

  // If we found enough repetitions, return how many to remove
  if (repeatCount >= threshold) {
    return repeatCount;
  }

  return 0;
}

/**
 * Remove consecutive duplicate segments
 * This handles Whisper's tendency to sometimes repeat the same text in adjacent segments
 */
function deduplicateSegments(segments: Segment[]): Segment[] {
  if (segments.length === 0) return segments;

  const deduplicated: Segment[] = [segments[0]];

  for (let i = 1; i < segments.length; i++) {
    const current = segments[i].text.trim().toLowerCase();
    const previous = segments[i - 1].text.trim().toLowerCase();

    // Only add if different from previous segment
    if (current !== previous) {
      deduplicated.push(segments[i]);
    } else {
      console.warn(`[chunkedTranscription] Removed duplicate segment: "${segments[i].text}"`);
    }
  }

  // Re-number segment IDs
  return deduplicated.map((seg, index) => ({
    ...seg,
    id: index + 1,
  }));
}

export async function transcribeChunks(
  chunks: AudioChunk[],
  config: AzureConfig,
  onProgress: (progress: TranscriptionProgress) => void,
  signal: AbortSignal,
  prompt?: string
): Promise<Segment[]> {
  const allSegments: Segment[] = [];
  let segmentId = 1;

  for (let i = 0; i < chunks.length; i++) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    onProgress({
      phase: 'transcribing',
      currentChunk: i + 1,
      totalChunks: chunks.length,
      partialSegments: [...allSegments],
      uploadProgress: 0,
    });

    const chunk = chunks[i];
    const chunkFile = new File([chunk.blob], 'chunk.wav', { type: 'audio/wav' });

    // Add delay between chunks to avoid rate limiting (except for first chunk)
    if (i > 0) {
      await new Promise(resolve => setTimeout(resolve, 3000)); // 3 second delay
    }

    // Track upload progress for this chunk
    let response: any;
    try {
      response = await transcribeAudio(
        chunkFile,
        config,
        signal,
        prompt,
        (uploadPercent) => {
          onProgress({
            phase: 'transcribing',
            currentChunk: i + 1,
            totalChunks: chunks.length,
            partialSegments: [...allSegments],
            uploadProgress: uploadPercent,
          });
        }
      );
    } catch (error) {
      // If we hit rate limiting even after retries, stop gracefully
      if (error instanceof Error && error.message.includes('429')) {
        console.warn('[chunkedTranscription] Rate limit exceeded, stopping transcription');
        break;
      }
      throw error;
    }

    for (const seg of response.segments || []) {
      allSegments.push({
        id: segmentId++,
        start: seg.start + chunk.startTime,
        end: seg.end + chunk.startTime,
        text: seg.text,
      });
    }

    // Check for repetition hallucination and remove repeated segments
    const repeatedCount = detectRepetition(allSegments);
    if (repeatedCount > 0) {
      console.warn(`[chunkedTranscription] Repetition detected, removing ${repeatedCount} repeated segments`);
      // Remove the repeated segments
      allSegments.splice(-repeatedCount, repeatedCount);
      // Stop transcription to avoid further hallucinations
      break;
    }

    // Send updated segments after processing each chunk
    onProgress({
      phase: 'transcribing',
      currentChunk: i + 1,
      totalChunks: chunks.length,
      partialSegments: [...allSegments],
      uploadProgress: 100,
    });
  }

  return allSegments;
}

/**
 * Transcribe a single audio chunk
 */
export async function transcribeSingleChunk(
  chunk: AudioChunk,
  config: AzureConfig,
  signal: AbortSignal,
  prompt?: string,
  onUploadProgress?: (percent: number) => void
): Promise<Segment[]> {
  const chunkFile = new File([chunk.blob], 'chunk.wav', { type: 'audio/wav' });

  try {
    const response = await transcribeAudio(
      chunkFile,
      config,
      signal,
      prompt,
      onUploadProgress
    );

    const segments: Segment[] = [];
    let segmentId = 1;

    for (const seg of response.segments || []) {
      segments.push({
        id: segmentId++,
        start: seg.start + chunk.startTime,
        end: seg.end + chunk.startTime,
        text: seg.text,
      });
    }

    // Remove consecutive duplicates
    const deduplicated = deduplicateSegments(segments);

    return deduplicated;
  } catch (error) {
    if (error instanceof Error && error.message.includes('429')) {
      throw new Error('Rate limit exceeded. Please wait a moment before transcribing the next chunk.');
    }
    throw error;
  }
}
