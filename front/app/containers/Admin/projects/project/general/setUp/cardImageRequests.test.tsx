import React from 'react';

import { UploadFile } from 'typings';

import { IProjectImages } from 'api/project_images/types';

import { render, screen, userEvent, waitFor } from 'utils/testUtils/rtl';

import AdminProjectsProjectGeneral from '.';

// The requests a save sends for the card image. index.test.tsx covers what the
// form asks for; this file runs the real useSyncProjectImages behind it.

const mockAddProjectImage = jest.fn(() =>
  Promise.resolve({ data: mockRemoteImages.data[0] })
);
const mockUpdateProjectImage = jest.fn(() =>
  Promise.resolve({ data: mockRemoteImages.data[0] })
);
const mockDeleteProjectImage = jest.fn(() => Promise.resolve({}));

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

const mockRemoteImages: IProjectImages = {
  data: [
    {
      id: 'image-1',
      type: 'image',
      attributes: {
        versions: {
          small: null,
          medium: null,
          large: 'https://example.com/large.png',
        },
        ordering: 0,
        created_at: '',
        updated_at: '',
        alt_text_multiloc: { en: 'Saved alt' },
      },
    },
  ],
};

jest.mock('utils/fileUtils', () => ({
  ...jest.requireActual('utils/fileUtils'),
  convertUrlToUploadFile: () => Promise.resolve(savedImage),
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
  mutateAsync: () => Promise.resolve({}),
}));
jest.mock('api/project_images/useProjectImages', () => ({
  ...jest.requireActual('api/project_images/useProjectImages'),
  __esModule: true,
  default: () => ({ data: mockRemoteImages }),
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
jest.mock('components/admin/ImageCropper/Container', () => () => null);
jest.mock(
  'containers/Admin/projects/_shared/components/ProjectSetupForm/ProjectCardImageDropzone',
  () =>
    ({
      onAddImages,
      onRemoveImage,
    }: {
      onAddImages: (images: UploadFile[]) => void;
      onRemoveImage: (image: UploadFile) => void;
    }) =>
      (
        <>
          <button type="button" onClick={() => onAddImages([newImage])}>
            Add card image
          </button>
          <button type="button" onClick={() => onRemoveImage(savedImage)}>
            Remove card image
          </button>
        </>
      )
);

const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Save' }));

describe('AdminProjectsProjectGeneral card image requests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends only the new image when the image is replaced', async () => {
    render(<AdminProjectsProjectGeneral />);
    await screen.findByDisplayValue('Saved alt');

    await userEvent.click(
      screen.getByRole('button', { name: 'Add card image' })
    );
    await save();

    await waitFor(() => expect(mockAddProjectImage).toHaveBeenCalled());
    expect(mockAddProjectImage).toHaveBeenCalledWith({
      projectId: 'project-1',
      image: {
        image: newImage.base64,
        alt_text_multiloc: { en: 'Saved alt' },
      },
    });
    expect(mockDeleteProjectImage).not.toHaveBeenCalled();
    expect(mockUpdateProjectImage).not.toHaveBeenCalled();
  });

  it('deletes the image when it is removed without a new one', async () => {
    render(<AdminProjectsProjectGeneral />);
    await screen.findByDisplayValue('Saved alt');

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove card image' })
    );
    await save();

    await waitFor(() => expect(mockDeleteProjectImage).toHaveBeenCalled());
    expect(mockDeleteProjectImage).toHaveBeenCalledWith({
      projectId: 'project-1',
      imageId: 'image-1',
    });
    expect(mockAddProjectImage).not.toHaveBeenCalled();
    expect(mockUpdateProjectImage).not.toHaveBeenCalled();
  });

  it('only sends the alt text when the alt text is the only change', async () => {
    render(<AdminProjectsProjectGeneral />);
    await userEvent.type(await screen.findByDisplayValue('Saved alt'), '!');
    await save();

    await waitFor(() => expect(mockUpdateProjectImage).toHaveBeenCalled());
    expect(mockUpdateProjectImage).toHaveBeenCalledWith({
      projectId: 'project-1',
      imageId: 'image-1',
      image: { alt_text_multiloc: { en: 'Saved alt!' } },
    });
    expect(mockAddProjectImage).not.toHaveBeenCalled();
    expect(mockDeleteProjectImage).not.toHaveBeenCalled();
  });
});
