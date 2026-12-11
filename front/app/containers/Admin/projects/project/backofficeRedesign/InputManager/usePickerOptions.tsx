import React from 'react';

import useIdeaStatuses from 'api/idea_statuses/useIdeaStatuses';
import usePhases from 'api/phases/usePhases';
import { canContainIdeas } from 'api/phases/utils';

import useLocalize from 'hooks/useLocalize';

import { ManagerType } from 'components/admin/PostManager';
import postManagerMessages from 'components/admin/PostManager/messages';

import { FormattedMessage } from 'utils/cl-intl';
import { capitalize } from 'utils/textUtils';

import { Option } from './OptionList';
import useTagOptions from './useTagOptions';

const usePickerOptions = (type: ManagerType, projectId: string) => {
  const localize = useLocalize();
  const { data: statuses } = useIdeaStatuses({
    queryParams: {
      participation_method:
        type === 'ProjectProposals' ? 'proposals' : 'ideation',
    },
  });
  const tagOptions = useTagOptions(projectId);
  const { data: phases } = usePhases(projectId);

  const statusOptions: Option[] = (statuses?.data ?? []).map((status) => ({
    value: status.id,
    label: capitalize(localize(status.attributes.title_multiloc)),
    color: status.attributes.color,
    disabled: !status.attributes.can_manually_transition_to,
    disabledReason: (
      <FormattedMessage {...postManagerMessages.automatedStatusTooltipText} />
    ),
  }));

  const phaseOptions: Option[] = (phases?.data ?? [])
    .filter(canContainIdeas)
    .map((phase) => ({
      value: phase.id,
      label: localize(phase.attributes.title_multiloc),
    }));

  return {
    statuses: statuses?.data ?? [],
    statusOptions,
    tagOptions,
    phaseOptions,
  };
};

export default usePickerOptions;
