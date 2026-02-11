import type { AzureConfig, WhisperResponse } from '../types';

const API_VERSION = '2024-06-01';

export async function transcribeAudio(
  file: File,
  config: AzureConfig,
  signal?: AbortSignal,
  prompt?: string,
  onUploadProgress?: (percent: number) => void
): Promise<WhisperResponse> {
  return transcribeAudioWithRetry(file, config, signal, prompt, onUploadProgress);
}

async function transcribeAudioWithRetry(
  file: File,
  config: AzureConfig,
  signal?: AbortSignal,
  prompt?: string,
  onUploadProgress?: (percent: number) => void,
  retryCount = 0
): Promise<WhisperResponse> {
  const maxRetries = 3;
  const baseDelay = 5000; // 5 seconds

  try {
    return await transcribeAudioInternal(file, config, signal, prompt, onUploadProgress);
  } catch (error) {
    // Check if it's a rate limit error (429) and we haven't exceeded max retries
    if (error instanceof Error && error.message.includes('429') && retryCount < maxRetries) {
      // Try to extract the suggested retry delay from the error message
      const retryAfterMatch = error.message.match(/retry after (\d+) seconds/i);
      const suggestedDelay = retryAfterMatch ? parseInt(retryAfterMatch[1]) * 1000 : null;

      // Use the suggested delay or exponential backoff, whichever is longer
      const exponentialDelay = baseDelay * Math.pow(2, retryCount);
      const delay = suggestedDelay && suggestedDelay > exponentialDelay ? suggestedDelay : exponentialDelay;

      console.log(`[whisperApi] Rate limit hit, retrying in ${delay / 1000}s (attempt ${retryCount + 1}/${maxRetries})`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return transcribeAudioWithRetry(file, config, signal, prompt, onUploadProgress, retryCount + 1);
    }
    throw error;
  }
}

function transcribeAudioInternal(
  file: File,
  config: AzureConfig,
  signal?: AbortSignal,
  prompt?: string,
  onUploadProgress?: (percent: number) => void
): Promise<WhisperResponse> {
  const endpoint = config.endpoint.replace(/\/+$/, '');
  const url = `${endpoint}/openai/deployments/${encodeURIComponent(config.deploymentName)}/audio/transcriptions?api-version=${API_VERSION}`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('response_format', 'verbose_json');
  formData.append('temperature', '0.2'); // Reduce hallucinations while still allowing transcription
  if (prompt?.trim()) {
    formData.append('prompt', prompt.trim());
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    // Handle abort signal
    if (signal) {
      signal.addEventListener('abort', () => {
        xhr.abort();
        reject(new DOMException('Aborted', 'AbortError'));
      });
    }

    // Track upload progress
    if (onUploadProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = (e.loaded / e.total) * 100;
          onUploadProgress(percentComplete);
        }
      });
    }

    // Handle response
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          resolve(response);
        } catch (err) {
          reject(new Error('Failed to parse response'));
        }
      } else {
        try {
          const errorBody = JSON.parse(xhr.responseText);
          const message = errorBody?.error?.message || `API error: ${xhr.status}`;
          reject(new Error(message));
        } catch {
          reject(new Error(`API error: ${xhr.status}`));
        }
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error occurred'));
    });

    xhr.addEventListener('abort', () => {
      reject(new DOMException('Aborted', 'AbortError'));
    });

    // Open and send request
    xhr.open('POST', url);
    xhr.setRequestHeader('api-key', config.apiKey);
    xhr.send(formData);
  });
}
