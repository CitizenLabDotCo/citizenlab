import React from 'react';

import { UploadFile } from 'typings';

import { project1 as project } from 'api/projects/__mocks__/_mockServer';

import { act, render } from 'utils/testUtils/rtl';

import { SetupDraftProvider, useSetupDraft } from './SetupDraftContext';

const mockAddProjectImage = jest.fn(() => Promise.resolve({}));
const mockUpdateProjectImage = jest.fn(() => Promise.resolve({}));
const mockDeleteProjectImage = jest.fn(() => Promise.resolve({}));
let mockSave: () => Promise<void> = () => Promise.resolve();

jest.mock('api/project_images/useProjectImages', () => ({
  ...jest.requireActual('api/project_images/useProjectImages'),
  __esModule: true,
  default: () => ({ data: { data: [{ id: 'saved-image' }] } }),
}));
jest.mock('api/project_images/useAddProjectImage', () => () => ({
  mutateAsync: mockAddProjectImage,
}));
jest.mock('api/project_images/useUpdateProjectImage', () => () => ({
  mutateAsync: mockUpdateProjectImage,
}));
jest.mock('api/project_images/useDeleteProjectImage', () => () => ({
  mutateAsync: mockDeleteProjectImage,
}));
jest.mock('api/projects/useUpdateProject', () => () => ({
  mutateAsync: jest.fn(),
}));
jest.mock('components/admin/PageSaveContext', () => ({
  useRegisterPageSaver: (
    _key: string,
    { save }: { save: () => Promise<void> }
  ) => {
    mockSave = save;
  },
}));

const pickedFile: UploadFile = Object.assign(new File([''], 'new.png'), {
  base64: 'data:image/png;base64,new',
  remote: false,
  filename: 'new.png',
  url: 'https://example.com/new.png',
});

let draft: ReturnType<typeof useSetupDraft>;
const DraftReader = () => {
  draft = useSetupDraft();
  return null;
};

const renderDraft = () =>
  render(
    <SetupDraftProvider project={project}>
      <DraftReader />
    </SetupDraftProvider>
  );

const save = () =>
  act(async () => {
    await mockSave();
  });

describe('SetupDraftProvider card image', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('adds a new image without deleting the saved one', async () => {
    renderDraft();
    act(() => {
      draft.changeImage('image', {
        file: pickedFile,
        cropped: 'data:image/png;base64,cropped',
      });
    });
    await save();

    expect(mockAddProjectImage).toHaveBeenCalledWith({
      projectId: project.id,
      image: { image: 'data:image/png;base64,cropped' },
    });
    expect(mockDeleteProjectImage).not.toHaveBeenCalled();
  });

  it('deletes the saved image when it is removed', async () => {
    renderDraft();
    act(() => {
      draft.changeImage('image', null);
    });
    await save();

    expect(mockDeleteProjectImage).toHaveBeenCalledWith({
      projectId: project.id,
      imageId: 'saved-image',
    });
    expect(mockAddProjectImage).not.toHaveBeenCalled();
  });

  it('only sends the alt text when the alt text is the only change', async () => {
    renderDraft();
    act(() => {
      draft.changeImage('altText', { en: 'New alt' });
    });
    await save();

    expect(mockUpdateProjectImage).toHaveBeenCalledWith({
      projectId: project.id,
      imageId: 'saved-image',
      image: { alt_text_multiloc: { en: 'New alt' } },
    });
    expect(mockAddProjectImage).not.toHaveBeenCalled();
    expect(mockDeleteProjectImage).not.toHaveBeenCalled();
  });
});
