import React from 'react';

import useInputTopics from 'api/input_topics/useInputTopics';
import { InputTerm } from 'api/phases/types';

import SummaryPill from 'containers/Admin/projects/_shared/components/SummaryPill';

import { useIntl } from 'utils/cl-intl';
import { updateSearchParams } from 'utils/cl-router/updateSearchParams';

import PanelField from '../Phase/BuildPanel/PanelField';

import messages from './messages';
import { useDraftTagCount } from './TagCountContext';
import { getSiblings } from './TagsEditor/utils';

interface Props {
  projectId: string;
  inputTerm?: InputTerm;
}

const InputTagsCard = ({ projectId, inputTerm = 'idea' }: Props) => {
  const { formatMessage } = useIntl();
  const { data: tags } = useInputTopics(projectId);
  const draftCount = useDraftTagCount();
  // Top-level tags, as the tags page lists them.
  const count = draftCount ?? (tags && getSiblings(tags.data).length);
  return (
    <PanelField
      reviewKey="tags"
      label={formatMessage(messages.tagsTitle, { inputTerm })}
      action={
        count !== undefined && (
          <SummaryPill label={formatMessage(messages.tagCount, { count })} />
        )
      }
      button={{
        icon: 'chevron-right',
        onClick: () => updateSearchParams({ input_tags: true }),
      }}
    />
  );
};
export default InputTagsCard;
