import React from 'react';

import ReviewStatus from 'design-system/ReviewStatus';
import Text from 'design-system/Text';

import { IPhasePermissionAction } from 'api/permissions/types';
import usePermissionsPhaseCustomFields from 'api/permissions_phase_custom_fields/usePermissionsPhaseCustomFields';

import actionFormMessages from 'components/admin/ActionForm/messages';

import { useIntl } from 'utils/cl-intl';

import PanelField from '../../../PanelField';

import messages from './messages';

interface Props {
  phaseId: string;
  action: IPhasePermissionAction;
  /** Not asking is a choice, so it isn't shown as still to set. */
  notAsked?: boolean;
  label: string;
  labelTooltip?: JSX.Element;
  onOpen: () => void;
}

const DemographicsSummary = ({
  phaseId,
  action,
  notAsked = false,
  label,
  labelTooltip,
  onOpen,
}: Props) => {
  const { formatMessage } = useIntl();
  const { data: customFields } = usePermissionsPhaseCustomFields({
    phaseId,
    action,
  });

  const nQuestions = customFields?.data.length;

  return (
    <PanelField
      reviewKey={nQuestions || notAsked ? 'demographics' : undefined}
      label={label}
      labelTooltip={labelTooltip}
      action={
        notAsked ? (
          <Text as="span" variant="small" tone="secondary">
            {formatMessage(messages.notAsked)}
          </Text>
        ) : nQuestions === 0 ? (
          <ReviewStatus status="toSet" />
        ) : nQuestions ? (
          <Text as="span" variant="small" tone="secondary">
            {formatMessage(actionFormMessages.nQuestions, { nQuestions })}
          </Text>
        ) : undefined
      }
      button={{ icon: 'chevron-right', onClick: onOpen }}
    />
  );
};

export default DemographicsSummary;
