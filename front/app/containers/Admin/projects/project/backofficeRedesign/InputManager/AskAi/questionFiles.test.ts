import { MAX_FILE_SIZE, pickError, uploadError } from './questionFiles';

const file = (name: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type: '' });

describe('pickError', () => {
  it('lets documents, text, spreadsheets, slides and images through', () => {
    ['plan.pdf', 'Notes.DOCX', 'survey.csv', 'deck.pptx', 'photo.jpg'].forEach(
      (name) => expect(pickError(file(name))).toBeUndefined()
    );
  });

  it('refuses other types and files without an extension', () => {
    expect(pickError(file('photo.heic'))).toBe('type');
    expect(pickError(file('README'))).toBe('type');
  });

  it('refuses files over 20 MB', () => {
    const large = file('plan.pdf');
    Object.defineProperty(large, 'size', { value: MAX_FILE_SIZE + 1 });

    expect(pickError(large)).toBe('size');
  });
});

describe('uploadError', () => {
  it('reads the reason the backend gives', () => {
    const refused = (error: string) => ({ errors: { file: [{ error }] } });

    expect(uploadError(refused('unsupported_file_type'))).toBe('type');
    expect(uploadError(refused('file_too_large'))).toBe('size');
    expect(uploadError(refused('carrierwave_integrity_error'))).toBe('failed');
    expect(uploadError(new Error('Network'))).toBe('failed');
  });
});
