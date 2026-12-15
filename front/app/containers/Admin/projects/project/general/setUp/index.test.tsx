import React from 'react';

import { Multiloc, UploadFile } from 'typings';

import { IProjectImageData, IProjectImages } from 'api/project_images/types';

import { act, render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import AdminProjectsProjectGeneral from '.';

const mockSyncProjectImages = jest.fn(
  (): Promise<IProjectImageData | null | undefined> =>
    Promise.resolve(undefined)
);
const mockUpdateProject = jest.fn(() => Promise.resolve({}));

const newImage: UploadFile = Object.assign(new File([''], 'new.png'), {
  base64: 'data:image/png;base64,new',
  remote: false,
  filename: 'new.png',
  url: 'https://example.com/new.png',
});

const savedImage: UploadFile = Object.assign(new File([''], 'saved.png'), {
  id: 'image-1',
  base64: 'data:image/png;base64,saved',
  remote: true,
  filename: 'saved.png',
  url: 'https://example.com/saved.png',
});

// An image as the API returns it.
const imageData = (
  id: string,
  altText: Multiloc,
  large: string | null = 'https://example.com/large.png'
): IProjectImageData => ({
  id,
  type: 'image',
  attributes: {
    versions: { small: null, medium: null, large },
    ordering: 0,
    created_at: '',
    updated_at: '',
    alt_text_multiloc: altText,
  },
});

const savedImagesResponse: IProjectImages = {
  data: [imageData('image-1', { en: 'Saved alt' })],
};

let mockRemoteImages: IProjectImages | undefined;
const mockConvertUrlToUploadFile = jest.fn();

jest.mock('utils/fileUtils', () => ({
  ...jest.requireActual('utils/fileUtils'),
  convertUrlToUploadFile: (...args: unknown[]) =>
    mockConvertUrlToUploadFile(...args),
}));

jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'project-1' }),
}));

jest.mock('api/projects/useProjectById', () => () => ({
  data: {
    data: {
      id: 'project-1',
      attributes: {
        slug: 'my-project',
        title_multiloc: { en: 'My project' },
        description_preview_multiloc: { en: 'Preview' },
        space_id: null,
        folder_id: null,
      },
      relationships: { global_topics: { data: [] } },
    },
  },
}));
jest.mock('api/projects/useUpdateProject', () => () => ({
  mutateAsync: mockUpdateProject,
}));
jest.mock('api/project_images/useProjectImages', () => ({
  ...jest.requireActual('api/project_images/useProjectImages'),
  __esModule: true,
  default: () => ({ data: mockRemoteImages }),
}));
jest.mock(
  'containers/Admin/projects/_shared/useSyncProjectImages',
  () => () => mockSyncProjectImages
);
jest.mock('hooks/useFeatureFlag', () => () => false);

// Stand-ins for the parts of the form this test doesn't exercise.
jest.mock(
  'containers/Admin/projects/_shared/components/ProjectSetupForm/ProjectContextSection',
  () => () => null
);
jest.mock(
  'containers/Admin/projects/_shared/components/ProjectSetupForm/ProjectContextSection/utils',
  () => ({ useValidateProjectContext: () => () => true })
);
jest.mock(
  'containers/Admin/projects/_shared/components/ProjectSetupForm/GeographicAreaInputs',
  () => () => null
);
jest.mock(
  'containers/Admin/projects/_shared/components/ProjectSetupForm/TopicInputs',
  () => () => null
);
jest.mock(
  'components/admin/ImageCropper/Container',
  () =>
    ({ onRemove }: { onRemove: () => void }) =>
      (
        <button type="button" onClick={onRemove}>
          Remove card image
        </button>
      )
);
jest.mock(
  'containers/Admin/projects/_shared/components/ProjectSetupForm/ProjectCardImageDropzone',
  () =>
    ({ onAddImages }: { onAddImages: (images: UploadFile[]) => void }) =>
      (
        <button type="button" onClick={() => onAddImages([newImage])}>
          Add card image
        </button>
      )
);

