import { Multiloc } from 'typings';

import { PhaseMiniData } from 'api/phases_mini/types';
import usePhaseMini from 'api/phases_mini/usePhaseMini';
import useProjectById from 'api/projects/useProjectById';
import useProjectsMini from 'api/projects_mini/useProjectsMini';

export type ClosingProject = {
  titleMultiloc: Multiloc;
  slug: string;
  phase: PhaseMiniData;
};

export type ClosingProjectState =
  | { status: 'loading' }
  | { status: 'hidden'; reason: 'noneOpen' | 'pickedNotOpen' }
  | { status: 'shown'; project: ClosingProject };

// The project the widget shows, with the phase that is open: the picked one, or with none
// picked the first of the projects open to participation (the same request as Open to
// participation, so they share the cache).
const useClosingProject = (projectId?: string): ClosingProjectState => {
  const picked = useProjectById(projectId);
  const open = useProjectsMini(
    { endpoint: 'with_active_participatory_phase' },
    { enabled: !projectId }
  );

  const pickedData = picked.data?.data;
  const firstOpen = open.data?.pages[0]?.data[0];
  const pickedIsOpen =
    pickedData?.attributes.publication_status === 'published' &&
    pickedData.attributes.participation_status === 'active';

  const source = projectId
    ? pickedIsOpen
      ? pickedData
      : undefined
    : firstOpen;
  const phaseId = source?.relationships.highlighted_phase?.data?.id;
  const phase = usePhaseMini(phaseId);

  if (projectId) {
    // A project that is gone, or that the visitor may not see, is an error.
    if (picked.isError) return { status: 'hidden', reason: 'pickedNotOpen' };
    if (picked.isLoading) return { status: 'loading' };
    if (!pickedIsOpen || !phaseId) {
      return { status: 'hidden', reason: 'pickedNotOpen' };
    }
  } else {
    if (open.isLoading) return { status: 'loading' };
    if (!firstOpen || !phaseId) return { status: 'hidden', reason: 'noneOpen' };
  }

  if (phase.isLoading) return { status: 'loading' };
  if (!phase.data) {
    return {
      status: 'hidden',
      reason: projectId ? 'pickedNotOpen' : 'noneOpen',
    };
  }

  return {
    status: 'shown',
    project: {
      titleMultiloc: source.attributes.title_multiloc,
      slug: source.attributes.slug,
      phase: phase.data.data,
    },
  };
};

export default useClosingProject;
