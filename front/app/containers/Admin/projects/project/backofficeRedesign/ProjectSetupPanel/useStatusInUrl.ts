import { useEffect, useState } from 'react';

import { useRouter } from '@tanstack/react-router';

import { IProjectData } from 'api/projects/types';

import { trackUrlChange } from 'utils/analytics';
import { updateSearchParamsSilently } from 'utils/cl-router/updateSearchParamsSilently';

// Puts the publication status the project had when the page opened in the
// URL, so Intercom can show a different product tour for each status.
// Publishing while the page stays open leaves the URL as it was, so no tour
// pops up right after the click.
const useStatusInUrl = (project: IProjectData) => {
  const router = useRouter();
  const { publication_status } = project.attributes;
  const [opened, setOpened] = useState({
    projectId: project.id,
    status: publication_status,
  });

  if (opened.projectId !== project.id) {
    setOpened({ projectId: project.id, status: publication_status });
  }

  useEffect(() => {
    const projectPage = `/projects/${opened.projectId}/project-page`;

    const setStatus = () => {
      if (!window.location.pathname.endsWith(projectPage)) return;

      const changed = updateSearchParamsSilently({
        project_status: opened.status,
      });
      if (changed) trackUrlChange();
    };

    setStatus();
    // The router drops the param on each navigation, such as its redirect
    // to this page or a change to another search param.
    return router.subscribe('onResolved', setStatus);
  }, [opened, router]);
};

export default useStatusInUrl;
