import React from 'react';

import useFeatureFlag from 'hooks/useFeatureFlag';

import projectSetupMessages from 'containers/Admin/projects/_shared/components/ProjectSetupForm/messages';

import SettingToggleRow from 'components/admin/SettingToggleRow';

import { useIntl } from 'utils/cl-intl';

interface Props {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

const ParticipationDeviceSection = ({ enabled, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const isFeatureActive = useFeatureFlag({
    name: 'participation_device_tracking',
  });

  if (!isFeatureActive) return null;

  return (
    <SettingToggleRow
      title={formatMessage(projectSetupMessages.participationDeviceTitle)}
      description={formatMessage(projectSetupMessages.participationDeviceLabel)}
      checked={enabled}
      onChange={() => onChange(!enabled)}
    />
  );
};

export default ParticipationDeviceSection;
