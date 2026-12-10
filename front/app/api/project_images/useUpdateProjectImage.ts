import { useMutation } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';
import { queryClient } from 'utils/cl-react-query/queryClient';

import projectImagesKeys from './keys';
import { IProjectImage, UpdateProjectImageObject } from './types';
import { invalidateOnCRUD } from './utils';

const updateProjectImage = async ({
  projectId,
  imageId,
  ...requestBody
}: UpdateProjectImageObject) =>
  fetcher<IProjectImage>({
    path: `/projects/${projectId}/images/${imageId}`,
    action: 'patch',
    body: requestBody,
  });

const useUpdateProjectImage = () => {
  return useMutation<IProjectImage, CLErrors, UpdateProjectImageObject>({
    mutationFn: updateProjectImage,
    onSuccess: (_data, variables) => {
      invalidateOnCRUD(variables.projectId);
      // Cards read the image on its own, and an alt text change keeps its id.
      queryClient.invalidateQueries({
        queryKey: projectImagesKeys.item({ id: variables.imageId }),
      });
    },
  });
};

export default useUpdateProjectImage;
