import { router } from 'routes';

import useLocale from 'hooks/useLocale';

// Opens a phase that was just created on its setup. Other unsaved changes on
// the page are left to the guard, which asks.
const useOpenNewPhase = () => {
  const locale = useLocale();

  return (projectId: string, phaseId: string) =>
    router.navigate({
      to: '/$locale/admin/projects/$projectId/phases/$phaseId/setup',
      params: { locale, projectId, phaseId },
      search: ({ project_backoffice_redesign }) => ({
        project_backoffice_redesign,
      }),
    });
};

export default useOpenNewPhase;
