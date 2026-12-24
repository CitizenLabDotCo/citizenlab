import { useCallback, useEffect } from 'react';

import Cookies from 'js-cookie';

import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';
import useAuthUser from 'api/me/useAuthUser';
import usePhase from 'api/phases/usePhase';
import { getPhaseActionDescriptor } from 'api/phases/utils';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useInvitationEntryPoint from 'hooks/useInvitationEntryPoint';

import { notePopupShown } from 'utils/ideaSource';
import { isAdmin, isModerator } from 'utils/permissions/roles';

import { useModalQueue } from '../..';

import { triggerCommunityMonitorModal$ } from './events';
import { isPopupSwitchedOn } from './popupMoments';

const CommunityMonitorModalManager = () => {
  const { queueModal } = useModalQueue();
  const visitEntryPoint = useInvitationEntryPoint('popup');

  const { data: authUser } = useAuthUser();
  const isAdminOrModerator = isAdmin(authUser) || isModerator(authUser);

  const isDevelopmentOrCI =
    process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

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

  // Whether the popup may show to this visitor at all. Where and when is up to the callers.
  const canShowModal = useCallback(
    () =>
      !isAdminOrModerator &&
      isCommunityMonitorEnabled &&
      isSurveyLive &&
      userPermittedToTakeSurvey &&
      Math.random() < surveyPopupFrequency / 100 &&
      !isDevelopmentOrCI,
    [
      isAdminOrModerator,
      isCommunityMonitorEnabled,
      isSurveyLive,
      userPermittedToTakeSurvey,
      surveyPopupFrequency,
      isDevelopmentOrCI,
    ]
  );

  // A yes or no, not the phase itself: the effect below runs again when one of its inputs
  // changes, and a refetched phase should not give the popup another chance to show.
  const isVisitSwitchedOn =
    !!visitEntryPoint &&
    !!phase &&
    isPopupSwitchedOn(phase.data, visitEntryPoint);

  // Display the modal on the pages where it shows by itself
  useEffect(() => {
    if (visitEntryPoint && isVisitSwitchedOn && canShowModal()) {
      notePopupShown(visitEntryPoint);
      queueModal('community-monitor');
    }
  }, [visitEntryPoint, isVisitSwitchedOn, canShowModal, queueModal]);

  // Listen for any action that triggers the community monitor modal
  useEffect(() => {
    const subscription = triggerCommunityMonitorModal$.subscribe((event) => {
      const entryPoint = event.eventValue;
      const isSwitchedOn = !!phase && isPopupSwitchedOn(phase.data, entryPoint);

      // An admin's preview always opens. Anything else is checked first.
      if (entryPoint === 'popup_preview' || (isSwitchedOn && canShowModal())) {
        notePopupShown(entryPoint);
        queueModal('community-monitor');
      }
    });

    return () => subscription.unsubscribe();
  }, [phase, canShowModal, queueModal]);

  return null;
};

export default CommunityMonitorModalManager;
