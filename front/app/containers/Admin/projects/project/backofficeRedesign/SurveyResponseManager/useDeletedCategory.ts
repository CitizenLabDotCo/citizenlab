import { useIntl } from 'utils/cl-intl';

import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';

import messages from './messages';

const DELETED = 'deleted';

interface Props {
  /** What the bin holds, e.g. "Deleted responses". */
  optionLabel: string;
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  count: number | undefined;
}

/** Shows the inputs in the bin instead of the others. */
const useDeletedCategory = ({
  optionLabel,
  isSelected,
  onChange,
  count,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();

  return {
    key: 'deleted',
    label: formatMessage(messages.deleted),
    icon: 'trash-2-16',
    options: [
      {
        value: DELETED,
        label: optionLabel,
        count,
      },
    ],
    selected: isSelected ? [DELETED] : [],
    multiple: false,
    isToggle: true,
    isActive: isSelected,
    toggle: () => onChange(!isSelected),
    clear: () => onChange(false),
  };
};

export default useDeletedCategory;
