import { IIdeaQueryParameters } from 'api/ideas/types';
import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';

import { UNASSIGNED } from 'components/admin/PostManager/useAssigneeOptions';

import { recentSince } from './recent';

type Scope = Pick<IIdeaQueryParameters, 'projects' | 'phase' | 'transitive'>;

const combine = (
  counts: IIdeasFilterCounts | undefined,
  awaiting: IIdeasFilterCounts | undefined,
  replied: IIdeasFilterCounts | undefined,
  warnings: IIdeasFilterCounts | undefined,
  newInputs: IIdeasFilterCounts | undefined,
  commented: IIdeasFilterCounts | undefined
) => {
  if (!counts || !awaiting || !replied) return undefined;

  const {
    total,
    idea_status_id,
    input_topic_id,
    input_topic_id_by_people,
    input_topic_id_by_ai,
    assignee_id,
    channel,
    likely_spam,
    sentiment,
    language,
    controversial,
  } = counts.data.attributes;
  const byAssignee = assignee_id && {
    ...assignee_id,
    [UNASSIGNED]: total - Object.values(assignee_id).reduce((a, b) => a + b, 0),
  };

  return {
    total,
    byStatus: idea_status_id,
    byTopic: input_topic_id,
    byTopicSource: input_topic_id_by_people && {
      people: input_topic_id_by_people,
      ai: input_topic_id_by_ai ?? {},
    },
    byAssignee,
    byChannel: channel,
    aiAttributes: sentiment && { sentiment, language, controversial },
    awaiting: awaiting.data.attributes.total,
    contentWarnings: warnings?.data.attributes.total,
    likelySpam: likely_spam,
    replied: replied.data.attributes.total,
    newInputs: newInputs?.data.attributes.total,
    newComments: commented?.data.attributes.new_comments,
  };
};

const usePhaseCounts = (scope: Scope) => {
  const all = useIdeasFilterCounts(scope);
  const awaiting = useIdeasFilterCounts({ ...scope, feedback_needed: true });
  const replied = useIdeasFilterCounts({ ...scope, official_feedback: true });
  const warnings = useIdeasFilterCounts({ ...scope, content_warnings: true });
  const newInputs = useIdeasFilterCounts({
    ...scope,
    published_after: recentSince(),
  });
  const commented = useIdeasFilterCounts({
    ...scope,
    commented_after: recentSince(),
  });

  // The warnings, new inputs and new comments counts are optional; the others
  // are all needed. Failed until a retry is under way, so the retry shows as
  // loading.
  const needed = [all, awaiting, replied];
  const failed = needed.some((query) => query.isError && !query.isFetching);
  const retry = () => {
    needed.forEach((query) => {
      if (query.isError) query.refetch();
    });
  };

  return {
    counts: combine(
      all.data,
      awaiting.data,
      replied.data,
      warnings.data,
      newInputs.data,
      commented.data
    ),
    failed,
    retry,
  };
};

export type PhaseCounts = NonNullable<ReturnType<typeof combine>>;

export default usePhaseCounts;
