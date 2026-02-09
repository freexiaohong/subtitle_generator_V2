const TARGET_SAMPLE_RATE = 16000;
const CHUNK_DURATION_SEC = 600; // 10 minutes

export interface AudioChunk {
  blob: Blob;
  startTime: number;
  duration: number;
  index: number;
}

export interface ChunkingResult {
  chunks: AudioChunk[];
  totalDuration: number;
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = samples.length * (bitsPerSample / 8);
  const headerSize = 44;

  const buffer = new ArrayBuffer(headerSize + dataSize);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, headerSize - 8 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // fmt subchunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // subchunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data subchunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // PCM samples (float32 → int16)
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export async function chunkAudioFile(file: File): Promise<ChunkingResult> {
  const arrayBuffer = await file.arrayBuffer();

  // Decode audio to PCM
  const audioCtx = new AudioContext();
  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  } catch {
    await audioCtx.close();
    throw new Error(
      'Could not decode this audio format. Try converting to MP3 or WAV first.'
    );
  }
  await audioCtx.close();

  // Resample to 16kHz mono
  const targetLength = Math.ceil(audioBuffer.duration * TARGET_SAMPLE_RATE);
  const offlineCtx = new OfflineAudioContext(1, targetLength, TARGET_SAMPLE_RATE);
  const source = offlineCtx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(offlineCtx.destination);
  source.start();
  const resampled = await offlineCtx.startRendering();

  const pcm = resampled.getChannelData(0);
  const totalDuration = resampled.duration;
  const samplesPerChunk = CHUNK_DURATION_SEC * TARGET_SAMPLE_RATE;

  const chunks: AudioChunk[] = [];
  for (let i = 0; i * samplesPerChunk < pcm.length; i++) {
    const start = i * samplesPerChunk;
    const end = Math.min(start + samplesPerChunk, pcm.length);
    const chunkSamples = pcm.subarray(start, end);
    const chunkDuration = chunkSamples.length / TARGET_SAMPLE_RATE;

    chunks.push({
      blob: encodeWav(chunkSamples, TARGET_SAMPLE_RATE),
      startTime: (i * CHUNK_DURATION_SEC),
      duration: chunkDuration,
      index: i,
    });
  }

  return { chunks, totalDuration };
}
