import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';

import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import Error from 'components/UI/Error';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import useMoveNotices from './useMoveNotices';
import { PhasePlacementMove } from './usePhasePlacementMove';

interface Props {
  phase: IPhaseData;
  placementMove: PhasePlacementMove;
}

const MovePhaseSummary = ({ phase, placementMove }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { onTimeline, errors, errorPhase } = placementMove;
  const notices = useMoveNotices(phase, placementMove);

  return (
    <Box display="flex" flexDirection="column" gap="12px">
      <Text m="0">
        {formatMessage(
          onTimeline
            ? messages.moveToSpotlightSurveysExplanation
            : messages.moveToTimelineExplanation
        )}
      </Text>

      {notices.length > 0 && (
        <Warning>
          <Box as="ul" m="0" pl="20px">
            {notices.map((notice) => (
              <Text as="li" m="0" key={notice}>
                {notice}
              </Text>
            ))}
          </Box>
        </Warning>
      )}

      {errors && (
        <Box>
          {errorPhase && (
            <Error
              text={formatMessage(messages.phaseUpdateFailed, {
                phaseName: localize(errorPhase.attributes.title_multiloc),
              })}
            />
          )}
          <Error apiErrors={errors.base} />
          <Error apiErrors={errors.participation_method} />
          <Error apiErrors={errors.end_at} />
          <Error apiErrors={errors.start_at} />
          {'previous_phase' in errors && (
            <Error text={formatMessage(messages.previousPhaseError)} />
          )}
        </Box>
      )}
    </Box>
  );
};

export default MovePhaseSummary;
