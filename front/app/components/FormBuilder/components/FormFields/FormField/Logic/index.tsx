import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import {
  ICustomFieldSettingsTab,
  IFlatCustomField,
} from 'api/custom_fields/types';

import useLocale from 'hooks/useLocale';

import {
  ANY_OTHER_ANSWER,
  NO_ANSWER,
  RuleAnswer,
  pageNext,
  questionRules,
} from 'components/FormBuilder/edit/logic';
import { findNextPageAfterCurrentPage } from 'components/FormBuilder/utils';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';
import { isPageRuleValid, isRuleValid } from 'utils/yup/validateLogic';

import messages from '../../../messages';

import { PageRuleDisplay } from './PageRuleDisplay';
import { QuestionRuleDisplay } from './QuestionRuleDisplay';
import {
  getLinearOrRatingOptions,
  getTitleFromAnswerId,
  getTitleFromPageId,
} from './utils';

interface Props {
  field: IFlatCustomField;
  fieldNumbers: Record<string, number>;
  formCustomFields: IFlatCustomField[];
  formEndPageLogicOption?: MessageDescriptor;
  handleOpenSettings: (defaultTab: ICustomFieldSettingsTab) => void;
}

const Logic = ({
  field,
  fieldNumbers,
  formCustomFields,
  handleOpenSettings,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const pageTitle = (pageId: string | undefined) =>
    getTitleFromPageId({
      pageId,
      fieldNumbers,
      formCustomFields,
      pageMessage: formatMessage(messages.page),
      lastPageMessage: formatMessage(messages.lastPage),
      pageNotInFormMessage: formatMessage(messages.pageNotInForm),
    });

  const rules = questionRules(formCustomFields, field.id);
  const ruleFor = (answer: RuleAnswer) =>
    rules.find((rule) => rule.if === answer);

  const catchAllTypes: RuleAnswer[] = field.required
    ? [ANY_OTHER_ANSWER]
    : [ANY_OTHER_ANSWER, NO_ANSWER];
  const catchAllLogicRules = catchAllTypes.flatMap((answer) => {
    const rule = ruleFor(answer);
    return rule ? [rule] : [];
  });
  const catchAllLogicMessages = {
    [ANY_OTHER_ANSWER]: formatMessage(messages.logicAnyOtherAnswer),
    [NO_ANSWER]: formatMessage(messages.logicNoAnswer),
  };
  const nextPage = pageNext(formCustomFields, field);

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="stretch"
      pb="12px"
      mt="-8px"
    >
      {['select', 'multiselect', 'multiselect_image'].includes(
        field.input_type
      ) &&
        field.options &&
        field.options.map((option) => {
          const optionRule = option.id ? ruleFor(option.id) : undefined;
          const key = `${field.id}_${option.id}`;

          return (
            <QuestionRuleDisplay
              key={key}
              isRuleValid={isRuleValid(optionRule, field.id, formCustomFields)}
              answerTitle={getTitleFromAnswerId(field, optionRule?.if, locale)}
              targetPage={pageTitle(optionRule?.goto)}
              handleOpenSettings={handleOpenSettings}
            />
          );
        })}

      {['linear_scale', 'rating', 'sentiment_linear_scale'].includes(
        field.input_type
      ) &&
        field.maximum &&
        getLinearOrRatingOptions(field.maximum).map((option) => {
          const linearScaleRule = ruleFor(option.key);
          const key = `${field.id}_${option.key}`;

          return (
            <QuestionRuleDisplay
              key={key}
              isRuleValid={isRuleValid(
                linearScaleRule,
                field.id,
                formCustomFields
              )}
              answerTitle={getTitleFromAnswerId(
                field,
                linearScaleRule?.if,
                locale
              )}
              targetPage={pageTitle(linearScaleRule?.goto)}
              handleOpenSettings={handleOpenSettings}
            />
          );
        })}
      {field.input_type === 'page' && field.key !== 'form_end' && (
        <PageRuleDisplay
          isRuleValid={isPageRuleValid(formCustomFields, field.id, nextPage)}
          targetPage={pageTitle(
            nextPage || findNextPageAfterCurrentPage(formCustomFields, field.id)
          )}
          isDefaultPage={!nextPage}
          handleOpenSettings={handleOpenSettings}
        />
      )}
      {catchAllLogicRules.map((rule) => {
        const key = `${field.id}_${rule.if}`;
        return (
          <QuestionRuleDisplay
            key={key}
            isRuleValid={isRuleValid(rule, field.id, formCustomFields)}
            answerTitle={catchAllLogicMessages[rule.if.toString()]}
            targetPage={pageTitle(rule.goto)}
            handleOpenSettings={handleOpenSettings}
          />
        );
      })}
    </Box>
  );
};

export default Logic;
