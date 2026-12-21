import React from 'react';

import { Box, Button } from '@citizenlab/cl2-component-library';

import { useIntl } from 'utils/cl-intl';

import messages from '../../ShowLogicButton/messages';

type Props = {
  // Without logic yet, the button offers to add some.
  hasLogic: boolean;
  onClick: () => void;
};

// Opens the logic modal from the settings panel. It looks like the panel's
// "Add answer" button, unlike the small button on the canvas rows.
const LogicButton = ({ hasLogic, onClick }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <Box mt="12px">
      <Button
        icon="logic"
        buttonStyle="secondary-outlined"
        data-cy="e2e-show-logic"
        onClick={onClick}
        text={formatMessage(hasLogic ? messages.showLogic : messages.addLogic)}
        type="button"
      />
    </Box>
  );
};

export default LogicButton;
