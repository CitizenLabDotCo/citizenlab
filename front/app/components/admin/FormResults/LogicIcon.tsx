import React from 'react';

import { Button, colors, Tooltip } from '@citizenlab/cl2-component-library';

import { LogicConfig, ResultTarget } from 'api/survey_results/types';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface LogicIconProps {
  logicConfig?: LogicConfig;
  logicFilterId: string | null;
  // Where the jump or next page leads.
  fieldLogic?: Omit<ResultTarget, 'goto'>;
  // A number question's jump is a rule on its answer, not an option.
  type: 'page' | 'option' | 'rule';
  ml?: string;
}

const LogicIcon = ({
  logicConfig,
  logicFilterId,
  fieldLogic,
  type,
  ml = '12px',
}: LogicIconProps) => {
  const { formatMessage } = useIntl();

  if (!logicConfig || !logicFilterId || !fieldLogic?.nextPageNumber) {
    return null;
  }

  // Note: 999 is a special number used for the survey end
  const toEnd = fieldLogic.nextPageNumber === 999;
  const tooltipMessages = {
    page: toEnd
      ? messages.logicSkipTooltipPageSurveyEnd
      : messages.logicSkipTooltipPage,
    option: toEnd
      ? messages.logicSkipTooltipOptionSurveyEnd
      : messages.logicSkipTooltipOption,
    rule: toEnd
      ? messages.logicSkipTooltipRuleSurveyEnd
      : messages.logicSkipTooltipRule,
  };
  const tooltipContent = formatMessage(tooltipMessages[type], {
    pageNumber: fieldLogic.nextPageNumber,
    numQuestionsSkipped: fieldLogic.numQuestionsSkipped || 0,
  });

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
