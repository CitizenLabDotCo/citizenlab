import { useIntl } from 'utils/cl-intl';

import { FilterCategory } from '../InputManager/FilterMenu/useFilterCategories';

import messages from './messages';

const DELETED = 'deleted';

interface Props {
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
  count: number | undefined;
}

/** Shows the responses in the bin instead of the others. */
const useDeletedCategory = ({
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
        label: formatMessage(messages.deletedResponses),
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
