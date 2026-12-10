import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import graphDataUnitKeys from 'api/graph_data_units/keys';
import ideaImagesKeys from 'api/idea_images/keys';
import ideaMarkersKeys from 'api/idea_markers/keys';
import ideaFilterCountsKeys from 'api/ideas_filter_counts/keys';
import meKeys from 'api/me/keys';
import { invalidateProjectPhases } from 'api/phases/invalidateProjectPhases';
import projectsKeys from 'api/projects/keys';
import submissionsCountKeys from 'api/submission_count/keys';
import userIdeaCountKeys from 'api/user_ideas_count/keys';

import fetcher from 'utils/cl-react-query/fetcher';
import { IIdeaSource } from 'utils/ideaSource';

import { storeClaimToken } from '../../utils/claimToken';

import ideasKeys from './keys';
import { IIdea, IIdeaAdd } from './types';

interface AddIdeaParams {
  phaseId: string;
  requestBody: IIdeaAdd;
  // Only the survey form sends one. The back end records no source without it.
  source?: IIdeaSource;
}

const addIdea = async ({ phaseId, requestBody, source }: AddIdeaParams) =>
  fetcher<IIdea>({
    path: `/phases/${phaseId}/inputs`,
    action: 'post',
    body: { idea: requestBody, source },
  });

const useAddIdea = () => {
  const queryClient = useQueryClient();
  return useMutation<IIdea, CLErrors, AddIdeaParams>({
    mutationFn: addIdea,
    onSuccess: (idea) => {
      const { claim_token, claim_token_expires_at } = idea.data.attributes;

      if (claim_token && claim_token_expires_at) {
        storeClaimToken(claim_token, claim_token_expires_at);
      }

      queryClient.invalidateQueries({ queryKey: ideasKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ideaMarkersKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.all() });
      queryClient.invalidateQueries({ queryKey: ideaFilterCountsKeys.items() });
      queryClient.invalidateQueries({ queryKey: userIdeaCountKeys.items() });
      queryClient.invalidateQueries({
        queryKey: ideaImagesKeys.list({ ideaId: idea.data.id }),
      });
      queryClient.invalidateQueries({
        queryKey: ideaImagesKeys.items(),
      });
      queryClient.invalidateQueries({
        queryKey: submissionsCountKeys.items(),
      });
      queryClient.invalidateQueries({
        queryKey: meKeys.all(),
      });

      // TODO: Fix this the next time the file is edited.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      const projectId = idea.data.relationships?.project.data.id;

      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: projectsKeys.item({ id: projectId }),
        });

        if (idea.data.attributes.publication_status === 'published') {
          invalidateProjectPhases(queryClient, projectId);
        }
      }

      // Refresh the input status and email deliveries cards (adding or changing
      // an input can send automated emails).
      // These keys match the queries whatever their props.
      queryClient.invalidateQueries({
        queryKey: graphDataUnitKeys.item({
          resolved_name: 'InputStatusWidget',
          props: {},
        }),
      });
      queryClient.invalidateQueries({
        queryKey: graphDataUnitKeys.item({
          resolved_name: 'EmailDeliveriesWidget',
          props: {},
        }),
      });
    },
  });
};

export default useAddIdea;
