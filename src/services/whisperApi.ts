import type { AzureConfig, WhisperResponse } from '../types';

const API_VERSION = '2024-06-01';

export async function transcribeAudio(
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