const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('AdminProjectsProjectGeneral card image', () => {
  beforeEach(() => {
    mockSyncProjectImages.mockClear();
    mockRemoteImages = undefined;
    mockConvertUrlToUploadFile.mockResolvedValue(savedImage);
  });

  describe('when the project has a saved card image', () => {
    beforeEach(() => {
      mockRemoteImages = savedImagesResponse;
    });

    it('does not update the image when only the description changes', async () => {
      render(<AdminProjectsProjectGeneral />);
      await screen.findByDisplayValue('Saved alt');

      await userEvent.type(screen.getByDisplayValue('Preview'), '!');
      await save();

      await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalled());
      expect(mockSyncProjectImages).toHaveBeenCalledWith(
        expect.objectContaining({
          croppedProjectCardBase64: null,
          projectCardImageIdToUpdate: null,
        })
      );
    });

    it('updates the image when its alt text changes', async () => {
      render(<AdminProjectsProjectGeneral />);
      await userEvent.type(await screen.findByDisplayValue('Saved alt'), '!');
      await save();

      await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalled());
      expect(mockSyncProjectImages).toHaveBeenCalledWith(
        expect.objectContaining({
          projectCardImageAltText: { en: 'Saved alt!' },
          projectCardImageIdToUpdate: 'image-1',
        })
      );
    });

    it('keeps an image picked while the saved one is still loading', async () => {
      let finishLoading: (file: UploadFile) => void = () => {};
      mockConvertUrlToUploadFile.mockReturnValue(
        new Promise((resolve) => {
          finishLoading = resolve;
        })
      );
      render(<AdminProjectsProjectGeneral />);

      await userEvent.click(
        screen.getByRole('button', { name: 'Add card image' })
      );
      await act(async () => {
        finishLoading(savedImage);
      });

      // The picked image shows the cropper (stubbed out), the saved one the dropzone.
      expect(
        screen.queryByRole('button', { name: 'Add card image' })
      ).not.toBeInTheDocument();
    });

    it('updates the alt text of an image that just replaced the saved one', async () => {
      render(<AdminProjectsProjectGeneral />);
      const altTextInput = await screen.findByDisplayValue('Saved alt');
      await userEvent.click(
        screen.getByRole('button', { name: 'Add card image' })
      );
      await userEvent.type(altTextInput, '!');
      mockSyncProjectImages.mockResolvedValueOnce(
        imageData('image-2', { en: 'Saved alt!' })
      );
      await save();
      await waitFor(() =>
        expect(mockSyncProjectImages).toHaveBeenCalledTimes(1)
      );

      await userEvent.type(screen.getByDisplayValue('Saved alt!'), '!');
      await save();

      await waitFor(() =>
        expect(mockSyncProjectImages).toHaveBeenCalledTimes(2)
      );
      expect(mockSyncProjectImages).toHaveBeenLastCalledWith(
        expect.objectContaining({ projectCardImageIdToUpdate: 'image-2' })
      );
    });

    it('keeps an alt text change made while the save is running', async () => {
      let finishSave: (image: IProjectImageData) => void = () => {};
      mockSyncProjectImages.mockReturnValueOnce(
        new Promise((resolve) => {
          finishSave = resolve;
        })
      );
      const { rerender } = render(<AdminProjectsProjectGeneral />);
      const altTextInput = await screen.findByDisplayValue('Saved alt');
      await userEvent.click(
        screen.getByRole('button', { name: 'Add card image' })
      );
      await save();
      await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalled());

      await userEvent.type(altTextInput, '!');
      await act(async () => {
        finishSave(imageData('image-2', { en: 'Saved alt' }));
      });
      // The image list reloads with what the save sent.
      mockRemoteImages = { data: [imageData('image-2', { en: 'Saved alt' })] };
      await act(async () => {
        rerender(<AdminProjectsProjectGeneral />);
      });

      expect(screen.getByDisplayValue('Saved alt!')).toBeInTheDocument();
      await save();
      await waitFor(() =>
        expect(mockSyncProjectImages).toHaveBeenCalledTimes(2)
      );
      expect(mockSyncProjectImages).toHaveBeenLastCalledWith(
        expect.objectContaining({
          croppedProjectCardBase64: null,
          projectCardImageAltText: { en: 'Saved alt!' },
          projectCardImageIdToUpdate: 'image-2',
        })
      );
    });

    // Until the image list has reloaded, the form still shows the local file.
    it('deletes an image just added when it is removed right after the save', async () => {
      render(<AdminProjectsProjectGeneral />);
      await screen.findByDisplayValue('Saved alt');
      await userEvent.click(
        screen.getByRole('button', { name: 'Add card image' })
      );
      mockSyncProjectImages.mockResolvedValueOnce(
        imageData('image-2', { en: 'Saved alt' })
      );
      await save();
      await waitFor(() =>
        expect(mockSyncProjectImages).toHaveBeenCalledTimes(1)
      );

      await userEvent.click(
        screen.getByRole('button', { name: 'Remove card image' })
      );
      await save();

      await waitFor(() =>
        expect(mockSyncProjectImages).toHaveBeenCalledTimes(2)
      );
      expect(mockSyncProjectImages).toHaveBeenLastCalledWith(
        expect.objectContaining({
          croppedProjectCardBase64: null,
          projectCardImageIdToRemove: 'image-2',
        })
      );
    });

    it('does not send the alt text of a removed image with the next one', async () => {
      render(<AdminProjectsProjectGeneral />);
      await screen.findByDisplayValue('Saved alt');
      await userEvent.click(
        screen.getByRole('button', { name: 'Add card image' })
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Remove card image' })
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Add card image' })
      );
      await save();

      await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalled());
      expect(mockSyncProjectImages).toHaveBeenCalledWith(
        expect.objectContaining({
          croppedProjectCardBase64: newImage.base64,
          projectCardImageAltText: null,
        })
      );
    });
  });

  // Right after a save, the image list still holds what was there before.
  it('updates the alt text of an image just added to a project without one', async () => {
    render(<AdminProjectsProjectGeneral />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Add card image' })
    );
    // The alt text field has no accessible name; it is the last text field.
    const [altTextInput] = screen.getAllByRole('textbox').slice(-1);
    await userEvent.type(altTextInput, 'A cat');
    mockSyncProjectImages.mockResolvedValueOnce(
      imageData('image-2', { en: 'A cat' })
    );
    await save();
    await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalledTimes(1));

    await userEvent.type(screen.getByDisplayValue('A cat'), ' asleep');
    await save();

    await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalledTimes(2));
    expect(mockSyncProjectImages).toHaveBeenLastCalledWith(
      expect.objectContaining({
        croppedProjectCardBase64: null,
        projectCardImageIdToUpdate: 'image-2',
      })
    );
  });

  it('updates the alt text of the image shown when the newest one cannot load', async () => {
    mockRemoteImages = {
      data: [
        imageData('image-newest', { en: 'Newest alt' }, null),
        imageData('image-older', { en: 'Older alt' }),
      ],
    };
    render(<AdminProjectsProjectGeneral />);

    await userEvent.type(await screen.findByDisplayValue('Older alt'), '!');
    await save();

    await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalled());
    expect(mockSyncProjectImages).toHaveBeenCalledWith(
      expect.objectContaining({ projectCardImageIdToUpdate: 'image-older' })
    );
  });

  it('does not upload the card image again on a second save', async () => {
    render(<AdminProjectsProjectGeneral />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Add card image' })
    );
    await save();
    await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalledTimes(1));
    expect(mockSyncProjectImages).toHaveBeenLastCalledWith(
      expect.objectContaining({
        croppedProjectCardBase64: newImage.base64,
      })
    );

    await userEvent.type(screen.getByDisplayValue('Preview'), '!');
    await save();
    await waitFor(() => expect(mockSyncProjectImages).toHaveBeenCalledTimes(2));
    expect(mockSyncProjectImages).toHaveBeenLastCalledWith(
      expect.objectContaining({ croppedProjectCardBase64: null })
    );
  });
});
