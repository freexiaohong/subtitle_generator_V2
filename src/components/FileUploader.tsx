import { Upload } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { validateFile } from '../utils/fileValidation';
import type { ValidationResult } from '../utils/fileValidation';

interface FileUploaderProps {
  onFileSelected: (file: File) => void;
  disabled: boolean;
}

export function FileUploader({ onFileSelected, disabled }: FileUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      const result: ValidationResult = validateFile(file);
      if (!result.valid) {
        setValidationError(result.error!);
        return;
      }
      setValidationError(null);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (disabled) return;
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [disabled, handleFile]
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (!disabled) setDragOver(true);
    },
    [disabled]
  );

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      if (inputRef.current) inputRef.current.value = '';
    },
    [handleFile]
  );

  return (
    <div className="space-y-2">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 transition-colors ${
          disabled
            ? 'cursor-not-allowed border-gray-800 opacity-50'
            : dragOver
              ? 'border-blue-500 bg-blue-500/10'
              : 'border-gray-700 hover:border-gray-500'
        }`}
      >
        <Upload size={32} className="mb-3 text-gray-400" />
        <p className="text-sm text-gray-300">
          Drop your audio/video file here or click to browse
        </p>
        <p className="mt-1 text-xs text-gray-500">
          mp3, mp4, m4a, wav, webm (max 500 MB)
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".mp3,.mp4,.mpeg,.mpga,.m4a,.wav,.webm"
        onChange={handleInputChange}
        className="hidden"
      />
      {validationError && (
        <p className="text-sm text-red-400">{validationError}</p>
      )}
    </div>
  );
}
