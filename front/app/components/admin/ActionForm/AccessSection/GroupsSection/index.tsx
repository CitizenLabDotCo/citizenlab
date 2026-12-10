import React, { useContext, useState } from 'react';

import {
  Box,
  Text,
  Button,
  fontSizes,
} from '@citizenlab/cl2-component-library';
import { isEqual } from 'lodash-es';
import { Multiloc } from 'typings';

import useGroups from 'api/groups/useGroups';
import { IPermissionData } from 'api/permissions/types';

import useLocalize from 'hooks/useLocalize';

import MultipleSelect from 'components/UI/MultipleSelect';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import DesignSystemContext from '../../DesignSystemContext';
import { getGroupIds } from '../../logic';
import actionFormMessages from '../../messages';
import { Changes } from '../../types';
import { Expander } from '../../ui';

import ErrorMessageModal from './ErrorMessageModal';
import ErrorMessageStepContext from './ErrorMessageStepContext';
import GroupsField from './GroupsField';
import messages from './messages';

interface Props {
  permission: IPermissionData;
  onChange: (changes: Changes) => void;
}

const GroupsSection = ({ permission, onChange }: Props) => {
  const localize = useLocalize();
  const { data: groups } = useGroups({});
  const [errorMessageOpen, setErrorMessageOpen] = useState(false);
  const { formatMessage } = useIntl();
  const designSystem = useContext(DesignSystemContext);
  const showErrorMessageStep = useContext(ErrorMessageStepContext);

  const savedMultiloc =
    permission.attributes.access_denied_explanation_multiloc;
  const [draftMultiloc, setDraftMultiloc] = useState(savedMultiloc);

  // One-line summary shown while the row is collapsed.
  const groupCount = getGroupIds(permission).length;
  const summary =
    groupCount === 0
      ? formatMessage(messages.everyoneWhoSignsIn)
      : formatMessage(actionFormMessages.nGroups, { nGroups: groupCount });

  const openErrorMessage = () => {
    setDraftMultiloc(savedMultiloc);
    setErrorMessageOpen(true);
  };

  // The message is saved once, on close. Saving per keystroke patches the
  // permission on every character, and the refetch that follows overwrites
  // whatever was typed while it was in flight.
  const saveErrorMessage = (valueMultiloc: Multiloc) => {
    if (!isEqual(valueMultiloc, savedMultiloc)) {
      onChange({ access_denied_explanation_multiloc: valueMultiloc });
    }
  };

  const closeErrorMessage = () => {
    setErrorMessageOpen(false);
    saveErrorMessage(draftMultiloc);
  };

  if (designSystem) {
    return (
      <>
        <Expander
          icon="group"
          panelIcon="users-16"
          title={formatMessage(messages.limitToGroups)}
          summary={summary}
        >
          <GroupsField
            groupIds={getGroupIds(permission)}
            onChange={(groupIds) => onChange({ group_ids: groupIds })}
            onCustomizeErrorMessage={() =>
              showErrorMessageStep
                ? showErrorMessageStep(savedMultiloc, saveErrorMessage)
                : openErrorMessage()
            }
          />
        </Expander>

        {!showErrorMessageStep && (
          <ErrorMessageModal
            opened={errorMessageOpen}
            valueMultiloc={draftMultiloc}
            onClose={closeErrorMessage}
            onChange={setDraftMultiloc}
          />
        )}
      </>
    );
  }

  return (
    <>
      <Expander
        icon="group"
        panelIcon="users-16"
        title={formatMessage(messages.limitToGroups)}
        summary={summary}
      >
        <Text as="p" mt="0" mb="8px" fontSize="xs" color="coolGrey600">
          <FormattedMessage {...messages.participantMustBe} />
        </Text>
        <Box maxWidth="440px">
          <MultipleSelect
            value={getGroupIds(permission)}
            options={(groups?.data ?? []).map((g) => ({
              value: g.id,
              label: localize(g.attributes.title_multiloc),
            }))}
            onChange={(options) =>
              onChange({ group_ids: options.map((o) => o.value) })
            }
            placeholder={<FormattedMessage {...messages.allParticipants} />}
            fontSize={fontSizes.s}
            minHeight={36}
          />
        </Box>

        <Box mt="12px" display="flex">
          <Button
            buttonStyle="secondary-outlined"
            size="s"
            icon="edit"
            onClick={openErrorMessage}
            width="auto"
            fontSize={`${fontSizes.s}px`}
            iconSize={`${fontSizes.s}px`}
            padding="4px 8px"
          >
            <FormattedMessage {...messages.customizeErrorMessage} />
          </Button>
        </Box>
      </Expander>

      <ErrorMessageModal
        opened={errorMessageOpen}
        valueMultiloc={draftMultiloc}
        onClose={closeErrorMessage}
        onChange={setDraftMultiloc}
      />
    </>
  );
};

export default GroupsSection;
