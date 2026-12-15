import { UploadFile } from 'typings';

import { IFileAttachmentData } from 'api/file_attachments/types';
import { IFileData } from 'api/files/types';

import { act, renderHook } from 'utils/testUtils/rtl';

import usePhaseFileAttachments, {
  fileAttachmentErrors,
} from './usePhaseFileAttachments';

const mockAddFile = jest.fn();
const mockSyncFiles = jest.fn();

jest.mock('api/files/useAddFile', () => () => ({
  mutate: mockAddFile,
  isPending: false,
}));
jest.mock('hooks/files/useSyncFiles', () => ({
  useSyncFiles: () => mockSyncFiles,
}));

const attachment = (id: string, position: number) =>
  ({
    id,
    type: 'file_attachment',
    attributes: { position },
    relationships: { file: { data: { id: `file-${id}` } } },
  } as unknown as IFileAttachmentData);

const fileIds = (attachments: IFileAttachmentData[]) =>
  attachments.map((attachment) => attachment.relationships.file.data.id);

describe('fileAttachmentErrors', () => {
  it('keeps only the whitelist error when the API pairs it with a blank one', () => {
    const reason = {
      errors: {
        file: [{ error: 'blank' }, { error: 'extension_whitelist_error' }],
      },
    };

    expect(fileAttachmentErrors(reason)).toEqual({
      file: [{ error: 'extension_whitelist_error' }],
    });
  });

  it('passes other field errors through untouched', () => {
    const reason = { errors: { base: [{ error: 'too_large' }] } };

    expect(fileAttachmentErrors(reason)).toEqual(reason.errors);
  });

  it('passes file errors through when none is a whitelist error', () => {
    const reason = { errors: { file: [{ error: 'blank' }] } };

    expect(fileAttachmentErrors(reason)).toEqual(reason.errors);
  });

  it('reports a base error for a rejection that carries no errors', () => {
    expect(fileAttachmentErrors(new Error('network'))).toEqual({
      base: [{ error: 'unknown' }],
    });
    expect(fileAttachmentErrors(undefined)).toEqual({
      base: [{ error: 'unknown' }],
    });
  });
});

describe('usePhaseFileAttachments', () => {
  beforeEach(() => {
    mockAddFile.mockReset();
    mockSyncFiles.mockReset();
  });

  it('keeps a file removed while another one was uploading', async () => {
    const onStage = jest.fn();
    const savedAttachments = [attachment('a', 0), attachment('b', 1)];

    const { result } = renderHook(() =>
      usePhaseFileAttachments({
        projectId: 'project-1',
        phaseId: 'phase-1',
        savedAttachments,
        onStage,
      })
    );

    act(() => {
      result.current.uploadFile({
        base64: 'data',
        name: 'new.pdf',
      } as UploadFile);
    });

    act(() => {
      result.current.removeFile(savedAttachments[1]);
    });

    const { onSuccess } = mockAddFile.mock.calls[0][1];
    act(() => {
      onSuccess({ data: { id: 'file-new' } as IFileData });
    });

    expect(fileIds(result.current.attachments)).toEqual(['file-a', 'file-new']);
    expect(fileIds(onStage.mock.calls.at(-1)[0])).toEqual([
      'file-a',
      'file-new',
    ]);

    await act(() => result.current.save('phase-1'));

    expect(mockSyncFiles).toHaveBeenCalledWith(
      expect.objectContaining({
        fileAttachmentsToRemove: [savedAttachments[1]],
      })
    );
    expect(fileIds(mockSyncFiles.mock.calls[0][0].fileAttachments)).toEqual([
      'file-a',
      'file-new',
    ]);
  });
});
