import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import projectSetupMessages from 'containers/Admin/projects/_shared/components/ProjectSetupForm/messages';

import SettingToggleRow from 'components/admin/SettingToggleRow';

import { useIntl } from 'utils/cl-intl';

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
      title={formatMessage(projectSetupMessages.participationLocationTitle)}
      description={formatMessage(
        projectSetupMessages.participationLocationLabel
      )}
      checked={enabled}
      onChange={() => onChange(!enabled)}
    />
  );
};

export default ParticipationLocationSection;
