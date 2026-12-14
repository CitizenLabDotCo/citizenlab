import React from 'react';

import { Toggle } from '@citizenlab/cl2-component-library';

import { supportsAnswerFilter } from 'api/custom_fields/util';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { SectionField } from 'components/admin/Section';

import { useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';

import messages from './messages';

type Props = {
  editor: FieldEditor;
};

const AnswerFilterToggle = ({ editor: { field, update } }: Props) => {
  const { formatMessage } = useIntl();
  const isEnabled = useFeatureFlag({ name: 'input_form_answer_filters' });

  if (
    !isEnabled ||
    field.answers_visible_to !== 'public' ||
    !supportsAnswerFilter(field.input_type)
  ) {
    return null;
  }

  return (
    <SectionField id="e2e-answer-filter-toggle">
      <Toggle
        id="show_as_filter"
        checked={field.show_as_filter}
        onChange={() => update({ show_as_filter: !field.show_as_filter })}
        label={formatMessage(messages.useAsFilter)}
        description={formatMessage(messages.useAsFilterDescription)}
      />
    </SectionField>
  );
};

export default AnswerFilterToggle;
