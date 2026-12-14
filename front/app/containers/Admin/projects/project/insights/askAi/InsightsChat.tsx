import React from 'react';

import { IPhaseData } from 'api/phases/types';

import useLocalize from 'hooks/useLocalize';

import AskAiPanel from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/AskAiPanel';
import CitedIdea from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/CitedIdea';
import { AskAi } from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAskAi';
import useTopTag from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useTopTag';
import useInputTermLabels from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useInputTermLabels';
import { ALL_PHASES } from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useManagerParams';
import useListInsightsNavigation from 'containers/Admin/projects/project/backofficeRedesign/ListInsights/useListInsightsNavigation';
import surveyMessages from 'containers/Admin/projects/project/backofficeRedesign/SurveyResponseManager/messages';

import { useIntl } from 'utils/cl-intl';

import { chatScope } from './chatScope';
import CitedSurveyResponse from './CitedSurveyResponse';

interface Props {
  phase: IPhaseData;
  askAi: AskAi;
  // False when the plan has AI analysis but not questions.
  canAsk: boolean;
  // The phase's inputs, and how many each project tag has.
  total: number | undefined;
  topicCounts: Record<string, number> | undefined;
}

// Manage's chat, beside the dashboard. It reads every input of the phase;
// an input it cites opens in Manage's panel.
const InsightsChat = ({ phase, askAi, canAsk, total, topicCounts }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { termCount } = useInputTermLabels();
  const { showInList } = useListInsightsNavigation(phase);
  const projectId = phase.relationships.project.data.id;
  const method = phase.attributes.participation_method;
  const isSurvey = method === 'native_survey';
  const topTag = useTopTag(projectId, isSurvey ? undefined : topicCounts);
  const scope = chatScope(phase);

  return (
    <AskAiPanel
      phaseId={phase.id}
      phaseTitle={localize(phase.attributes.title_multiloc)}
      askAi={askAi}
      scopeSources={{ listFilters: scope, allFilters: scope, selectedIds: [] }}
      listedCount={total}
      allCount={total}
      isFiltered={false}
      countLabel={
        isSurvey
          ? (count) => formatMessage(surveyMessages.responseCount, { count })
          : termCount
      }
      inputTerm={isSurvey ? 'response' : phase.attributes.input_term}
      canAsk={canAsk}
      topTag={topTag}
      renderInput={(inputId, quote) =>
        isSurvey ? (
          <CitedSurveyResponse responseId={inputId} phase={phase} />
        ) : (
          <CitedIdea
            ideaId={inputId}
            projectId={projectId}
            phaseId={phase.id}
            type={method === 'proposals' ? 'ProjectProposals' : 'ProjectIdeas'}
            quote={quote}
          />
        )
      }
      onManageInput={(inputId) => showInList?.({ selected_idea_id: inputId })}
      onShowInputs={(inputIds) =>
        showInList?.({ ids: inputIds.join(','), phase: ALL_PHASES })
      }
    />
  );
};

export default InsightsChat;
