import React, { useContext } from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import { PermittedBy } from 'api/permissions/types';

import { useIntl } from 'utils/cl-intl';

import styles from '../../ActionFormDs.module.css';
import DesignSystemContext from '../../DesignSystemContext';
import { Changes } from '../../types';

import messages from './messages';
import { Hint, ModeCard } from './ui';

interface Props {
  permittedBy: PermittedBy;
  // Whether the "Anyone" option is offered.
  showAnyone: boolean;
  signInTitle: string;
  signInDescription: string;
  // Danger when nobody can get an account this way.
  signInDescriptionTone?: 'danger';
  onChange: (changes: Changes) => void;
}

const ModeCards = ({
  permittedBy,
  showAnyone,
  signInTitle,
  signInDescription,
  signInDescriptionTone,
  onChange,
}: Props) => {
  const { formatMessage } = useIntl();
  const setMode = (permitted_by: PermittedBy) => onChange({ permitted_by });
  const designSystem = useContext(DesignSystemContext);

  const cards = (
    <>
      {showAnyone && (
        <ModeCard
          icon="user-circle"
          panelIcon="users-16"
          title={formatMessage(messages.anyone)}
          description={formatMessage(messages.noAccountNeeded)}
          selected={permittedBy === 'everyone'}
          className="e2e-permission-anyone"
          onClick={() => setMode('everyone')}
        />
      )}
      <ModeCard
        icon="shield-checkered"
        panelIcon="shield-16"
        title={signInTitle}
        description={signInDescription}
        descriptionTone={signInDescriptionTone}
        selected={permittedBy === 'users'}
        className="e2e-permission-registered-users"
        onClick={() => setMode('users')}
      />
      <ModeCard
        icon="lock"
        panelIcon="lock-16"
        title={formatMessage(
          designSystem
            ? messages.administratorsAndManagers
            : messages.adminManagersOnly
        )}
        description={formatMessage(
          designSystem
            ? messages.notOpenToParticipants
            : messages.restrictedToStaff
        )}
        selected={permittedBy === 'admins_moderators'}
        className="e2e-permission-admins-managers"
        onClick={() => setMode('admins_moderators')}
      />
    </>
  );

  return (
    <>
      {designSystem ? (
        <div className={styles.modeCards}>{cards}</div>
      ) : (
        <Box display="flex" flexWrap="wrap" gap="8px" mb="16px">
          {cards}
        </Box>
      )}

      {permittedBy === 'admins_moderators' && (
        <Hint>{formatMessage(messages.onlyAdminsAndManagers)}</Hint>
      )}
    </>
  );
};

export default ModeCards;
