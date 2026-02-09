const ALLOWED_EXTENSIONS = ['.mp3', '.mp4', '.mpeg', '.mpga', '.m4a', '.wav', '.webm'];
const MAX_FILE_SIZE = 500 * 1024 * 1024;
export const DIRECT_UPLOAD_LIMIT = 25 * 1024 * 1024;

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateFile(file: File): ValidationResult {
  const extension = '.' + (file.name.split('.').pop()?.toLowerCase() ?? '');

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return {
      valid: false,
      error: `Unsupported file format "${extension}". Accepted formats: ${ALLOWED_EXTENSIONS.join(', ')}`,
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is ${sizeMB} MB. Maximum allowed size is 500 MB.`,
    };
  }

  return { valid: true };
}
