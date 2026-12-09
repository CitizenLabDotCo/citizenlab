import React from 'react';

import usePhase from 'api/phases/usePhase';

import ButtonWithLink from 'components/UI/ButtonWithLink';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

type Props = {
  projectId: string;
  phaseId?: string;
};

/**
 * In the redesigned back office, AI work on a survey's responses (Ask AI,
 * Auto-tag) happens in the phase's Manage view. Community monitor surveys have
 * no Manage view, so they get no link.
 */
const AskAiInManageLink = ({ projectId, phaseId }: Props) => {
  const { formatMessage } = useIntl();
  const { data: phase } = usePhase(phaseId);

  if (
    !phaseId ||
    phase?.data.attributes.participation_method !== 'native_survey'
  ) {
    return null;
  }

  return (
    <ButtonWithLink
      buttonStyle="secondary-outlined"
      icon="stars"
      to="/admin/projects/$projectId/phases/$phaseId/ideas"
      params={{ projectId, phaseId }}
    >
      {formatMessage(messages.askAiInManage)}
    </ButtonWithLink>
  );
};

export default AskAiInManageLink;
