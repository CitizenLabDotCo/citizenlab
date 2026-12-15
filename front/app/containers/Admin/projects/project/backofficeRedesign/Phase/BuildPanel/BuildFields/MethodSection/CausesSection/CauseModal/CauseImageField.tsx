import React from 'react';

import { useController } from 'react-hook-form';

import ImageField from 'containers/Admin/projects/project/backofficeRedesign/_shared/components/images/ImageField';
import { ACCEPTED_IMAGE_TYPES } from 'containers/Admin/projects/project/backofficeRedesign/_shared/components/images/imageUpload';
import volunteeringMessages from 'containers/Admin/projects/project/volunteering/messages';
import { CauseFormValues } from 'containers/Admin/projects/project/volunteering/useCauseForm';

import { useIntl } from 'utils/cl-intl';

const ACCEPTED_TYPES = [...ACCEPTED_IMAGE_TYPES, 'image/gif'];

const CauseImageField = () => {
  const { formatMessage } = useIntl();
  const { field } = useController<CauseFormValues, 'image'>({ name: 'image' });

  return (
    <ImageField
      label={formatMessage(volunteeringMessages.causeImageLabel)}
      image={field.value?.[0]}
      acceptedFileTypes={ACCEPTED_TYPES}
      onChange={(image) => field.onChange(image ? [image] : [])}
    />
  );
};

export default CauseImageField;
