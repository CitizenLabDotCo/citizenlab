import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import fetcher from 'utils/cl-react-query/fetcher';

import ideaAnswersKeys from './keys';
import { IAnswerEdits, IdeaAnswersKeys } from './types';

const fetchIdeaAnswerEdits = ({ ideaId }: { ideaId: string }) =>
  fetcher<IAnswerEdits>({
    path: `/ideas/${ideaId}/answers/edits`,
    action: 'get',
  });

/** The changes managers made to a survey response's answers, newest first. */
const useIdeaAnswerEdits = ({
  ideaId,
  enabled = true,
}: {
  ideaId: string;
  enabled?: boolean;
}) => {
  return useQuery<IAnswerEdits, CLErrors, IAnswerEdits, IdeaAnswersKeys>({
    queryKey: ideaAnswersKeys.list({ ideaId }),
    queryFn: () => fetchIdeaAnswerEdits({ ideaId }),
    enabled,
  });
};

export default useIdeaAnswerEdits;
