import { useIntl } from 'utils/cl-intl';

import {
  InputDatePreset,
  inputDatePresets,
  isInputDatePreset,
} from '../inputDate';
import messages from '../messages';

import { FilterCategory } from './useFilterCategories';

const LABELS = {
  last_7_days: messages.lastSevenDays,
  last_30_days: messages.lastThirtyDays,
  last_3_months: messages.lastThreeMonths,
  last_year: messages.lastYear,
} as const;

interface Props {
  selected: InputDatePreset | undefined;
  onChange: (preset: InputDatePreset | undefined) => void;
  /** Inputs published in each stretch of time, in the whole phase. */
  counts: Partial<Record<InputDatePreset, number>> | undefined;
}

// The inputs published in the last week, month, three months or year. One at
// a time: each stretch holds the shorter ones.
const useInputDateCategory = ({
  selected,
  onChange,
  counts,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();

  return {
    key: 'inputDate',
    label: formatMessage(messages.filterInputDate),
    icon: 'calendar-16',
    options: inputDatePresets.map((preset) => ({
      value: preset,
      label: formatMessage(LABELS[preset]),
      count: counts?.[preset],
    })),
    selected: selected ? [selected] : [],
    multiple: false,
    isActive: !!selected,
    toggle: (value) => {
      if (!isInputDatePreset(value)) return;
      onChange(value === selected ? undefined : value);
    },
    clear: () => onChange(undefined),
  };
};

export default useInputDateCategory;
