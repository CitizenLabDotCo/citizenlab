import usePhaseAutoTaggings from 'api/phase_auto_tags/usePhaseAutoTaggings';
import usePhaseAutoTags from 'api/phase_auto_tags/usePhaseAutoTags';

/**
 * The names of the auto tags on each of `ideaIds`, by input id: the tags of
 * the phase's main analysis. Only fetched while `enabled`, such as while the
 * Auto tags column shows.
 */
const useAutoTagLabels = (
  phaseId: string,
  ideaIds: string[],
  { enabled = true } = {}
) => {
  const { data: autoTags } = usePhaseAutoTags({ phaseId }, { enabled });
  const taggings = usePhaseAutoTaggings({ phaseId, ideaIds }, { enabled });

  const names = new Map(
    (autoTags?.data ?? []).map((tag) => [tag.id, tag.attributes.name])
  );
  const labels = new Map<string, string[]>();
  taggings.forEach(({ input_id, tag_id }) => {
    const name = names.get(tag_id);
    if (name) labels.set(input_id, [...(labels.get(input_id) ?? []), name]);
  });

  return labels;
};

export default useAutoTagLabels;
