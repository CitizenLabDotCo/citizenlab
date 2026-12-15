import { act, renderHook, waitFor } from 'utils/testUtils/rtl';

import useQuestionFiles from './useQuestionFiles';

const mockAdd = jest.fn();
const mockDelete = jest.fn();

jest.mock('api/phase_question_files/useAddPhaseQuestionFile', () => () => ({
  mutateAsync: mockAdd,
}));
jest.mock('api/phase_question_files/useDeletePhaseQuestionFile', () => () => ({
  mutate: mockDelete,
}));

const pdf = (name = 'plan.pdf') =>
  new File(['%PDF'], name, { type: 'application/pdf' });

beforeEach(() => {
  mockAdd.mockReset();
  mockDelete.mockReset();
});

it('uploads a picked file, then holds it ready to send', async () => {
  mockAdd.mockResolvedValue({ data: { id: 'file-1' } });
  const { result } = renderHook(() => useQuestionFiles('phase-1'));

  act(() => result.current.add([pdf()]));
  expect(result.current.files[0]).toMatchObject({ state: 'uploading' });
  expect(result.current.isUploading).toBe(true);

  await waitFor(() => expect(result.current.readyIds).toEqual(['file-1']));
  expect(mockAdd).toHaveBeenCalledWith(
    expect.objectContaining({ phaseId: 'phase-1', name: 'plan.pdf' })
  );
});

it('keeps a refused file with its reason, without uploading a wrong type', async () => {
  mockAdd.mockRejectedValue({
    errors: { file: [{ error: 'unsupported_file_type' }] },
  });
  const { result } = renderHook(() => useQuestionFiles('phase-1'));

  act(() => result.current.add([pdf('photo.heic'), pdf('fake.pdf')]));

  await waitFor(() =>
    expect(result.current.files.map((file) => file.state)).toEqual([
      'error',
      'error',
    ])
  );
  expect(mockAdd).toHaveBeenCalledTimes(1);
  expect(result.current.readyIds).toEqual([]);
});

it('takes at most 5 files', async () => {
  mockAdd.mockReturnValue(new Promise(() => {}));
  const { result } = renderHook(() => useQuestionFiles('phase-1'));

  act(() => result.current.add(Array.from({ length: 7 }, () => pdf())));

  expect(result.current.files).toHaveLength(5);
  expect(result.current.isFull).toBe(true);
  await waitFor(() => expect(mockAdd).toHaveBeenCalledTimes(5));
});

it('deletes a removed file, also one removed while it uploaded', async () => {
  let finish: (value: unknown) => void = () => {};
  mockAdd
    .mockResolvedValueOnce({ data: { id: 'file-1' } })
    .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  const { result } = renderHook(() => useQuestionFiles('phase-1'));

  act(() => result.current.add([pdf('a.pdf'), pdf('b.pdf')]));
  await waitFor(() =>
    expect(result.current.files[0]).toMatchObject({ state: 'ready' })
  );

  act(() => result.current.remove(result.current.files[0].key));
  expect(mockDelete).toHaveBeenCalledWith({ phaseId: 'phase-1', id: 'file-1' });

  act(() => result.current.remove(result.current.files[0].key));
  expect(result.current.files).toEqual([]);
  await act(async () => finish({ data: { id: 'file-2' } }));

  await waitFor(() =>
    expect(mockDelete).toHaveBeenCalledWith({
      phaseId: 'phase-1',
      id: 'file-2',
    })
  );
});
