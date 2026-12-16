import React from 'react';

import { BoxMarginProps, Text } from '@citizenlab/cl2-component-library';

import { ICustomFieldInputType } from 'api/custom_fields/types';

import messages from 'containers/Admin/projects/project/surveyFormAssets/messages';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';

import inputTypeMessages from '../messages';

const INPUT_TYPE_LABELS: Partial<
  Record<ICustomFieldInputType, MessageDescriptor>
> = {
  ranking: messages.ranking,
  matrix_linear_scale: messages.matrix_linear_scale,
  multiselect: messages.multiselect,
  select: messages.select,
  linear_scale: messages.linear_scale,
  sentiment_linear_scale: messages.sentiment_linear_scale,
  rating: messages.rating,
  multiline_text: messages.multiline_text,
  text: messages.text,
  multiselect_image: messages.multiselect_image,
  point: messages.point,
  multipoint: messages.multipoint,
  line: messages.line,
  polygon: messages.polygon,
  file_upload: messages.file_upload,
  shapefile_upload: messages.shapefile_upload,
};

interface Props {
  inputType: ICustomFieldInputType;
  required: boolean;
  totalSubmissions: number;
  totalResponses: number;
  logic?: boolean;
}

const InputType = ({
  inputType,
  required,
  totalResponses,
  totalSubmissions,
  ...props
}: Props & BoxMarginProps) => {
  const { formatMessage } = useIntl();
  const inputTypeText = INPUT_TYPE_LABELS[inputType];

  const requiredOrOptionalText = required
    ? formatMessage(inputTypeMessages.required)
    : formatMessage(inputTypeMessages.optional);

  const inputTypeLabel = inputTypeText
    ? `${totalResponses}/${totalSubmissions} - ${formatMessage(
        inputTypeText
      )} - ${requiredOrOptionalText.toLowerCase()}`
    : '';

  return (
    <Text variant="bodyS" color="textSecondary" mt="12px" mb="12px" {...props}>
      {inputTypeLabel}
    </Text>
  );
};

export default InputType;
