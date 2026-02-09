import type { AzureConfig, WhisperResponse } from '../types';

const API_VERSION = '2024-06-01';

export async function transcribeAudio(
  file: File,
  config: AzureConfig,
  signal?: AbortSignal,
  prompt?: string
): Promise<WhisperResponse> {
  const endpoint = config.endpoint.replace(/\/+$/, '');
  const url = `${endpoint}/openai/deployments/${encodeURIComponent(config.deploymentName)}/audio/transcriptions?api-version=${API_VERSION}`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('response_format', 'verbose_json');
  if (prompt?.trim()) {
    formData.append('prompt', prompt.trim());
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'api-key': config.apiKey,
    },
    body: formData,
    signal,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const message =
      errorBody?.error?.message || `API error: ${response.status}`;
    throw new Error(message);
  }

  return response.json();
}
