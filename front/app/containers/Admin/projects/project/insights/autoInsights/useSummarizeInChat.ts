import { useState } from 'react';

import { router } from 'routes';

import useAuthUser from 'api/me/useAuthUser';
import useAskPhaseQuestion from 'api/phase_questions/useAskPhaseQuestion';
import { IPhaseData } from 'api/phases/types';

import useLocale from 'hooks/useLocale';

import askAiMessages from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/messages';
import { openChatIn } from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/openChatsStorage';
import useAiPlan from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAiPlan';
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
 * Asks the chat to summarize the ideas behind a finding, then opens that chat
 * in Manage, where the chat lives.
 */
const useSummarizeInChat = (phase: IPhaseData) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const { data: authUser } = useAuthUser();
  const { hasQuestions } = useAiPlan();
  const { termCount } = useInputTermLabels();
  const ask = useAskPhaseQuestion();
  const [lastGroup, setLastGroup] = useState<Group>();
  const projectId = phase.relationships.project.data.id;

  const summarize = (group: Group) => {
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
          if (!chatId) return;

          openChatIn(authUser?.data.id, phase.id, chatId);
          router.navigate({
            to: '/$locale/admin/projects/$projectId/phases/$phaseId/ideas',
            params: { locale, projectId, phaseId: phase.id },
          });
        },
      }
    );
  };

  return {
    summarize: hasQuestions ? summarize : undefined,
    // Why the chat can't summarize, and how to make it possible.
    disabledReason: hasQuestions
      ? undefined
      : formatMessage(askAiMessages.questionsLocked),
    // The group being summarized, until its chat opens.
    pendingKey: ask.isPending ? lastGroup?.key : undefined,
    // Asking failed before the chat could answer: try the same group again.
    retry: ask.isError && lastGroup ? () => summarize(lastGroup) : undefined,
  };
};

export default useSummarizeInChat;
