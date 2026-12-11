import React, { useState } from 'react';

import {
  Box,
  Text,
  Title,
  stylingConsts,
} from '@citizenlab/cl2-component-library';
import { useEditor } from '@craftjs/core';
import styled from 'styled-components';

import useReportChat from 'api/report_chat/useReportChat';
import useSendReportChatMessage, {
  isConversationBusy,
} from 'api/report_chat/useSendReportChatMessage';
import useCancelReportGeneration from 'api/report_generation/useCancelReportGeneration';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { SETTINGS_PANEL_WIDTH } from 'components/admin/ContentBuilder/constants';
import ButtonWithLink from 'components/UI/ButtonWithLink';
import TextArea from 'components/UI/TextArea';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from './messages';
import Transcript from './Transcript';

const Panel = styled(Box)`
  box-shadow: -2px 0px 1px 0px rgba(0, 0, 0, 0.06);
`;

// The longest message the backend accepts (AIAssistant::Message::MAX_CONTENT_LENGTH).
// The text area stops typing at this length, so a longer message is never sent.
const MAX_MESSAGE_LENGTH = 5000;

interface Props {
  reportId: string;
}

// The report chat. It sits where the widget settings sit, and shows whenever no
// widget is selected, so the panel is either "this block" or "the whole report".
const ChatPanel = ({ reportId }: Props) => {
  const llmReportingEnabled = useFeatureFlag({ name: 'llm_reporting' });
  const { formatMessage } = useIntl();
  const { query } = useEditor();
  const [draft, setDraft] = useState('');

  const { data: chat } = useReportChat(reportId, {
    enabled: llmReportingEnabled,
  });
  const {
    mutate: sendMessage,
    isPending: sending,
    error: sendError,
  } = useSendReportChatMessage();
  const { mutate: cancelTurn, isPending: stopping } =
    useCancelReportGeneration();

  const pending = chat?.data.attributes.pending ?? false;
  const turns = chat?.data.attributes.turns ?? [];

  if (!llmReportingEnabled) return null;

  const submit = () => {
    const message = draft.trim();
    if (!message || pending || sending) return;

    // Send the layout as it stands in the editor, so unsaved edits are what the
    // model revises rather than what it overwrites.
    // The draft is only cleared once the turn is accepted, so a refused message
    // can be sent again.
    sendMessage(
      { reportId, message, craftjsJson: query.getSerializedNodes() },
      { onSuccess: () => setDraft('') }
    );
  };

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
      display="flex"
      flexDirection="column"
      id="e2e-report-chat-panel"
    >
      <Title variant="h2" mt="-4px" mb="16px">
        <FormattedMessage {...messages.title} />
      </Title>

      <Box flex="1" overflowY="auto" mb="12px">
        <Transcript turns={turns} pending={pending} />
      </Box>

      <Box
        onKeyDown={(event: React.KeyboardEvent) => {
          // Enter sends and Shift+Enter starts a new line, as in other chats.
          // An Enter that confirms an IME composition is still typing.
          if (
            event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            submit();
          }
        }}
      >
        <TextArea
          value={draft}
          rows={3}
          disabled={pending}
          maxCharCount={MAX_MESSAGE_LENGTH}
          placeholder={formatMessage(messages.placeholder)}
          onChange={setDraft}
        />
      </Box>
      {sendError && !isConversationBusy(sendError) && (
        <Text my="8px" fontSize="s" color="red600">
          <FormattedMessage {...messages.sendFailed} />
        </Text>
      )}
      <Box mt="8px" display="flex" alignItems="center" gap="8px">
        <ButtonWithLink
          buttonStyle="primary"
          icon="stars"
          size="s"
          disabled={pending || draft.trim().length === 0}
          processing={sending}
          onClick={submit}
        >
          <FormattedMessage {...messages.send} />
        </ButtonWithLink>
        {pending && (
          <ButtonWithLink
            buttonStyle="text"
            size="s"
            processing={stopping}
            disabled={stopping}
            onClick={() => cancelTurn({ reportId })}
          >
            <FormattedMessage {...messages.stop} />
          </ButtonWithLink>
        )}
        {!pending && (
          <Text m="0" fontSize="xs" color="textSecondary">
            <FormattedMessage {...messages.keyboardHint} />
          </Text>
        )}
      </Box>
    </Panel>
  );
};

export default ChatPanel;
