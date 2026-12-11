import React, { lazy, ReactNode, Suspense } from 'react';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import { useLocation } from 'utils/router';

// Loaded lazily: the projects routes import this loader for every visitor, and
// the skeleton would bring the design system into the participants' bundle.
const WorkspaceSkeleton = lazy(() => import('.'));

interface Props {
  // What the old back office shows while the project loads.
  fallback: ReactNode;
}

const WorkspaceLoading = ({ fallback }: Props) => {
  const redesign = useProjectBackofficeRedesign();
  const { pathname } = useLocation();

  if (!redesign) return <>{fallback}</>;

  return (
    <Suspense fallback={fallback}>
      <WorkspaceSkeleton inPhase={/\/phases\/[^/]+/.test(pathname)} />
    </Suspense>
  );
};

export default WorkspaceLoading;
