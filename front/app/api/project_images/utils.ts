import adminPublicationsKeys from 'api/admin_publications/keys';
import projectsKeys from 'api/projects/keys';
import miniProjectsKeys from 'api/projects_mini/keys';
import projectsMiniAdminKeys from 'api/projects_mini_admin/keys';

import { queryClient } from 'utils/cl-react-query/queryClient';

import projectImagesKeys from './keys';

// The project, and the lists that show project cards, embed the card image, so
// they go stale with it.
export const invalidateOnCRUD = (projectId: string) => {
  queryClient.invalidateQueries({
    queryKey: projectImagesKeys.list({ projectId }),
  });
  queryClient.invalidateQueries({
    queryKey: projectsKeys.item({ id: projectId }),
  });
  queryClient.invalidateQueries({ queryKey: projectsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: miniProjectsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: projectsMiniAdminKeys.lists() });
  queryClient.invalidateQueries({ queryKey: adminPublicationsKeys.lists() });
};
