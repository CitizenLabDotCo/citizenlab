import React, { useState } from 'react';

import { Box, Input } from '@citizenlab/cl2-component-library';

import Error from 'components/UI/Error';

import { useIntl } from 'utils/cl-intl';

import { isSafeUrl } from '../link';
import messages from '../messages';

interface Props {
  id: string;
  url?: string;
  onChange: (url: string) => void;
  // Reports the errors of every link of the widget; see reportLinkErrors.
  onBlur: () => void;
}

// A link's address. Checked when the field is left, so typing is not interrupted.
const LinkSetting = ({ id, url, onChange, onBlur }: Props) => {
  const { formatMessage } = useIntl();
  const [checked, setChecked] = useState(false);
  const invalid = checked && !!url && !isSafeUrl(url);

  return (
    <Box>
      <Input
        id={id}
        type="text"
        label={formatMessage(messages.linkUrl)}
        placeholder="https://"
        value={url ?? ''}
        onChange={onChange}
        onBlur={() => {
          setChecked(true);
          onBlur();
        }}
      />
      {invalid && (
        <Error marginTop="4px" text={formatMessage(messages.invalidLinkUrl)} />
      )}
    </Box>
  );
};

export default LinkSetting;
