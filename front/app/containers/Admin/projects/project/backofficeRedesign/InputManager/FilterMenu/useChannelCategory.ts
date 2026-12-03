import { IdeaChannel, ideaChannels } from 'api/ideas/types';

import { useIntl } from 'utils/cl-intl';

import { CHANNEL_ICONS, CHANNEL_LABELS, isChannel } from '../channels';
import messages from '../messages';
import { toggled } from '../utils';

import { FilterCategory } from './useFilterCategories';

interface Props {
  selected: IdeaChannel[];
  onChange: (channels: IdeaChannel[]) => void;
  /** Inputs per channel. Left out for users who may not see channels. */
  counts: Record<string, number> | undefined;
}

// Both managers filter on the channel an input came in through.
const useChannelCategory = ({
  selected,
  onChange,
  counts,
}: Props): FilterCategory => {
  const { formatMessage } = useIntl();

  return {
    key: 'channel',
    label: formatMessage(messages.filterChannel),
    icon: 'upload-16',
    options: ideaChannels.map((channel) => ({
      value: channel,
      label: formatMessage(CHANNEL_LABELS[channel]),
      icon: CHANNEL_ICONS[channel],
      count: counts && (counts[channel] ?? 0),
    })),
    selected,
    multiple: true,
    isActive: selected.length > 0,
    toggle: (value) => {
      if (!isChannel(value)) return;
      onChange(toggled(selected, value));
    },
    clear: () => onChange([]),
  };
};

export default useChannelCategory;
