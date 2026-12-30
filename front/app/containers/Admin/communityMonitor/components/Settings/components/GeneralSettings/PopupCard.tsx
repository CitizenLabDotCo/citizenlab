import React, { useState } from 'react';

import Button from 'design-system/Button';
import Icon from 'design-system/Icon';
import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';
import Switch from 'design-system/Switch';
import Text from 'design-system/Text';

import { IPhaseData, SurveyPopupSwitch } from 'api/phases/types';
import useUpdatePhase from 'api/phases/useUpdatePhase';

import { triggerCommunityMonitorModal } from 'containers/App/ModalQueue/modals/CommunityMonitor/events';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './PopupCard.module.css';
import { POPUP_SWITCHES } from './popupSwitches';
import 'design-system/tokens.css';

const FREQUENCIES = [100, 75, 50, 25, 10];

type PopupSettings = Partial<Record<SurveyPopupSwitch, boolean>> & {
  survey_popup_frequency?: number;
};

interface Props {
  phase: IPhaseData;
}

const PopupCard = ({ phase }: Props) => {
  const { formatMessage, formatNumber } = useIntl();
  const { mutate: updatePhase } = useUpdatePhase();

  // The phase is fetched again in the background after a save, so what the admin just
  // picked is shown from here until then.
  const [changes, setChanges] = useState<PopupSettings>({});
  const [saveStatus, setSaveStatus] = useState<'saved' | 'failed'>();

  const settings = { ...phase.attributes, ...changes };

  const save = (change: PopupSettings) => {
    setChanges((current) => ({ ...current, ...change }));
    setSaveStatus(undefined);
    updatePhase(
      { phaseId: phase.id, ...change },
      {
        onSuccess: () => setSaveStatus('saved'),
        onError: () => {
          // Back to what the phase holds.
          setChanges({});
          setSaveStatus('failed');
        },
      }
    );
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <Text variant="small">
          {formatMessage(messages.whatConditionsPopup)}
        </Text>
        <Button
          icon="eye-16"
          onPress={() => triggerCommunityMonitorModal('popup_preview')}
        >
          {formatMessage(messages.previewPopup)}
        </Button>
      </div>
      <div className={styles.switches}>
        {POPUP_SWITCHES.map(({ name, label }) => (
          <Switch
            key={name}
            size={26}
            isSelected={settings[name] !== false}
            onChange={(isSelected) => save({ [name]: isSelected })}
          >
            {formatMessage(label)}
          </Switch>
        ))}
      </div>
      <div className={styles.frequency}>
        <Select
          label={formatMessage(messages.popupFrequency)}
          description={formatMessage(messages.defaultFrequency)}
          // A frequency that was never set counts as 100.
          value={settings.survey_popup_frequency ?? 100}
          onChange={(key) => {
            if (typeof key === 'number') save({ survey_popup_frequency: key });
          }}
        >
          {FREQUENCIES.map((value) => (
            <ListBoxOption key={value} id={value}>
              {formatNumber(value / 100, { style: 'percent' })}
            </ListBoxOption>
          ))}
        </Select>
      </div>
      {/* Always on the page, so a screen reader announces the text when it changes. */}
      <div role="status" className={styles.status}>
        {saveStatus === 'saved' && (
          <>
            <Icon name="check-14" className={styles.savedIcon} />
            <Text as="span" variant="small" tone="success">
              {formatMessage(messages.saved)}
            </Text>
          </>
        )}
        {saveStatus === 'failed' && (
          <>
            <Icon name="triangle-alert-16" className={styles.failedIcon} />
            <Text as="span" variant="small" tone="danger">
              {formatMessage(messages.saveFailed)}
            </Text>
          </>
        )}
      </div>
    </div>
  );
};

export default PopupCard;
