import { useMutation } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import { IProjectImage, AddProjectImageObject } from './types';
import { invalidateOnCRUD } from './utils';

const addProjectImage = async ({
  projectId,
  ...requestBody
}: AddProjectImageObject) =>
  fetcher<IProjectImage>({
    path: `/projects/${projectId}/images`,
    action: 'post',
    body: requestBody,
  });

const useAddProjectImage = () => {
  return useMutation<IProjectImage, CLErrors, AddProjectImageObject>({
    mutationFn: addProjectImage,
    onSuccess: (_data, variables) => {
      invalidateOnCRUD(variables.projectId);
    },
  });
};

export default useAddProjectImage;
