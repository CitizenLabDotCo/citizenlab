import React, { FormEvent } from 'react';

import { Button } from '@citizenlab/cl2-component-library';
import { useTheme } from 'styled-components';

import ParticipationCTAContent from 'components/ParticipationCTABars/ParticipationCTAContent';
import {
  CTABarProps,
  getCTAPhase,
  useScrollToCurrentPhaseElement,
} from 'components/ParticipationCTABars/utils';

import { FormattedMessage } from 'utils/cl-intl';

import messages from '../messages';

const PollCTABar = ({ phases, project }: CTABarProps) => {
  const theme = useTheme();
  const currentPhase = getCTAPhase(phases);
  const scrollToPhaseElement = useScrollToCurrentPhaseElement(project, phases);

  const handlePollClick = (event: FormEvent) => {
    event.preventDefault();
    scrollToPhaseElement('project-poll');
  };

  return (
    <ParticipationCTAContent
      currentPhase={currentPhase}
      CTAButton={
        <Button
          id="e2e-participation-cta-poll"
          onClick={handlePollClick}
          fontWeight="500"
          bgColor={theme.colors.white}
          textColor={theme.colors.tenantText}
          textHoverColor={theme.colors.black}
          padding="6px 12px"
          fontSize="14px"
          width="100%"
        >
          <FormattedMessage {...messages.poll} />
        </Button>
      }
    />
  );
};

export default PollCTABar;
