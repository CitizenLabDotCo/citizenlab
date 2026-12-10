import { useCallback, useEffect } from 'react';

import Cookies from 'js-cookie';

import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';
import useAuthUser from 'api/me/useAuthUser';
import usePhase from 'api/phases/usePhase';
import { getPhaseActionDescriptor } from 'api/phases/utils';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { notePopupShown } from 'utils/ideaSource';
import { isAdmin, isModerator } from 'utils/permissions/roles';
import { useLocation } from 'utils/router';

import { useModalQueue } from '../..';

import { triggerCommunityMonitorModal$ } from './events';
import { isAllowedOnUrl } from './utils';

const CommunityMonitorModalManager = () => {
  const location = useLocation();
  const { queueModal } = useModalQueue();

  const { data: authUser } = useAuthUser();
  const isAdminOrModerator = isAdmin(authUser) || isModerator(authUser);

  const isDevelopmentOrCI =
    process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

  // If the user is on a custom page or the homepage, we can show the modal
  const allowedOnUrl = isAllowedOnUrl(location.pathname);

  // Check if the community monitor is enabled
  const isCommunityMonitorEnabled = useFeatureFlag({
    name: 'community_monitor',
  });

  // Check if we have already stored a cookie, indicating the user has seen the modal
  const hasSeenModal = Cookies.get('community_monitor_modal_seen');

  // Get the community monitor project/phase & check if the survey is currently open
  const { data: project } = useCommunityMonitorProject({
    enabled: isCommunityMonitorEnabled,
  });
  const phaseId = project?.data.relationships.current_phase?.data?.id;
  const { data: phase } = usePhase(phaseId);
  const isSurveyLive = phase?.data.attributes.submission_enabled;

  // Check if the user is allowed to take the survey (based on action_descriptors)
  const postingDescriptor = phase
    ? getPhaseActionDescriptor(phase.data, 'posting_idea')
    : undefined;
  const userPermittedToTakeSurvey =
    !hasSeenModal &&
    postingDescriptor?.disabled_reason !== 'posting_limited_max_reached';

  // Get the survey popup frequency, so we can show the modal at a certain rate
  const surveyPopupFrequency =
    typeof phase?.data.attributes.survey_popup_frequency === 'number'
      ? phase.data.attributes.survey_popup_frequency
      : 100; // Default to 100% if not set

  const shouldShowModal = useCallback(
    (overrideAllowdOnUrl?: boolean) => {
      const show =
        !isAdminOrModerator &&
        (allowedOnUrl || overrideAllowdOnUrl) && // After certain actions or for admin preview, we can ovverride this check
        isCommunityMonitorEnabled &&
        isSurveyLive &&
        userPermittedToTakeSurvey &&
        Math.random() < surveyPopupFrequency / 100 &&
        !isDevelopmentOrCI;

      return show;
    },
    [
      isAdminOrModerator,
      allowedOnUrl,
      isCommunityMonitorEnabled,
      isSurveyLive,
      userPermittedToTakeSurvey,
      surveyPopupFrequency,
      isDevelopmentOrCI,
    ]
  );

  // Display the modal if it should be shown
  useEffect(() => {
    if (shouldShowModal()) {
      notePopupShown('popup_on_visit');
      queueModal('community-monitor');
    }
  }, [shouldShowModal, queueModal]);

  // Listen for any action that triggers the community monitor modal
  useEffect(() => {
    const subscription = triggerCommunityMonitorModal$.subscribe((event) => {
      if (event.eventValue['preview']) {
        // If the admin is triggering a preview, we open the modal directly
        queueModal('community-monitor');
      } else if (shouldShowModal(true)) {
        // Otherwise, we check first if we should show it
        notePopupShown('popup_after_action');
        queueModal('community-monitor');
      }
    });

    return () => subscription.unsubscribe();
  }, [shouldShowModal, queueModal]);

  return null;
};

export default CommunityMonitorModalManager;
