import { useEffect, useState } from 'react';

import { useRouter } from '@tanstack/react-router';

import { IProjectData } from 'api/projects/types';

import { trackUrlChange } from 'utils/analytics';
import { updateSearchParamsSilently } from 'utils/cl-router/updateSearchParamsSilently';

// Puts the project's publication status in the URL, so Intercom can show a
// different product tour for each status. The URL always holds the current
// status, so a reload or a Back never shows an old one. Intercom is only asked
// to check it for the status the page opened with: after publishing, the new
// status waits for the next visit, so no tour pops up right after the click.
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
      // The router keeps a trailing slash, so both forms are this page.
      const pathname = window.location.pathname.replace(/\/$/, '');
      if (!pathname.endsWith(projectPage)) return;

      const changed = updateSearchParamsSilently({
        project_status: publication_status,
      });
      if (changed && publication_status === opened.status) trackUrlChange();
    };

    setStatus();
    // The router drops the param on each navigation, such as its redirect
    // to this page or a change to another search param.
    return router.subscribe('onResolved', setStatus);
  }, [opened, publication_status, router]);
};

export default useStatusInUrl;
