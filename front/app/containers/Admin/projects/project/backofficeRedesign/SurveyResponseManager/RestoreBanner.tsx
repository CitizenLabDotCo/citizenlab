import React from 'react';

import Banner from 'design-system/Banner';
import Button from 'design-system/Button';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  restorableUntil: string;
  onRestore: () => void;
}

/** Says until when an input in the bin can be restored, and restores it. */
const RestoreBanner = ({ restorableUntil, onRestore }: Props) => {
  const { formatMessage, formatDate } = useIntl();

  return (
    <Banner
      tone="neutral"
      action={
        <Button size={28} onPress={onRestore}>
          {formatMessage(messages.restore)}
        </Button>
      }
    >
      {formatMessage(messages.restorableUntil, {
        date: formatDate(restorableUntil, { day: 'numeric', month: 'long' }),
      })}
    </Banner>
  );
};

export default RestoreBanner;
