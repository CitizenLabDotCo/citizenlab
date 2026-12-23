import React, { useState } from 'react';

import Button from 'design-system/Button';
import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';
import Text from 'design-system/Text';

import { IPhaseData } from 'api/phases/types';
import useUpdatePhase from 'api/phases/useUpdatePhase';

import { triggerCommunityMonitorModal } from 'containers/App/ModalQueue/modals/CommunityMonitor/events';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './PopupCard.module.css';
import 'design-system/tokens.css';

const FREQUENCIES = [100, 75, 50, 25, 10];

interface Props {
  phase: IPhaseData;
}

const PopupCard = ({ phase }: Props) => {
  const { formatMessage, formatNumber } = useIntl();
  const { mutate: updatePhase } = useUpdatePhase();

  // The phase is fetched again in the background after a save, so the pick is
  // shown from here until then.
  const [pickedFrequency, setPickedFrequency] = useState<number>();
  const [saveFailed, setSaveFailed] = useState(false);

  // A frequency that was never set counts as 100.
  const frequency =
    pickedFrequency ?? phase.attributes.survey_popup_frequency ?? 100;

  const saveFrequency = (value: number) => {
    setPickedFrequency(value);
    setSaveFailed(false);
    updatePhase(
      { phaseId: phase.id, survey_popup_frequency: value },
      {
        onError: () => {
          setPickedFrequency(undefined);
          setSaveFailed(true);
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
      <ul className={styles.conditions}>
        <Text as="li" variant="small" tone="secondary">
          {formatMessage(messages.uponLoadingPage)}
        </Text>
        <Text as="li" variant="small" tone="secondary">
          {formatMessage(messages.afterResidentAction)}
        </Text>
      </ul>
      <div className={styles.frequency}>
        <Select
          label={formatMessage(messages.popupFrequency)}
          description={formatMessage(messages.defaultFrequency)}
          value={frequency}
          onChange={(key) => {
            if (typeof key === 'number') saveFrequency(key);
          }}
          isInvalid={saveFailed}
          errorMessage={
            saveFailed ? formatMessage(messages.frequencySaveFailed) : undefined
          }
        >
          {FREQUENCIES.map((value) => (
            <ListBoxOption key={value} id={value}>
              {formatNumber(value / 100, { style: 'percent' })}
            </ListBoxOption>
          ))}
        </Select>
      </div>
    </div>
  );
};

export default PopupCard;
