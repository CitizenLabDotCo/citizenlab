import React from 'react';

import {
  Box,
  Title,
  colors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import { SETTINGS_PANEL_WIDTH } from 'components/admin/ContentBuilder/constants';
import CloseIconButton from 'components/UI/CloseIconButton';

import { FormattedMessage } from 'utils/cl-intl';

import History from './History';
import messages from './messages';

const Panel = styled(Box)`
  box-shadow: -2px 0px 1px 0px rgba(0, 0, 0, 0.06);
`;

const StyledCloseIconButton = styled(CloseIconButton)`
  position: absolute;
  right: 28px;
`;

interface Props {
  reportId: string;
  opened: boolean;
  onClose: () => void;
}

// Sits in the right rail, over the chat and the widget settings, and looks like
// the settings panel.
const VersionHistory = ({ reportId, opened, onClose }: Props) => {
  if (!opened) return null;

  return (
    <Panel
      position="fixed"
      right="0"
      top={`${stylingConsts.menuHeight}px`}
      zIndex="99999"
      p="20px"
      w={SETTINGS_PANEL_WIDTH}
      h={`calc(100vh - ${stylingConsts.menuHeight}px)`}
      background="#ffffff"
      id="e2e-report-version-history-panel"
    >
      <StyledCloseIconButton
        a11y_buttonActionMessage={messages.close}
        onClick={onClose}
        iconColor={colors.textSecondary}
        iconColorOnHover="#000"
      />
      <Box h="100%" pr="8px" overflowY="auto">
        <Title variant="h2" mt="-4px" mb="32px" pr="48px">
          <FormattedMessage {...messages.title} />
        </Title>
        <History reportId={reportId} />
      </Box>
    </Panel>
  );
};

export default VersionHistory;
