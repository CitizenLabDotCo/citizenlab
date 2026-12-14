import { IIdeaQueryParameters } from 'api/ideas/types';
import { IIdeasFilterCounts } from 'api/ideas_filter_counts/types';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';

import { UNASSIGNED } from 'components/admin/PostManager/useAssigneeOptions';

type Scope = Pick<IIdeaQueryParameters, 'projects' | 'phase' | 'transitive'>;

const combine = (
  counts: IIdeasFilterCounts | undefined,
  awaiting: IIdeasFilterCounts | undefined,
  replied: IIdeasFilterCounts | undefined,
  warnings: IIdeasFilterCounts | undefined,
  imported: IIdeasFilterCounts | undefined
) => {
  if (!counts || !awaiting || !replied || !imported) return undefined;

  const { total, idea_status_id, input_topic_id, assignee_id } =
    counts.data.attributes;
  const byAssignee = assignee_id && {
    ...assignee_id,
    [UNASSIGNED]: total - Object.values(assignee_id).reduce((a, b) => a + b, 0),
  };

  return {
    total,
    byStatus: idea_status_id,
    byTopic: input_topic_id,
    byAssignee,
    awaiting: awaiting.data.attributes.total,
    contentWarnings: warnings?.data.attributes.total,
    replied: replied.data.attributes.total,
    imported: imported.data.attributes.total,
    online: total - imported.data.attributes.total,
  };
};

const usePhaseCounts = (scope: Scope) => {
  const all = useIdeasFilterCounts(scope);
  const awaiting = useIdeasFilterCounts({ ...scope, feedback_needed: true });
  const replied = useIdeasFilterCounts({ ...scope, official_feedback: true });
  const warnings = useIdeasFilterCounts({ ...scope, content_warnings: true });
  const imported = useIdeasFilterCounts({ ...scope, imported: true });

  // The warnings count is optional; the others are all needed. Failed until
  // a retry is under way, so the retry shows as loading.
  const needed = [all, awaiting, replied, imported];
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
      imported.data
    ),
    failed,
    retry,
  };
};

export type PhaseCounts = NonNullable<ReturnType<typeof combine>>;

export default usePhaseCounts;
