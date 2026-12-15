import React from 'react';

import { Button, colors } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

// The legacy button puts 8px between its icon and text.
const Container = styled.div`
  display: inline-block;
  .buttonIcon.hasText.left {
    margin-right: 4px;
  }
`;

type Props = {
  // Without logic yet, the button offers to add some.
  hasLogic: boolean;
  onClick: () => void;
};

// Opens the logic modal, from a row on the canvas or the settings panel.
const ShowLogicButton = ({ hasLogic, onClick }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <Container>
      <Button
        type="button"
        buttonStyle="secondary"
        size="s"
        icon="logic"
        iconSize="14px"
        fontSize="13px"
        bgColor={colors.grey100}
        bgHoverColor={colors.grey200}
        textColor={colors.textSecondary}
        iconColor={colors.textSecondary}
        padding="2px 6px"
        onClick={(event) => {
          event.stopPropagation();
          onClick();
        }}
        data-cy="e2e-show-logic"
      >
        {formatMessage(hasLogic ? messages.showLogic : messages.addLogic)}
      </Button>
    </Container>
  );
};

export default ShowLogicButton;
