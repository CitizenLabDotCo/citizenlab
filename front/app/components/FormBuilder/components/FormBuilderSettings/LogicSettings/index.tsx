import React from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';

import { LogicType } from 'api/custom_fields/types';

import useLocale from 'hooks/useLocale';

import { BuilderField } from 'components/FormBuilder/edit/state';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';
import Warning from 'components/UI/Warning';

import { useIntl, FormattedMessage } from 'utils/cl-intl';
import { isNilOrError } from 'utils/helperUtils';

import messages from '../../messages';
import { FieldEditor } from '../fieldEditor';

import { PageRuleInput } from './PageRuleInput';
import { QuestionRuleInput } from './QuestionRuleInput';

type LogicSettingsProps = {
  editor: FieldEditor;
  fields: BuilderField[];
  builderConfig: ResolvedFormBuilderConfig | undefined;
};

export type AnswersType =
  | {
      // Undefined for an option that was neither saved nor edited yet.
      key: string | number | undefined;
      label: string | undefined;
    }[]
  | undefined;

const LogicSettings = ({
  editor,
  fields,
  builderConfig,
}: LogicSettingsProps) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const { field } = editor;
  const selectOptions = field.options;
  const linearScaleMaximum = field.maximum ?? 0;
  const fieldRequired = field.required;
  const validationError = editor.error('logic')?.message;
  const onLogicChange = (logic: LogicType) => {
    editor.update({ logic });
    editor.touch('logic');
  };

  // For Select Field
  let answers: AnswersType = selectOptions
    ? selectOptions
        .filter((selectOption) =>
          selectOption.title_multiloc[locale]?.toString()
        )
        .map((option) => ({
          key: option.id || option.temp_id,
          label: option.title_multiloc[locale]?.toString(),
        }))
    : undefined;
  // For Linear Scale and Rating Fields
  if (['linear_scale', 'rating'].includes(field.input_type)) {
    const linearScaleOptionArray = Array.from(
      { length: linearScaleMaximum },
      (_, i) => i + 1
    );
    answers = linearScaleOptionArray.map((option) => ({
      key: option,
      label: option.toString(),
    }));
  }

  // Add options for 'any_other_answer' and 'no_answer'
  if (answers) {
    answers.push({
      key: 'any_other_answer',
      label: formatMessage(messages.logicPanelAnyOtherAnswer),
    });
    if (!fieldRequired) {
      answers.push({
        key: 'no_answer',
        label: formatMessage(messages.logicPanelNoAnswer),
      });
    }
  }

  return (
    <>
      {field.input_type === 'page' ? (
        <>
          <Box mb="24px">
            {builderConfig &&
              !isNilOrError(builderConfig.supportArticleLink) && (
                <Warning>
                  <FormattedMessage
                    {...(builderConfig.pagesLogicHelperText ||
                      messages.pagesLogicHelperText)}
                    values={{
                      supportPageLink: (
                        <a
                          href={formatMessage(builderConfig.supportArticleLink)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FormattedMessage
                            {...messages.supportArticleLinkText}
                          />
                        </a>
                      ),
                    }}
                  />
                </Warning>
              )}
          </Box>
          <PageRuleInput
            field={field}
            fields={fields}
            onLogicChange={onLogicChange}
            validationError={validationError}
          />
        </>
      ) : (
        <>
          {['multiselect', 'multiselect_image'].includes(field.input_type) && (
            <Box mb="24px">
              {builderConfig &&
                !isNilOrError(builderConfig.supportArticleLink) && (
                  <Warning>
                    <FormattedMessage {...messages.multipleChoiceHelperText} />
                  </Warning>
                )}
            </Box>
          )}
          {answers &&
            answers.map((answer, i) => (
              // Options get their id or temp_id only once saved or edited.
              <Box key={`${i}-${answer.key}`}>
                <QuestionRuleInput
                  field={field}
                  fields={fields}
                  onLogicChange={onLogicChange}
                  validationError={validationError}
                  answer={answer}
                />
              </Box>
            ))}
        </>
      )}
      <Box borderTop={`1px solid ${colors.divider}`} py="24px" />
    </>
  );
};

export default LogicSettings;
