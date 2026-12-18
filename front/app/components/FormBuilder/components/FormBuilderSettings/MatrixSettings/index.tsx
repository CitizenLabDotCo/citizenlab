import React from 'react';

import { Title, Box } from '@citizenlab/cl2-component-library';
import { SupportedLocale } from 'typings';

import {
  IFlatCustomField,
  IMatrixStatementsType,
} from 'api/custom_fields/types';

import {
  scaleValueAboveInLogic,
  statementInLogic,
} from 'components/FormBuilder/edit/logic';

import { useIntl } from 'utils/cl-intl';

import ConfigOptionsWithLocaleSwitcher from '../ConfigOptionsWithLocaleSwitcher';
import { FieldEditor } from '../fieldEditor';
import LinearAndRatingSettings from '../LinearAndRatingSettings';

import messages from './messages';

type Props = {
  editor: FieldEditor;
  // All of the builder's fields, to tell whether rules use a statement or
  // a scale answer.
  fields: IFlatCustomField[];
  locales: SupportedLocale[];
  platformLocale: SupportedLocale;
};

const MatrixSettings = ({ editor, locales, platformLocale, fields }: Props) => {
  const { formatMessage } = useIntl();
  const { field, update, touch, error } = editor;

  return (
    <Box mb="12px">
      <Title mt="40px" color="coolGrey600" variant="h4">
        {formatMessage(messages.columns)}
      </Title>
      <LinearAndRatingSettings
        editor={editor}
        isAboveInLogic={(maximum) =>
          scaleValueAboveInLogic(fields, field.id, maximum)
        }
        platformLocale={platformLocale}
        locales={locales}
      />

      <Title mt="40px" color="coolGrey600" variant="h4">
        {formatMessage(messages.rows)}
      </Title>
      <ConfigOptionsWithLocaleSwitcher
        options={field.matrix_statements ?? []}
        onChange={(updateStatements) =>
          update((field) => ({
            // Statements added in the builder only get their id and key when
            // saved; the type only describes saved ones.
            matrix_statements: updateStatements(
              field.matrix_statements ?? []
            ) as IMatrixStatementsType[],
          }))
        }
        onBlur={() => touch('matrix_statements')}
        error={error('matrix_statements')}
        locales={locales}
        platformLocale={platformLocale}
        inputType={field.input_type}
        listType="statement"
        isInLogic={(id) => statementInLogic(fields, field.id, id)}
      />
    </Box>
  );
};

export default MatrixSettings;
