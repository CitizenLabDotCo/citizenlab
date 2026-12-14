export type AutoTagsFilterBlock = 'locked' | 'beforeRun';

interface Props {
  // The phase's auto tags; undefined while they load.
  autoTagIds: string[] | undefined;
  selected: string[];
  // The plan lacks Auto-tag.
  isLocked: boolean;
}

/**
 * Why the Auto tags filter is greyed out, if it is: only once the phase's
 * auto tags have loaded and there are none, and never while auto tags are
 * picked, so they can still be unticked.
 */
const autoTagsFilterBlock = ({
  autoTagIds,
  selected,
  isLocked,
}: Props): AutoTagsFilterBlock | undefined => {
  if (!autoTagIds || autoTagIds.length > 0 || selected.length > 0) {
    return undefined;
  }
  return isLocked ? 'locked' : 'beforeRun';
};

export default autoTagsFilterBlock;
