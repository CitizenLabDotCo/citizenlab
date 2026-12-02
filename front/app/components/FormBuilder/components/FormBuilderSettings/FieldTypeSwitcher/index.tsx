import React from 'react';

import { Box, Select, Tooltip } from '@citizenlab/cl2-component-library';

import {
  supportsAnswerFilter,
  supportsPublicAnswers,
} from 'api/custom_fields/util';
import useFormSubmissionsCount from 'api/submission_count/useSubmissionCount';

import { newLocalFieldId } from 'components/FormBuilder/edit/state';

import { useIntl } from 'utils/cl-intl';
import { generateTempId } from 'utils/helperUtils';
import { useParams } from 'utils/router';

import { FieldEditor } from '../fieldEditor';

import messages from './messages';
import { getFieldSwitchOptions } from './utils';

type Props = {
  editor: FieldEditor;
};

const FieldTypeSwitcher = ({ editor: { field, update } }: Props) => {
  const { phaseId } = useParams({ strict: false });

  const { data: submissionCount } = useFormSubmissionsCount({
    phaseId,
  });

  const { formatMessage } = useIntl();
  const fieldSwitchOptions = getFieldSwitchOptions(
    field.input_type,
    formatMessage
  );

  if (
    // Don't show if there are no field switch options, or it's a built-in field
    fieldSwitchOptions.length === 0 ||
    field.code ||
    // We need to know the submission count for this component
    !submissionCount
  ) {
    return null;
  }

  const formHasSubmissions =
    submissionCount.data.attributes.totalSubmissions > 0;

  return (
    <Box mb="24px">
      <Tooltip
        disabled={!formHasSubmissions}
        content={formatMessage(messages.formHasSubmissionsWarning)}
      >
        <Box>
          <Select
            disabled={formHasSubmissions}
            options={fieldSwitchOptions}
            onChange={({ value: inputType }) => {
              update({
                // Saving creates a new field instead of changing this one.
                id: newLocalFieldId(),
                isLocalOnly: true,
                temp_id: generateTempId(),
                input_type: inputType,
                // Only some types can show their answers publicly, and the
                // visibility toggle is hidden for the others. Reset it so the
                // new field does not keep a public value that can't be seen.
                ...(!supportsPublicAnswers(inputType) && {
                  answers_visible_to: 'moderators',
                }),
                ...(!supportsAnswerFilter(inputType) && {
                  show_as_filter: false,
                }),
              });
            }}
            value={field.input_type}
            label={formatMessage(messages.type)}
          />
        </Box>
      </Tooltip>
    </Box>
  );
};

export default FieldTypeSwitcher;
