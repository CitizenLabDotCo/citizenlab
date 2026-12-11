import { Multiloc } from 'typings';

import { IProjectImageData } from 'api/project_images/types';
import useAddProjectImage from 'api/project_images/useAddProjectImage';
import useDeleteProjectImage from 'api/project_images/useDeleteProjectImage';
import useUpdateProjectImage from 'api/project_images/useUpdateProjectImage';

interface Params {
  croppedProjectCardBase64: string | null;
  projectCardImageAltText: Multiloc | null;
  // The saved image to update, when only its alt text changed.
  projectCardImageIdToUpdate: string | null;
  // The saved image to delete, when the image was removed.
  projectCardImageIdToRemove: string | null;
  projectId: string;
}

// A project has one card image, and the server replaces it when a new one is
// added, so each save sends at most one request. Resolves to the card image as
// saved, null when it was removed, or undefined when nothing was sent.
const useSyncProjectImages = () => {
  const { mutateAsync: addProjectImage } = useAddProjectImage();
  const { mutateAsync: updateProjectImage } = useUpdateProjectImage();
  const { mutateAsync: deleteProjectImage } = useDeleteProjectImage();

  return async ({
    croppedProjectCardBase64,
    projectCardImageAltText,
    projectCardImageIdToUpdate,
    projectCardImageIdToRemove,
    projectId,
  }: Params): Promise<IProjectImageData | null | undefined> => {
    if (croppedProjectCardBase64) {
      const { data } = await addProjectImage({
        projectId,
        image: {
          image: croppedProjectCardBase64,
          ...(projectCardImageAltText
            ? { alt_text_multiloc: projectCardImageAltText }
            : {}),
        },
      });
      return data;
    }

    if (projectCardImageIdToRemove) {
      await deleteProjectImage({
        projectId,
        imageId: projectCardImageIdToRemove,
      });
      return null;
    }

    if (projectCardImageIdToUpdate && projectCardImageAltText) {
      const { data } = await updateProjectImage({
        projectId,
        imageId: projectCardImageIdToUpdate,
        image: { alt_text_multiloc: projectCardImageAltText },
      });
      return data;
    }

    return undefined;
  };
};

export default useSyncProjectImages;
