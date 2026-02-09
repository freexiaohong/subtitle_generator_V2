import type { AzureConfig, Segment } from '../types';

const API_VERSION = '2024-06-01';
const BATCH_SIZE = 25;

async function translateBatch(
  texts: string[],
  targetLanguage: string,
  config: AzureConfig,
  signal?: AbortSignal,
  context?: string
): Promise<string[]> {
  const endpoint = config.endpoint.replace(/\/+$/, '');
  const url = `${endpoint}/openai/deployments/${encodeURIComponent(config.gptDeploymentName)}/chat/completions?api-version=${API_VERSION}`;

  // Use numbered format so the model can track items precisely
  const numbered = texts.map((t, i) => `[${i}] ${t}`).join('\n');

  const contextNote = context?.trim()
    ? ` Context about the content: "${context.trim()}". Use this context to make translations more accurate.`
    : '';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'api-key': config.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        {
          role: 'system',
          content: `You are a subtitle translator. Translate each numbered subtitle line to ${targetLanguage}.${contextNote} Return ONLY a JSON array of exactly ${texts.length} translated strings (index 0 to ${texts.length - 1}), in the same order. No numbering in the output, no extra text, no markdown fences. Just a JSON array of strings.`,
        },
        {
          role: 'user',
          content: numbered,
        },
      ],
      temperature: 0.3,
    }),
    signal,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const message =
      errorBody?.error?.message || `API error: ${response.status}`;
    throw new Error(message);
  }

  const data = await response.json();
  const content: string = data.choices?.[0]?.message?.content ?? '[]';

  const cleaned = content.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  const parsed: unknown = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) {
    throw new Error('Translation response was not an array');
  }

  // Gracefully handle count mismatch: pad with original text or trim
  const result: string[] = [];
  for (let i = 0; i < texts.length; i++) {
    result.push(i < parsed.length ? String(parsed[i]) : texts[i]);
  }

  return result;
}

export async function translateSingleText(
  text: string,
  targetLanguage: string,
  config: AzureConfig,
  context?: string
): Promise<string> {
  const results = await translateBatch([text], targetLanguage, config, undefined, context);
  return results[0];
}

export async function translateSegments(
  segments: Segment[],
  targetLanguage: string,
  config: AzureConfig,
  signal?: AbortSignal,
  context?: string
): Promise<string[]> {
  const allTranslated: string[] = [];

  for (let i = 0; i < segments.length; i += BATCH_SIZE) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const batch = segments.slice(i, i + BATCH_SIZE);
    const texts = batch.map((s) => s.text);
    const translated = await translateBatch(texts, targetLanguage, config, signal, context);
    allTranslated.push(...translated);
  }

  return allTranslated;
}
