import React, { useState } from 'react';

import { Spinner } from '@citizenlab/cl2-component-library';

import useAuthUser from 'api/me/useAuthUser';
import usePhase from 'api/phases/usePhase';
import useProjectBySlug from 'api/projects/useProjectBySlug';

import { triggerAuthenticationFlow } from 'containers/Authentication/events';

import PageNotFound from 'components/PageNotFound';
import Unauthorized from 'components/Unauthorized';
import VerticalCenterer from 'components/VerticalCenterer';

import { isFixableByAuthentication } from 'utils/actionDescriptors';
import { getIdeaPostingRules } from 'utils/actionTakingRules';
import { isUnauthorizedRQ } from 'utils/errorUtils';
import { useParams, useSearch } from 'utils/router';

import IdeasNewSurveyForm from './IdeasNewSurveyForm';
import SurveyNotActiveNotice from './SurveyNotActiveNotice';
import SurveySubmittedNotice from './SurveySubmittedNotice';

const IdeasNewSurveyPage = () => {
  const { slug, phaseId } = useParams({
    from: '/$locale/projects/$slug/surveys/new/$phaseId',
  });
  const {
    data: project,
    status: projectStatus,
    error: projectError,
  } = useProjectBySlug(slug);
  const { data: authUser } = useAuthUser();
  const searchParams = useSearch({
    from: '/$locale/projects/$slug/surveys/new/$phaseId',
  });

  // If idea_id is present in the URL when this component first mounts,
  // it means the user is navigating back to a previously submitted survey
  // (via browser back/forward). The idea_id is added via history.replace
  // after submission, so it persists in the browser history entry.
  const [hadIdeaIdOnMount] = useState(() => !!searchParams.idea_id);
  const [hasEntered, setHasEntered] = useState(false);

  const { data: phase, isLoading: phaseIsLoading } = usePhase(phaseId);

  /*
    TO DO: simplify these loading & auth checks, then if possible abstract and use the same the IdeasNewPage
  */
  if (projectStatus === 'pending' || phaseIsLoading) {
    return (
      <VerticalCenterer>
        <Spinner />
      </VerticalCenterer>
    );
  }

  if (projectStatus === 'error') {
    if (isUnauthorizedRQ(projectError)) {
      return <Unauthorized />;
    }

    return <PageNotFound />;
  }

  if (!phase || phase.data.relationships.project.data.id !== project.data.id) {
    return <PageNotFound />;
  }

  const participationMethod = phase.data.attributes.participation_method;
  const isSurveyPhase =
    participationMethod === 'native_survey' ||
    participationMethod === 'community_monitor_survey';

  const { enabled, disabledReason, authenticationRequirements } =
    getIdeaPostingRules({
      project: project.data,
      phase: phase.data,
      authUser: authUser?.data,
    });

  if (!hasEntered) {
    // Only the survey participation methods have a survey to fill in here. A link
    // to a phase that has since become something else (or to a project whose
    // current phase is) would otherwise fall through to the authentication gate
    // below, which offers a sign-in for a posting_idea permission that cannot
    // exist on such a phase, and so dead-ends on a failed requirements fetch.
    if (!isSurveyPhase) {
      return <SurveyNotActiveNotice project={project.data} />;
    }

    if (disabledReason === 'posting_limited_max_reached' || hadIdeaIdOnMount) {
      return <SurveySubmittedNotice project={project.data} />;
    }

    if (
      disabledReason === 'inactive_phase' ||
      disabledReason === 'project_inactive' ||
      disabledReason === 'posting_disabled'
    ) {
      return <SurveyNotActiveNotice project={project.data} />;
    }

    if (enabled === 'maybe' || disabledReason) {
      const triggerAuthFlow = () => {
        triggerAuthenticationFlow({
          context: {
            type: 'phase',
            action: 'posting_idea',
            id: phaseId,
          },
        });
      };

      const fixableByAuthentication =
        authenticationRequirements !== null ||
        isFixableByAuthentication(disabledReason);

      // By default, trigger the modal right away if relevant for better UX.
      if (fixableByAuthentication) {
        triggerAuthFlow();
      }

      return (
        <Unauthorized
          fixableByAuthentication={fixableByAuthentication}
          triggerAuthFlow={triggerAuthFlow}
        />
      );
    }

    // The gate only decides on entry. From here on, the form owns the session.
    setHasEntered(true);
  }

  return <IdeasNewSurveyForm project={project} phaseId={phaseId} />;
};

export default IdeasNewSurveyPage;
