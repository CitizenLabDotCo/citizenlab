import { renderHook } from 'utils/testUtils/rtl';

import useSyncProjectImages from './useSyncProjectImages';

const mockAddProjectImage = jest.fn(() => Promise.resolve({}));
const mockUpdateProjectImage = jest.fn(() => Promise.resolve({}));
const mockDeleteProjectImage = jest.fn(() => Promise.resolve({}));

jest.mock('api/project_images/useAddProjectImage', () => () => ({
  mutateAsync: mockAddProjectImage,
}));
jest.mock('api/project_images/useUpdateProjectImage', () => () => ({
  mutateAsync: mockUpdateProjectImage,
}));
jest.mock('api/project_images/useDeleteProjectImage', () => () => ({
  mutateAsync: mockDeleteProjectImage,
}));

describe('useSyncProjectImages', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends only the new image when the image is replaced', async () => {
    const { result } = renderHook(() => useSyncProjectImages());

    await result.current({
      croppedProjectCardBase64: 'data:image/png;base64,new',
      projectCardImageAltText: { en: 'Alt text' },
      projectCardImageIdToUpdate: null,
      projectCardImageIdToRemove: 'image-1',
      projectId: 'project-1',
    });

    expect(mockAddProjectImage).toHaveBeenCalledWith({
      projectId: 'project-1',
      image: {
        image: 'data:image/png;base64,new',
        alt_text_multiloc: { en: 'Alt text' },
      },
    });
    expect(mockDeleteProjectImage).not.toHaveBeenCalled();
    expect(mockUpdateProjectImage).not.toHaveBeenCalled();
  });

  it('deletes the image when it is removed without a new one', async () => {
    const { result } = renderHook(() => useSyncProjectImages());

    await result.current({
      croppedProjectCardBase64: null,
      projectCardImageAltText: null,
      projectCardImageIdToUpdate: null,
      projectCardImageIdToRemove: 'image-1',
      projectId: 'project-1',
    });

    expect(mockDeleteProjectImage).toHaveBeenCalledWith({
      projectId: 'project-1',
      imageId: 'image-1',
    });
    expect(mockAddProjectImage).not.toHaveBeenCalled();
  });

  it('only sends the alt text when the alt text is the only change', async () => {
    const { result } = renderHook(() => useSyncProjectImages());

    await result.current({
      croppedProjectCardBase64: null,
      projectCardImageAltText: { en: 'A new alt text' },
      projectCardImageIdToUpdate: 'image-1',
      projectCardImageIdToRemove: null,
      projectId: 'project-1',
    });

    expect(mockAddProjectImage).not.toHaveBeenCalled();
    expect(mockUpdateProjectImage).toHaveBeenCalledWith({
      projectId: 'project-1',
      imageId: 'image-1',
      image: { alt_text_multiloc: { en: 'A new alt text' } },
    });
  });
});
