import React, { useState } from 'react';

import {
  Box,
  colors,
  Icon,
  IOption,
  Select,
  Text,
} from '@citizenlab/cl2-component-library';
import { useFormContext } from 'react-hook-form';

import { LogicType, QuestionRuleType } from 'api/custom_fields/types';

import { useBuilderFields } from 'components/FormBuilder/edit/BuilderFieldsContext';
import { BuilderField } from 'components/FormBuilder/edit/state';
import ButtonWithLink from 'components/UI/ButtonWithLink';
import ErrorComponent from 'components/UI/Error';

import { useIntl, FormattedMessage } from 'utils/cl-intl';
import { isRuleValid } from 'utils/yup/validateLogic';

import messages from '../../messages';

import usePages from './usePages';

type QuestionRuleInputProps = {
  field: BuilderField;
  validationError: string | undefined;
  answer: { key: string | number | undefined; label: string | undefined };
};

export const QuestionRuleInput = ({
  field,
  answer,
  validationError,
}: QuestionRuleInputProps) => {
  const fieldId = field.temp_id || field.id;
  const pages = usePages(field);
  const { formatMessage } = useIntl();
  const { setValue, watch, trigger } = useFormContext();
  const logic: LogicType = watch('logic') ?? {};
  const rules: QuestionRuleType[] = logic.rules ?? [];
  const fields = useBuilderFields();
  const rule = rules.find((rule) => rule.if === answer.key);
  const selectedPage = rule?.goto_page_id;
  const ruleIsInvalid = rule ? !isRuleValid(rule, fieldId, fields) : false;
  const [showRuleInput, setShowRuleInput] = useState(!!rule);

  const setRules = (newRules: QuestionRuleType[]) => {
    setValue('logic', { ...logic, rules: newRules }, { shouldDirty: true });
    trigger();
  };

  const otherRules = () => rules.filter((rule) => rule.if !== answer.key);

  const onSelectionChange = (page: IOption) => {
    if (answer.key === undefined || answer.key === '') return;
    setRules([
      ...otherRules(),
      { if: answer.key, goto_page_id: page.value.toString() },
    ]);
  };

  const removeRuleForAnswer = () => {
    setRules(otherRules());
  };

  const isCatchAllLogicRule =
    answer.key &&
    ['any_other_answer', 'no_answer'].includes(answer.key.toString());

  const ruleForAnswerLabel = ['multiselect', 'multiselect_image'].includes(
    field.input_type
  )
    ? formatMessage(messages.ruleForAnswerLabelMultiselect)
    : formatMessage(messages.ruleForAnswerLabel);

  return (
    <>
      <Box
        mb="0px"
        display="flex"
        borderTop={`1px solid ${colors.divider}`}
        py="8px"
      >
        {isCatchAllLogicRule ? (
          <Box width="305px" flexGrow={0} flexShrink={0} flexWrap="wrap">
            <Text color={'coolGrey600'} fontSize="s" fontStyle="italic">
              {answer.label}
            </Text>
          </Box>
        ) : (
          <>
            <Box width="90px" flexGrow={0} flexShrink={0} flexWrap="wrap">
              <Text color={'coolGrey600'} fontSize="s">
                {ruleForAnswerLabel}
              </Text>
            </Box>
            <Box width="215px" flexGrow={0} flexShrink={0} flexWrap="wrap">
              <Text fontSize="s" fontWeight="bold">
                {answer.label}
              </Text>
            </Box>
          </>
        )}
        {!showRuleInput && (
          <Box ml="auto" width="30px" mt="12px" flexGrow={0} flexShrink={0}>
            <ButtonWithLink
              onClick={() => {
                setShowRuleInput(true);
              }}
              buttonStyle="text"
              margin="0px"
              padding="0px"
              data-cy="e2e-add-rule-button"
            >
              <Icon
                width="24px"
                fill={`${colors.coolGrey600}`}
                name="plus-circle"
              />
            </ButtonWithLink>
          </Box>
        )}
      </Box>
      {showRuleInput && (
        <Box
          mb={validationError && ruleIsInvalid ? '8px' : '24px'}
          display="flex"
        >
          <Box
            flexGrow={0}
            flexShrink={0}
            width="320px"
            data-cy="e2e-rule-input-select"
          >
            <Select
              value={selectedPage}
              options={pages}
              label={
                <Text mb="0px" margin="0px" color="coolGrey600" fontSize="s">
                  <FormattedMessage {...messages.goToPageInputLabel} />
                </Text>
              }
              onChange={onSelectionChange}
            />
          </Box>
          <Box ml="auto" flexGrow={0} flexShrink={0}>
            <ButtonWithLink
              onClick={() => {
                setShowRuleInput(false);
                removeRuleForAnswer();
              }}
              mt="36px"
              buttonStyle="text"
              margin="0px"
              padding="0px"
            >
              <Icon width="24px" fill={`${colors.coolGrey600}`} name="delete" />
            </ButtonWithLink>
          </Box>
        </Box>
      )}
      {validationError && ruleIsInvalid && (
        <Box mb="12px" data-cy="e2e-rule-input-error">
          <ErrorComponent
            marginTop="8px"
            marginBottom="8px"
            text={validationError}
            scrollIntoView={false}
          />
        </Box>
      )}
    </>
  );
};
