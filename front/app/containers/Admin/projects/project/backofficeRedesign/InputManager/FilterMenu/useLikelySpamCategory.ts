import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

import { FilterCategory } from './useFilterCategories';

const FLAGGED = 'flagged';

interface Props {
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  /** Left out for users who may not see spam signals. */
  count: number | undefined;
}

// Both managers filter on likely spam. Hidden from users who may not see it.
const useLikelySpamCategory = ({
  isSelected,
  onChange,
  count,
}: Props): FilterCategory | undefined => {
  const { formatMessage } = useIntl();

  if (count === undefined && !isSelected) return undefined;

  const label = formatMessage(messages.likelySpam);
  return {
    key: 'likelySpam',
    label,
    icon: 'triangle-alert-16',
    options: [{ value: FLAGGED, label, count }],
    selected: isSelected ? [FLAGGED] : [],
    multiple: false,
    isToggle: true,
    isActive: isSelected,
    toggle: () => onChange(!isSelected),
    clear: () => onChange(false),
  };
};

export default useLikelySpamCategory;
