import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrorsWrapper } from 'typings';

import { IIdeaQueryParameters } from 'api/ideas/types';
import phaseChatsKeys from 'api/phase_chats/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import phaseQuestionsKeys from './keys';
import { IPhaseQuestion } from './types';

interface AskPhaseQuestion {
  phaseId: string;
  question: string;
  // Left out, the question starts a chat.
  chatId?: string;
  // The parameters the inputs are listed with, so AI reads the same inputs.
  // Left out in a chat, AI reads the inputs of the chat's last question.
  filters?: IIdeaQueryParameters<string | string[]>;
  // Uploaded files to send with the question (see useAddPhaseQuestionFile).
  fileIds?: string[];
}

const askPhaseQuestion = ({
  phaseId,
  question,
  chatId,
  filters,
  fileIds,
}: AskPhaseQuestion) =>
  fetcher<IPhaseQuestion>({
    path: `/phases/${phaseId}/questions`,
    action: 'post',
    body: { question, chat_id: chatId, filters, file_ids: fileIds },
  });

/** Asks AI a question about the listed inputs, in a chat. */
const useAskPhaseQuestion = () => {
  const queryClient = useQueryClient();

  return useMutation<IPhaseQuestion, CLErrorsWrapper, AskPhaseQuestion>({
    mutationFn: askPhaseQuestion,
    onSuccess: (question, { phaseId }) => {
      const chatId = question.data.relationships.chat.data?.id;
      return Promise.all([
        chatId &&
          queryClient.invalidateQueries({
            queryKey: phaseQuestionsKeys.list({ phaseId, chatId }),
          }),
        queryClient.invalidateQueries({
          queryKey: phaseChatsKeys.list({ phaseId }),
        }),
      ]);
    },
  });
};

export default useAskPhaseQuestion;
