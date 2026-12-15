import React from 'react';

import { Button, colors, Tooltip } from '@citizenlab/cl2-component-library';

import { LogicConfig, ResultTarget } from 'api/survey_results/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface LogicIconProps {
  logicConfig?: LogicConfig;
  logicFilterId: string | null;
  // Where the jump or next page leads.
  fieldLogic?: ResultTarget;
  // A number question's jump is a rule on its answer, not an option.
  type: 'page' | 'option' | 'rule';
  ml?: string;
}

const TO_PAGE_MESSAGES = {
  page: messages.logicSkipTooltipPage,
  option: messages.logicSkipTooltipOption,
  rule: messages.logicSkipTooltipRule,
};

const TO_END_MESSAGES = {
  page: messages.logicSkipTooltipPageSurveyEnd,
  option: messages.logicSkipTooltipOptionSurveyEnd,
  rule: messages.logicSkipTooltipRuleSurveyEnd,
};

const LogicIcon = ({
  logicConfig,
  logicFilterId,
  fieldLogic,
  type,
  ml = '12px',
}: LogicIconProps) => {
  const { formatMessage } = useIntl();

  if (!logicConfig || !logicFilterId || !fieldLogic) return null;

  const { numQuestionsSkipped } = fieldLogic;
  const tooltipContent =
    'nextPageNumber' in fieldLogic
      ? formatMessage(TO_PAGE_MESSAGES[type], {
          pageNumber: fieldLogic.nextPageNumber,
          numQuestionsSkipped,
        })
      : formatMessage(TO_END_MESSAGES[type], { numQuestionsSkipped });

  return (
    <Tooltip
      maxWidth="250px"
      theme="dark"
      placement="right"
      content={tooltipContent}
    >
      <Button
        p="4px"
        m="0"
        ml={ml}
        icon="logic"
        bgColor={
          logicConfig.filterLogicIds.includes(logicFilterId)
            ? colors.green500
            : colors.white
        }
        iconColor={
          logicConfig.filterLogicIds.includes(logicFilterId)
            ? colors.white
            : colors.coolGrey500
        }
        iconSize="18px"
        processing={logicConfig.isLoading} // TODO: JS - why is this always false?
        onClick={() => {
          logicConfig.toggleLogicIds(logicFilterId);
        }}
      />
    </Tooltip>
  );
};

export default LogicIcon;
