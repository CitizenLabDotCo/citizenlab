import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import ideasKeys from 'api/ideas/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';

import fetcher from 'utils/cl-react-query/fetcher';

import inputTopicsKeys from './keys';
import { IInputTopic } from './types';

type MergeInputTopicParams = {
  projectId: string;
  id: string;
  // The tag of the same project that keeps the taggings.
  intoId: string;
};

const mergeInputTopic = ({ id, intoId }: MergeInputTopicParams) =>
  fetcher<IInputTopic>({
    path: `/input_topics/${id}/merge`,
    action: 'post',
    body: { input_topic: { into_id: intoId } },
  });

// Moves a tag's taggings onto another tag, keeping who set them, and deletes
// the tag.
const useMergeInputTopic = () => {
  const queryClient = useQueryClient();

  return useMutation<IInputTopic, CLErrors, MergeInputTopicParams>({
    mutationFn: mergeInputTopic,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: inputTopicsKeys.list({ projectId: variables.projectId }),
      });
      queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ideasKeys.items() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
    },
  });
};

export default useMergeInputTopic;
