import React, { useState } from 'react';

import useEvents from 'api/events/useEvents';
import { Action, IPhasePermissionAction } from 'api/permissions/types';
import usePhasePermissions from 'api/phase_permissions/usePhasePermissions';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import DemographicsModal from './DemographicsModal';
import DemographicsSummary from './DemographicsSummary';
import messages from './messages';

const ACTION_ORDER: IPhasePermissionAction[] = [
  'posting_idea',
  'taking_survey',
  'taking_poll',
  'voting',
  'volunteering',
  'annotating_document',
  'commenting_idea',
  'reacting_idea',
  'attending_event',
];

const isOrderedAction = (action: Action): action is IPhasePermissionAction =>
  ACTION_ORDER.some((ordered) => ordered === action);

interface Props {
  projectId: string;
  phaseId: string;
  surveyForm?: boolean;
}

const DemographicsCard = ({
  projectId,
  phaseId,
  surveyForm = false,
}: Props) => {
  const { formatMessage } = useIntl();
  const [opened, setOpened] = useState(false);
  const { data: permissions } = usePhasePermissions({ phaseId });
  const { data: events } = useEvents(
    { projectIds: [projectId], pageSize: 1 },
    { enabled: !surveyForm }
  );
  const hasEvents = (events?.data.length ?? 0) > 0;

  const actions = (permissions?.data ?? [])
    .map(({ attributes }) => attributes.action)
    .filter(isOrderedAction)
    .filter((action) => !surveyForm || action === 'posting_idea')
    .filter((action) => action !== 'attending_event' || hasEvents)
    .sort((a, b) => ACTION_ORDER.indexOf(a) - ACTION_ORDER.indexOf(b));

  if (actions.length === 0) return null;

  const notAsked =
    permissions?.data.find(({ attributes }) => attributes.action === actions[0])
      ?.attributes.custom_fields_behavior === 'disabled';

  const label = formatMessage(
    surveyForm ? messages.demographicQuestions : messages.collectDemographicData
  );

  return (
    <>
      <DemographicsSummary
        phaseId={phaseId}
        action={actions[0]}
        notAsked={notAsked}
        label={label}
        labelTooltip={
          surveyForm ? undefined : (
            <FormattedMessage {...messages.collectDemographicDataTooltip} />
          )
        }
        onOpen={() => setOpened(true)}
      />
      <DemographicsModal
        phaseId={phaseId}
        actions={actions}
        opened={opened}
        onClose={() => setOpened(false)}
      />
    </>
  );
};

export default DemographicsCard;
