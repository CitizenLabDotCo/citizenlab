import React from 'react';

import { Box, Text, useBreakpoint } from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import useFeatureFlag from 'hooks/useFeatureFlag';

import Modal from 'components/UI/Modal';

import { useIntl } from 'utils/cl-intl';

import CodeRow from './CodeRow';
import messages from './messages';
import { Variable, VARIABLE_NAMES } from './variables';

// A Record, so a variable added to the list but not described here does not compile.
const DESCRIPTIONS: Record<Variable, MessageDescriptor> = {
  participants: messages.variableParticipants,
  ideas: messages.variableIdeas,
  proposals: messages.variableProposals,
  survey_responses: messages.variableSurveyResponses,
  comments: messages.variableComments,
  online_votes: messages.variableOnlineVotes,
  offline_votes: messages.variableOfflineVotes,
  events_held: messages.variableEventsHeld,
  event_registrations: messages.variableEventRegistrations,
  projects_open: messages.variableProjectsOpen,
  projects_finished: messages.variableProjectsFinished,
  inputs_accepted: messages.variableInputsAccepted,
  inputs_with_official_response: messages.variableInputsWithOfficialResponse,
};

// The same figure in each scope, as the admin would write it.
const SCOPES = [
  { code: '{{gv:participants}}', description: messages.variablesScopePlatform },
  {
    code: '{{gv:page.participants}}',
    description: messages.variablesScopePage,
  },
  {
    code: '{{gv:project:<id>.participants}}',
    description: messages.variablesScopeProject,
  },
  {
    code: '{{gv:folder:<id>.participants}}',
    description: messages.variablesScopeFolder,
  },
];

// Offered only with the spaces feature on: the endpoint finds no space without it.
const SPACE_SCOPE = {
  code: '{{gv:space:<id>.participants}}',
  description: messages.variablesScopeSpace,
};

const NOTES = [
  messages.variablesNoteVisible,
  messages.variablesNoteFreshness,
  messages.variablesNoteTextOnly,
  messages.variablesNoteTypo,
  messages.variablesNoteOff,
];

interface Props {
  opened: boolean;
  close: () => void;
}

const VariablesModal = ({ opened, close }: Props) => {
  const { formatMessage } = useIntl();
  const isSmallerThanPhone = useBreakpoint('phone');
  const spacesEnabled = useFeatureFlag({ name: 'spaces' });
  const scopes = spacesEnabled ? [...SCOPES, SPACE_SCOPE] : SCOPES;

  return (
    <Modal
      opened={opened}
      close={close}
      header={formatMessage(messages.variablesTitle)}
    >
      <Box
        data-cy="e2e-html-block-variables-modal"
        p={isSmallerThanPhone ? '16px' : '32px'}
      >
        <Text mt="0px">
          {formatMessage(messages.variablesIntro, {
            example: '<p>Over {{gv:participants}} people took part</p>',
          })}
        </Text>
        <Box as="ul" pl="20px" mb="24px">
          {NOTES.map((note) => (
            <Text as="li" key={note.id} my="4px" fontSize="s">
              {formatMessage(note)}
            </Text>
          ))}
        </Box>
        <Text fontWeight="bold" mb="4px">
          {formatMessage(messages.variablesScopesTitle)}
        </Text>
        <Text mt="0px" fontSize="s">
          {formatMessage(messages.variablesScopesIntro, { prefix: 'gv:' })}
        </Text>
        <Box mb="24px">
          {scopes.map(({ code, description }) => (
            <CodeRow
              key={code}
              code={code}
              description={formatMessage(description)}
            />
          ))}
        </Box>
        <Text fontWeight="bold" mb="4px">
          {formatMessage(messages.variablesFiguresTitle)}
        </Text>
        <Text mt="0px" fontSize="s">
          {formatMessage(messages.variablesFiguresIntro)}
        </Text>
        {VARIABLE_NAMES.map((name) => (
          <CodeRow
            key={name}
            code={`{{gv:${name}}}`}
            description={formatMessage(DESCRIPTIONS[name])}
          />
        ))}
      </Box>
    </Modal>
  );
};

export default VariablesModal;
