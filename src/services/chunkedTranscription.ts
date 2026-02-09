import type { AzureConfig, Segment, TranscriptionProgress } from '../types';
import type { AudioChunk } from '../utils/audioChunker';
import { transcribeAudio } from './whisperApi';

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

    // Track upload progress for this chunk
    const response = await transcribeAudio(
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

    for (const seg of response.segments || []) {
      allSegments.push({
        id: segmentId++,
        start: seg.start + chunk.startTime,
        end: seg.end + chunk.startTime,
        text: seg.text,
      });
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
