import React from 'react';

import { Multiloc } from 'typings';

import MultilocTextArea from 'components/admin/MultilocFields/MultilocTextArea';

import { useIntl } from 'utils/cl-intl';

import styles from './GroupsSection.module.css';
import messages from './messages';
import 'design-system/tokens.css';

interface Props {
  valueMultiloc: Multiloc;
  onChange: (valueMultiloc: Multiloc) => void;
}

/** The redesigned back office's error message step: the default, then the override. */
const ErrorMessageFields = ({ valueMultiloc, onChange }: Props) => {
  const { formatMessage } = useIntl();

  return (
    <div className={styles.errorMessage}>
      <p className={styles.text}>
        {formatMessage(messages.thisIsShownToPeople)}
      </p>
      <p className={styles.defaultMessage}>
        {formatMessage(messages.defaultErrorMessage)}
      </p>
      <p className={styles.text}>{formatMessage(messages.overrideItBelow)}</p>
      <MultilocTextArea
        label={formatMessage(messages.customMessage)}
        valueMultiloc={valueMultiloc}
        onChange={onChange}
      />
    </div>
  );
};

export default ErrorMessageFields;
