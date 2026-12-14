import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';
import messages from '../messages';
import { Option } from '../OptionList';
import { ManagerFilters, SetFilters } from '../useManagerParams';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

export const UNTAGGED = 'untagged';

interface Props {
  /** The project's tags. */
  options: Option[];
  filters: ManagerFilters;
  setFilters: SetFilters;
  inputTerm: string;
}

// What a row of the Tags card filters on: a tag, whoever set it, or the
// inputs without tags. Only its chip shows; the Filter menu has the Tags and
// Auto tags filters instead.
const useTagListCategory = ({
  options,
  filters,
  setFilters,
  inputTerm,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();

  return {
    key: 'tagList',
    label: formatMessage(messages.filterTag),
    icon: 'tag-16',
    inMenu: false,
    options: [
      {
        value: UNTAGGED,
        label: formatMessage(autoTagMessages.untaggedRow, { inputTerm }),
      },
      ...options,
    ],
    selected: filters.untagged ? [UNTAGGED] : filters.topics,
    multiple: true,
    isActive: !!filters.untagged || filters.topics.length > 0,
    toggle: (value) =>
      value === UNTAGGED
        ? setFilters({ untagged: !filters.untagged, topics: [] })
        : setFilters({
            untagged: false,
            topics: toggled(filters.topics, value),
          }),
    clear: () => setFilters({ untagged: false, topics: [] }),
  };
};

export default useTagListCategory;
