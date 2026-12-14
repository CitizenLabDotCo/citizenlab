import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import SettingToggleRow from 'components/admin/SettingToggleRow';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

const ParticipationLocationSection = ({ enabled, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const isFeatureActive = useFeatureFlag({
    name: 'participation_location_tracking',
  });

  if (!isFeatureActive) return null;

  return (
    <SettingToggleRow
      title={formatMessage(messages.participationLocationTitle)}
      description={formatMessage(messages.participationLocationDescription)}
      checked={enabled}
      onChange={() => onChange(!enabled)}
    />
  );
};

export default ParticipationLocationSection;
