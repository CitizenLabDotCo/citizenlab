import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';
import { ManagerFilters, SetFilters } from '../useManagerParams';

import { FilterCategory } from './useFilterCategories';

const UNTAGGED = 'untagged';

interface Props {
  filters: ManagerFilters;
  setFilters: SetFilters;
  inputTerm: string;
}

// The Tags card's row of inputs without tags. Only its chip shows; the
// card's tag rows set the Tags filter.
const useTagListCategory = ({
  filters,
  setFilters,
  inputTerm,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();
  const label = formatMessage(autoTagMessages.untaggedRow, { inputTerm });

  return {
    key: 'tagList',
    label,
    icon: 'tag-16',
    inMenu: false,
    options: [{ value: UNTAGGED, label }],
    selected: filters.untagged ? [UNTAGGED] : [],
    multiple: false,
    isToggle: true,
    isActive: !!filters.untagged,
    toggle: () => setFilters({ untagged: !filters.untagged, topics: [] }),
    clear: () => setFilters({ untagged: false }),
  };
};

export default useTagListCategory;
