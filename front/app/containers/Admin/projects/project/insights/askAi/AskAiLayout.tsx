import React, { ReactNode } from 'react';

import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { IPhaseData } from 'api/phases/types';

import AskAiStrip from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/AskAiStrip';
import askAiMessages from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/messages';
import useAiPlan from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAiPlan';
import useAskAi from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAskAi';
import inputManagerMessages from 'containers/Admin/projects/project/backofficeRedesign/InputManager/messages';
import { useParticipationPanel } from 'containers/Admin/projects/project/backofficeRedesign/ParticipationPanelContext';
import ManageLayout from 'containers/Admin/projects/project/backofficeRedesign/Phase/ManageLayout';

import { useIntl } from 'utils/cl-intl';

import { chatScope, hasChat } from './chatScope';
import InsightsChat from './InsightsChat';

interface Props {
  phase: IPhaseData;
  side: ReactNode;
  // The dashboard, given how to show a chat in the panel. Without the chat
  // in the phase's method, there is none.
  children: (openChat: ((chatId: string) => void) | undefined) => ReactNode;
}

// Insights in Manage's frame: the side column, the dashboard and, for the
// methods whose Manage has it, the same Ask AI strip and chat. The chats
// open in a phase are shared with Manage.
const PhaseAskAiLayout = ({ phase, side, children }: Props) => {
  const { formatMessage } = useIntl();
  const askAi = useAskAi(phase.id);
  const aiPlan = useAiPlan();
  const { collapsed: isTimelineFolded } = useParticipationPanel();
  const withChat = hasChat(phase);
  const { data: counts } = useIdeasFilterCounts(chatScope(phase), withChat);
  const total = counts?.data.attributes.total;

  if (!withChat) {
    return <ManageLayout side={side}>{children(undefined)}</ManageLayout>;
  }

  // AI reads the inputs, so it waits for the first one.
  const disabledReason = !aiPlan.hasAnalysis
    ? formatMessage(askAiMessages.analysisLocked)
    : total === 0
    ? formatMessage(inputManagerMessages.availableOnceInputs, {
        inputTerm:
          phase.attributes.participation_method === 'native_survey'
            ? 'response'
            : phase.attributes.input_term,
      })
    : undefined;
  const showsChat = !disabledReason && askAi.state.visibility === 'open';

  return (
    <ManageLayout
      // The timeline opened by hand beside the chat: the actions step aside.
      isSideHidden={showsChat && !isTimelineFolded}
      side={side}
      aside={
        showsChat && (
          <InsightsChat
            phase={phase}
            askAi={askAi}
            canAsk={aiPlan.hasQuestions}
            total={total}
            topicCounts={counts?.data.attributes.input_topic_id}
          />
        )
      }
      asideWidth={askAi.width}
      isAsideExpanded={askAi.state.isExpanded}
      footer={
        <AskAiStrip
          projectId={phase.relationships.project.data.id}
          phaseId={phase.id}
          askAi={askAi}
          canAsk={aiPlan.hasQuestions}
          disabledReason={disabledReason}
          isLocked={!aiPlan.hasAnalysis}
        />
      }
    >
      {children(
        aiPlan.hasQuestions
          ? (chatId) => askAi.dispatch({ type: 'openChat', chatId })
          : undefined
      )}
    </ManageLayout>
  );
};

// Another phase starts again from its own saved chats, as Manage does, so the
// open chat of the phase before is neither shown nor saved as this phase's.
const AskAiLayout = (props: Props) => (
  <PhaseAskAiLayout key={props.phase.id} {...props} />
);

export default AskAiLayout;
