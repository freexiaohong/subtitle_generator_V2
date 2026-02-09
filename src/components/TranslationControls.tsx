import { Languages, Loader2, X, AlertCircle } from 'lucide-react';

export const LANGUAGES = [
  'English',
  'Turkish',
  'Spanish',
  'French',
  'German',
  'Chinese (Simplified)',
  'Japanese',
  'Korean',
  'Arabic',
  'Portuguese',
  'Italian',
  'Russian',
  'Hindi',
  'Dutch',
];

interface TranslationControlsProps {
  onTranslate: (targetLanguage: string) => void;
  onCancel: () => void;
  isTranslating: boolean;
  translationError: string | null;
  disabled: boolean;
  targetLanguage: string;
  onTargetLanguageChange: (lang: string) => void;
}

export function TranslationControls({
  onTranslate,
  onCancel,
  isTranslating,
  translationError,
  disabled,
  targetLanguage,
  onTargetLanguageChange,
}: TranslationControlsProps) {

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Languages size={16} className="flex-shrink-0 text-gray-400" />
        <select
          value={targetLanguage}
          onChange={(e) => onTargetLanguageChange(e.target.value)}
          disabled={isTranslating}
          className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-gray-100 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        {isTranslating ? (
          <button
            onClick={onCancel}
            className="flex items-center gap-2 rounded-lg border border-gray-700 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-gray-500 hover:text-gray-100"
          >
            <X size={14} />
            Cancel
          </button>
        ) : (
          <button
            onClick={() => onTranslate(targetLanguage)}
            disabled={disabled}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Translate
          </button>
        )}

        {isTranslating && (
          <Loader2 size={16} className="animate-spin text-blue-400" />
        )}
      </div>

      {translationError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-900/50 bg-red-950/50 px-3 py-2">
          <AlertCircle size={14} className="mt-0.5 flex-shrink-0 text-red-400" />
          <p className="text-xs text-red-400/80">{translationError}</p>
        </div>
      )}
    </div>
  );
}
