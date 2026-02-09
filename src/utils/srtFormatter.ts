import type { Segment } from '../types';
import { formatSrtTime } from './timeFormat';

export function generateSrt(segments: Segment[], useTranslated: boolean = false): string {
  const srt = segments
    .map((seg) => {
      const start = formatSrtTime(seg.start);
      const end = formatSrtTime(seg.end);
      const text = useTranslated && seg.translatedText
        ? seg.translatedText.trim()
        : seg.text.trim();
      return `${seg.id}\n${start} --> ${end}\n${text}`;
    })
    .join('\n\n');

  return '\uFEFF' + srt + '\n';
}
