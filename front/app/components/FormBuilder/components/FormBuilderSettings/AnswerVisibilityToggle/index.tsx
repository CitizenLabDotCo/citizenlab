import React, { useState } from 'react';

import { Toggle } from '@citizenlab/cl2-component-library';

import { supportsPublicAnswers } from 'api/custom_fields/util';
import useSubmissionsCount from 'api/submission_count/useSubmissionCount';

import { SectionField } from 'components/admin/Section';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { useIntl } from 'utils/cl-intl';
import { useParams } from 'utils/router';

import { FieldEditor } from '../fieldEditor';

import ConfirmPublicAnswersModal from './ConfirmPublicAnswersModal';
import messages from './messages';

type Props = {
  editor: FieldEditor;
  builderConfig: ResolvedFormBuilderConfig;
};

const AnswerVisibilityToggle = ({
  editor: { field, update },
  builderConfig,
}: Props) => {
  const { formatMessage } = useIntl();
  const { phaseId } = useParams({ strict: false });
  const { data: submissionCount } = useSubmissionsCount({ phaseId });
  const [confirming, setConfirming] = useState(false);

  const isPublic = field.answers_visible_to === 'public';

  if (
    !builderConfig.isParticipationPublic ||
    field.code ||
    !supportsPublicAnswers(field.input_type)
  ) {
    return null;
  }

  const totalSubmissions = submissionCount?.data.attributes.totalSubmissions;

  const setVisibility = (value: 'public' | 'moderators') => {
    // Only public answers can be used as a filter.
    update(
      value === 'moderators'
        ? { answers_visible_to: value, show_as_filter: false }
        : { answers_visible_to: value }
    );
  };

  const handleChange = () => {
    if (isPublic) {
      setVisibility('moderators');
    } else if (totalSubmissions === 0) {
      setVisibility('public');
    } else {
      setConfirming(true);
    }
  };

  return (
    <SectionField id="e2e-public-answers-toggle">
      <Toggle
        id="answers_visible_to"
        checked={isPublic}
        onChange={handleChange}
        label={formatMessage(messages.publicAnswers)}
        description={formatMessage(messages.publicAnswersDescription)}
      />
      <ConfirmPublicAnswersModal
        opened={confirming}
        submissionCount={totalSubmissions}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setVisibility('public');
          setConfirming(false);
        }}
      />
    </SectionField>
  );
};

export default AnswerVisibilityToggle;
