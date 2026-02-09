import type { ContextFields } from '../types';

export function buildContextString(fields: ContextFields): string {
  const parts: string[] = [];

  if (fields.type.trim()) {
    parts.push(`This is a ${fields.type.trim()}.`);
  }
  if (fields.speakers.trim()) {
    parts.push(`Speakers: ${fields.speakers.trim()}.`);
  }
  if (fields.topic.trim()) {
    parts.push(`Topic: ${fields.topic.trim()}.`);
  }
  if (fields.keyTerms.trim()) {
    parts.push(`Key terms: ${fields.keyTerms.trim()}.`);
  }
  if (fields.notes.trim()) {
    parts.push(fields.notes.trim());
  }

  return parts.join(' ');
}
