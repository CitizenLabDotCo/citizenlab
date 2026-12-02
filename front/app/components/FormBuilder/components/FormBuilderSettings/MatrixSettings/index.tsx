import React from 'react';

import { Title, Box } from '@citizenlab/cl2-component-library';
import { SupportedLocale } from 'typings';

import { IFlatCustomField } from 'api/custom_fields/types';

import { useIntl } from 'utils/cl-intl';

import ConfigOptionsWithLocaleSwitcher from '../ConfigOptionsWithLocaleSwitcher';
import LinearAndRatingSettings from '../LinearAndRatingSettings';

import messages from './messages';

type Props = {
  field: IFlatCustomField;
  locales: SupportedLocale[];
  platformLocale: SupportedLocale;
};

const MatrixSettings = ({ field, locales, platformLocale }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <Box mb="12px">
      <Title mt="40px" color="coolGrey600" variant="h4">
        {formatMessage(messages.columns)}
      </Title>
      <LinearAndRatingSettings
        platformLocale={platformLocale}
        maximumName={'maximum'}
        locales={locales}
        inputType={'matrix_linear_scale'}
      />

      <Title mt="40px" color="coolGrey600" variant="h4">
        {formatMessage(messages.rows)}
      </Title>
      <ConfigOptionsWithLocaleSwitcher
        name={'matrix_statements'}
        locales={locales}
        platformLocale={platformLocale}
        inputType={field.input_type}
        listType="statement"
      />
    </Box>
  );
};

export default MatrixSettings;
