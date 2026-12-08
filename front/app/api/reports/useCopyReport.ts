import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import projectsKeys from 'api/projects/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import reportsKeys from './keys';
import { ReportResponse } from './types';

type CopyReport = { id: string };

async function copyReport({ id }: CopyReport) {
  return fetcher<ReportResponse>({
    path: `/reports/${id}/copy`,
    action: 'post',
    body: null,
  });
}

export default function useCopyReport() {
  const queryClient = useQueryClient();
  return useMutation<ReportResponse, CLErrors, CopyReport>({
    mutationFn: copyReport,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: reportsKeys.lists() });

      // A copy of a project report stays about the project, so the project lists it.
      const projectId = data.data.relationships.project?.data?.id;

      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: projectsKeys.item({ id: projectId }),
        });
      }
    },
  });
}
