import { useState } from 'react';

import useAskPhaseQuestion from 'api/phase_questions/useAskPhaseQuestion';
import { IPhaseData } from 'api/phases/types';

import askAiMessages from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/messages';
import useInputTermLabels from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useInputTermLabels';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Group {
  // Names the group while it is being summarized.
  key: string;
  finding: string;
  ideaIds: string[];
}

/**
 * Asks a new chat to summarize the ideas behind a finding, then shows that
 * chat beside the dashboard. Without a chat to show it in (no questions in
 * the plan), there is nothing to summarize with.
 */
const useSummarizeInChat = (
  phase: IPhaseData,
  openChat: ((chatId: string) => void) | undefined
) => {
  const { formatMessage } = useIntl();
  const { termCount } = useInputTermLabels();
  const ask = useAskPhaseQuestion();
  const [lastGroup, setLastGroup] = useState<Group>();
  const projectId = phase.relationships.project.data.id;

  const summarize = (show: (chatId: string) => void) => (group: Group) => {
    const { finding, ideaIds } = group;
    setLastGroup(group);
    ask.mutate(
      {
        phaseId: phase.id,
        question: formatMessage(messages.summarizeQuestion, {
          countLabel: termCount(ideaIds.length),
          finding,
        }),
        filters: {
          projects: [projectId],
          phase: phase.id,
          // As Manage lists an ideation phase: with the ideas carried on.
          transitive: true,
          ideas: ideaIds,
        },
      },
      {
        onSuccess: (question) => {
          const chatId = question.data.relationships.chat.data?.id;
          if (chatId) show(chatId);
        },
      }
    );
  };

  return {
    summarize: openChat && summarize(openChat),
    // Why the chat can't summarize, and how to make it possible.
    disabledReason: openChat
      ? undefined
      : formatMessage(askAiMessages.questionsLocked),
    // The group being summarized, until its chat shows.
    pendingKey: ask.isPending ? lastGroup?.key : undefined,
    // Asking failed before the chat could answer: try the same group again.
    retry:
      openChat && ask.isError && lastGroup
        ? () => summarize(openChat)(lastGroup)
        : undefined,
  };
};

export default useSummarizeInChat;
