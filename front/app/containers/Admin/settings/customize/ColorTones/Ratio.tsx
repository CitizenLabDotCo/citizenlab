import React from 'react';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  ratio: number;
}

const Ratio = ({ ratio }: Props) => {
  const { formatNumber } = useIntl();

  return (
    <FormattedMessage
      {...messages.ratio}
      values={{
        // Rounded down, so a ratio just under the minimum does not read as the minimum.
        ratio: formatNumber(Math.floor(ratio * 10) / 10, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }),
      }}
    />
  );
};

export default Ratio;
