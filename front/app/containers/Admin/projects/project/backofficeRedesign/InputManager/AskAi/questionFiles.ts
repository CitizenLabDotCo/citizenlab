// Match the backend (Analysis::QuestionFileCheck), which checks the bytes too.
export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 20 * 1024 * 1024;

// PDF, Word, text, spreadsheets, slides and the images every LLM reads.
export const ACCEPTED_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.odt',
  '.rtf',
  '.txt',
  '.md',
  '.csv',
  '.tsv',
  '.xls',
  '.xlsx',
  '.ods',
  '.ppt',
  '.pptx',
  '.odp',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
];

export type FileError = 'type' | 'size' | 'failed';

// A file in the composer, from picking it to sending it.
export type QuestionFile = { key: string; name: string; size: number } & (
  | { state: 'uploading' }
  | { state: 'ready'; id: string }
  | { state: 'error'; error: FileError }
);

// Why a picked file can't be uploaded, before uploading it.
export const pickError = (file: File): FileError | undefined => {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!file.name.includes('.') || !ACCEPTED_EXTENSIONS.includes(extension)) {
    return 'type';
  }
  if (file.size > MAX_FILE_SIZE) return 'size';
  return undefined;
};

// The machine-readable reason the backend refused an upload.
export const uploadError = (error: unknown): FileError => {
  if (typeof error !== 'object' || error === null || !('errors' in error)) {
    return 'failed';
  }
  const { errors } = error;
  if (
    typeof errors !== 'object' ||
    errors === null ||
    !('file' in errors) ||
    !Array.isArray(errors.file)
  ) {
    return 'failed';
  }
  const [first]: unknown[] = errors.file;
  const code =
    typeof first === 'object' && first !== null && 'error' in first
      ? first.error
      : undefined;

  if (code === 'unsupported_file_type') return 'type';
  if (code === 'file_too_large') return 'size';
  return 'failed';
};
