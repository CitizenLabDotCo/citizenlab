import { useMutation } from '@tanstack/react-query';

import fetcher from 'utils/cl-react-query/fetcher';

import { invalidateOnCRUD } from './utils';

const deleteProjectImage = ({
  projectId,
  imageId,
}: {
  projectId: string;
  imageId: string;
}) =>
  fetcher({
    path: `/projects/${projectId}/images/${imageId}`,
    action: 'delete',
  });

const useDeleteProjectImage = () => {
  return useMutation({
    mutationFn: deleteProjectImage,
    onSuccess: (_data, variables) => {
      invalidateOnCRUD(variables.projectId);
    },
  });
};

export default useDeleteProjectImage;
