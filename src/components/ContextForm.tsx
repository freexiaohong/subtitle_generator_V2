import type { ContextFields } from '../types';

const CONTENT_TYPES = [
  '',
  'Movie',
  'Podcast',
  'TV Show',
  'Game Livestream',
  'Lecture',
  'Interview',
  'Audiobook',
  'Music',
  'Other',
];

interface ContextFormProps {
  value: ContextFields;
  onChange: (fields: ContextFields) => void;
}

export function ContextForm({ value, onChange }: ContextFormProps) {
  const update = (field: keyof ContextFields, val: string) => {
    onChange({ ...value, [field]: val });
  };

  return (
    <div className="space-y-3 rounded-lg border border-gray-800 bg-gray-900/50 p-4">
      <p className="text-sm font-medium text-gray-300">
        Context <span className="font-normal text-gray-500">(optional)</span>
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label htmlFor="ctx-type" className="text-xs text-gray-500">
            Type
          </label>
          <select
            id="ctx-type"
            value={value.type}
            onChange={(e) => update('type', e.target.value)}
            className="w-full rounded border border-gray-700 bg-gray-900 px-2.5 py-1.5 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {CONTENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t || '— Select —'}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="ctx-speakers" className="text-xs text-gray-500">
            Speakers
          </label>
          <input
            id="ctx-speakers"
            type="text"
            value={value.speakers}
            onChange={(e) => update('speakers', e.target.value)}
            placeholder="Jack, Rose, Captain Smith"
            className="w-full rounded border border-gray-700 bg-gray-900 px-2.5 py-1.5 text-sm text-gray-100 placeholder-gray-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="ctx-topic" className="text-xs text-gray-500">
            Topic
          </label>
          <input
            id="ctx-topic"
            type="text"
            value={value.topic}
            onChange={(e) => update('topic', e.target.value)}
            placeholder="ocean exploration and the Titanic"
            className="w-full rounded border border-gray-700 bg-gray-900 px-2.5 py-1.5 text-sm text-gray-100 placeholder-gray-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="ctx-terms" className="text-xs text-gray-500">
            Key Terms
          </label>
          <input
            id="ctx-terms"
            type="text"
            value={value.keyTerms}
            onChange={(e) => update('keyTerms', e.target.value)}
            placeholder="starboard, portside, bulkhead"
            className="w-full rounded border border-gray-700 bg-gray-900 px-2.5 py-1.5 text-sm text-gray-100 placeholder-gray-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="ctx-notes" className="text-xs text-gray-500">
          Additional Notes
        </label>
        <textarea
          id="ctx-notes"
          value={value.notes}
          onChange={(e) => update('notes', e.target.value)}
          placeholder="Any other context that helps with transcription or translation"
          rows={2}
          className="w-full resize-none rounded border border-gray-700 bg-gray-900 px-2.5 py-1.5 text-sm text-gray-100 placeholder-gray-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <p className="text-xs text-gray-500">
        Guides Whisper transcription and GPT translation with domain-specific terms.
      </p>
    </div>
  );
}
