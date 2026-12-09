import React from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';

import { LogicType, IFlatCustomField } from 'api/custom_fields/types';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocale from 'hooks/useLocale';
import useLocalize from 'hooks/useLocalize';

import { scalePointLabel } from 'components/FormBuilder/displayConditions';
import {
  ANY_OTHER_ANSWER,
  NO_ANSWER,
  QuestionRule,
  questionRules,
  setQuestionRules,
} from 'components/FormBuilder/edit/logic';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';
import Warning from 'components/UI/Warning';

import { useIntl, FormattedMessage } from 'utils/cl-intl';
import { isNilOrError } from 'utils/helperUtils';

import messages from '../../messages';
import { FieldEditor } from '../fieldEditor';

import DisplayConditionInput from './DisplayConditionInput';
import { PageRuleInput } from './PageRuleInput';
import { Answer, QuestionRuleInput } from './QuestionRuleInput';
import { supportsJumps } from './supportsJumps';

type LogicSettingsProps = {
  editor: FieldEditor;
  fields: IFlatCustomField[];
  onFieldsChange: (
    update: (fields: IFlatCustomField[]) => IFlatCustomField[]
  ) => void;
  builderConfig: ResolvedFormBuilderConfig | undefined;
};

const LogicSettings = ({
  editor,
  fields,
  onFieldsChange,
  builderConfig,
}: LogicSettingsProps) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const localize = useLocalize();
  const { field } = editor;
  const selectOptions = field.options;
  const linearScaleMaximum = field.maximum ?? 0;
  const fieldRequired = field.required;
  const validationError = editor.error('logic')?.message;
  const onLogicChange = (logic: LogicType) => {
    editor.update({ logic });
    editor.touch('logic');
  };
  const rules = questionRules(fields, field.id);
  const onRulesChange = (rules: QuestionRule[]) => {
    onFieldsChange((fields) => setQuestionRules(fields, field.id, rules));
    editor.touch('logic');
  };

  const displayConditionsEnabled = useFeatureFlag({
    name: 'advanced_survey_logic',
  });
  const jumps = supportsJumps(field, fields, {
    advancedLogic: displayConditionsEnabled,
  });

  // For Select Field
  let answers: Answer[] | undefined =
    jumps && selectOptions
      ? selectOptions.flatMap((option) => {
          const key = option.id;
          const label = option.title_multiloc[locale]?.toString();
          return key && label ? [{ key, label }] : [];
        })
      : undefined;
  // For scale fields
  if (
    jumps &&
    ['linear_scale', 'rating', 'sentiment_linear_scale'].includes(
      field.input_type
    )
  ) {
    const linearScaleOptionArray = Array.from(
      { length: linearScaleMaximum },
      (_, i) => i + 1
    );
    answers = linearScaleOptionArray.map((option) => ({
      key: option,
      label: localize(scalePointLabel(field, option)) || option.toString(),
    }));
  }

  // Add options for 'any_other_answer' and 'no_answer'
  if (answers) {
    answers.push({
      key: ANY_OTHER_ANSWER,
      label: formatMessage(messages.logicPanelAnyOtherAnswer),
    });
    if (!fieldRequired) {
      answers.push({
        key: NO_ANSWER,
        label: formatMessage(messages.logicPanelNoAnswer),
      });
    }
  }

  return (
    <>
      {displayConditionsEnabled && builderConfig?.isLogicEnabled && (
        <DisplayConditionInput
          field={field}
          fields={fields}
          onLogicChange={onLogicChange}
          validationError={validationError}
        />
      )}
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
          {['multiselect', 'multiselect_image'].includes(field.input_type) &&
            answers && (
              <Box mb="24px">
                {builderConfig &&
                  !isNilOrError(builderConfig.supportArticleLink) && (
                    <Warning>
                      <FormattedMessage
                        {...messages.multipleChoiceHelperText}
                      />
                    </Warning>
                  )}
              </Box>
            )}
          {answers &&
            answers.map((answer) => (
              <Box key={answer.key}>
                <QuestionRuleInput
                  field={field}
                  fields={fields}
                  rules={rules}
                  onRulesChange={onRulesChange}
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
