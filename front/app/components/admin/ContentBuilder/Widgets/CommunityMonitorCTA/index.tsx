import React from 'react';

import {
  Box,
  Button,
  Title,
  Image,
  Text,
  useBreakpoint,
  Tooltip,
} from '@citizenlab/cl2-component-library';
import { useTheme } from 'styled-components';
import { Multiloc } from 'typings';

import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';
import usePhase from 'api/phases/usePhase';
import { getPhaseActionDescriptor } from 'api/phases/utils';

import useInvitationEntryPoint from 'hooks/useInvitationEntryPoint';
import useLocalize from 'hooks/useLocalize';

import {
  BUILDER_CONTENT_MAX_WIDTH,
  CUSTOM_PAGE_BUILDER_PATH,
} from 'components/admin/ContentBuilder/constants';
import SurveyTimeToComplete from 'components/SurveyTimeToComplete';

import { trackEventByName } from 'utils/analytics';
import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { isPage } from 'utils/helperUtils';
import { noteWidgetClicked } from 'utils/ideaSource';
import { useLocation } from 'utils/router';

import SentimentQuestionPreview from './assets/SentimentQuestionPreview.png';
import messages from './messages';
import Settings from './Settings';
import tracks from './tracks';
interface Props {
  title: Multiloc;
  description: Multiloc;
  surveyButtonText: Multiloc;
}

const CommunityMonitorCTA = ({
  title,
  description,
  surveyButtonText,
}: Props) => {
  const theme = useTheme();
  const localize = useLocalize();
  const { formatMessage } = useIntl();

  const isTabletOrSmaller = useBreakpoint('tablet');
  const isMobileOrSmaller = useBreakpoint('phone');

  const { data: project } = useCommunityMonitorProject({});
  const phaseId = project?.data.relationships.current_phase?.data?.id;

  // Get the community monitor phase & check if the survey is currently open
  const { data: phase } = usePhase(phaseId);

  const isSurveyLive = phase?.data.attributes.submission_enabled;
  const { pathname } = useLocation();
  const entryPoint = useInvitationEntryPoint('content_builder_widget');

  const goToCommunityMonitorSurvey = () => {
    if (phaseId) {
      // Kept apart so the homepage event still counts only homepage clicks.
      trackEventByName(
        isPage('home', pathname)
          ? tracks.communityMonitorHomepageWidgetClickedAndRedirected
          : tracks.communityMonitorCustomPageWidgetClickedAndRedirected
      );

      const surveyPath = `/projects/${project.data.attributes.slug}/surveys/new/${phaseId}`;
      // A click in a builder is not a resident's, and has no entry point.
      if (entryPoint) noteWidgetClicked(entryPoint, surveyPath);

      // Redirect to the survey page
      clHistory.push(surveyPath);
    }
  };

  // A builder always shows the widget, so it can be placed and configured while no survey runs.
  const inBuilder =
    pathname.includes('homepage-builder/') ||
    pathname.includes(CUSTOM_PAGE_BUILDER_PATH);

  // If the survey is not live and we're not in a builder, don't render the CTA
  if (!isSurveyLive && !inBuilder) {
    return null;
  }

  // Check if the user has already submitted the survey
  const postingDescriptor = phase
    ? getPhaseActionDescriptor(phase.data, 'posting_idea')
    : undefined;
  const hasSubmittedSurvey =
    postingDescriptor?.disabled_reason === 'posting_limited_max_reached';

  return (
    <Box
      mx="auto"
      w="100%"
      maxWidth={BUILDER_CONTENT_MAX_WIDTH}
      px={isTabletOrSmaller ? '16px' : undefined}
    >
      <Box
        background={theme.colors.tenantPrimaryLighten90}
        w="100%"
        borderRadius="16px"
        p="32px"
        display="flex"
        flexDirection={isTabletOrSmaller ? 'column' : 'row'}
        gap="16px"
      >
        <Box maxWidth={isTabletOrSmaller ? '100%' : '40%'}>
          <Title mt="0px" color="grey800" variant="h2">
            {localize(title)}
          </Title>
          <Text mb="0px">{localize(description)}</Text>
        </Box>

        <Box
          my="auto"
          ml={isTabletOrSmaller ? undefined : 'auto'}
          mx={isMobileOrSmaller ? 'auto' : undefined}
        >
          <Image
            src={SentimentQuestionPreview}
            alt={formatMessage(messages.sentimentQuestionPreviewAltText)}
            width="240px"
          />
        </Box>

        <Box
          my="auto"
          ml={isTabletOrSmaller ? undefined : 'auto'}
          mx={isMobileOrSmaller ? 'auto' : undefined}
          width={isMobileOrSmaller ? '100%' : undefined}
        >
          <Box
            display={isMobileOrSmaller ? undefined : 'flex'}
            justifyContent={
              isMobileOrSmaller || !isTabletOrSmaller ? 'center' : undefined
            }
          >
            <Tooltip
              disabled={!hasSubmittedSurvey}
              content={formatMessage(messages.surveyCompletedUntilNextQuarter)}
            >
              <Button
                disabled={hasSubmittedSurvey}
                onClick={goToCommunityMonitorSurvey}
              >
                {localize(surveyButtonText)}
              </Button>
            </Tooltip>
          </Box>
          <Box
            display="flex"
            justifyContent={
              isMobileOrSmaller || !isTabletOrSmaller ? 'center' : undefined
            }
            mt="8px"
          >
            {project?.data.id && phaseId && (
              <SurveyTimeToComplete
                projectId={project.data.id}
                phaseId={phaseId}
              />
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

CommunityMonitorCTA.craft = {
  related: {
    settings: Settings,
  },
};

export const communityMonitorCTATitle = messages.communityMonitorCTATitle;

export default CommunityMonitorCTA;
