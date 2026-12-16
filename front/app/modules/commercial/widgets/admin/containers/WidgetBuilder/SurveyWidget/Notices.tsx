import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import usePhasePermissions from 'api/phase_permissions/usePhasePermissions';
import { IPhaseData } from 'api/phases/types';

import Warning from 'components/UI/Warning';

import { FormattedMessage } from 'utils/cl-intl';

import messages from '../../../messages';

interface Props {
  phase: IPhaseData;
}

const SurveyWidgetNotices = ({ phase }: Props) => {
  const { data: permissions } = usePhasePermissions({ phaseId: phase.id });
  const postingPermission = permissions?.data.find(
    (permission) => permission.attributes.action === 'posting_idea'
  );

  const closed = !phase.attributes.submission_enabled;
  const limitedToGroups =
    !!postingPermission &&
    postingPermission.relationships.groups.data.length > 0;

  if (!closed && !limitedToGroups) return null;

  return (
    <Box display="flex" flexDirection="column" gap="12px" mb="24px">
      {closed && (
        <Warning>
          <FormattedMessage {...messages.surveyClosedNotice} />
        </Warning>
      )}
      {limitedToGroups && (
        <Warning>
          <FormattedMessage {...messages.surveyGroupsNotice} />
        </Warning>
      )}
    </Box>
  );
};

export default SurveyWidgetNotices;
