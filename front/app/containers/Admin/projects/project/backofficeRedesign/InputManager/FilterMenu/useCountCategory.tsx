import React from 'react';

import { IconName } from 'design-system/Icon';

import { useIntl } from 'utils/cl-intl';

import { CountFilter } from '../countFilter';
import messages from '../messages';

import CountFilterForm from './CountFilterForm';
import { FilterCategory } from './useFilterCategories';

interface Props {
  key: 'reactions' | 'comments';
  label: string;
  icon: IconName;
  filter: CountFilter | undefined;
  onChange: (filter: CountFilter | undefined) => void;
}

// A number of reactions or comments, above or below a number the manager
// types. Its one option is what the chip reads, e.g. "Above 5".
const useCountCategory = ({
  key,
  label,
  icon,
  filter,
  onChange,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();
  const value =
    filter &&
    formatMessage(
      filter.comparison === 'above' ? messages.aboveCount : messages.belowCount,
      { count: filter.count }
    );

  return {
    key,
    label,
    icon,
    options: value ? [{ value, label: value }] : [],
    selected: value ? [value] : [],
    multiple: false,
    content: <CountFilterForm filter={filter} onChange={onChange} />,
    isActive: !!filter,
    toggle: () => onChange(undefined),
    clear: () => onChange(undefined),
  };
};

export default useCountCategory;
