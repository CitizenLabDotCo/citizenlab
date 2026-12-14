import React, { ReactNode, useState } from 'react';

import { Text } from 'react-aria-components';

import { useIntl } from 'utils/cl-intl';

import DialogLayout from '../Modal/DialogLayout';
import TextField from '../TextField';

import styles from './AlertDialog.module.css';
import messages from './messages';

type Props = {
  title: ReactNode;
  children: ReactNode;
  confirmLabel: ReactNode;
  onConfirm: () => void;
  isPending?: boolean;
  confirmId?: string;
  confirmDataCy?: string;
  confirmationWord?: string;
  errorMessage?: ReactNode;
};

// Holds the typed word, so it is cleared whenever the modal closes and this
// unmounts, however the caller closes it.
const AlertDialogLayout = ({
  title,
  children,
  confirmLabel,
  onConfirm,
  isPending,
  confirmId,
  confirmDataCy,
  confirmationWord,
  errorMessage,
}: Props) => {
  const { formatMessage } = useIntl();
  const [typed, setTyped] = useState('');
  const confirmed =
    !confirmationWord ||
    typed.trim().toLocaleLowerCase() === confirmationWord.toLocaleLowerCase();

  return (
    <DialogLayout
      role="alertdialog"
      title={title}
      primaryVariant="danger"
      primaryAction={{
        label: confirmLabel,
        onPress: onConfirm,
        isPending,
        isDisabled: !confirmed,
        id: confirmId,
        'data-cy': confirmDataCy,
      }}
      secondaryAction={{ label: formatMessage(messages.cancel) }}
      autoFocusSecondary
    >
      <Text slot="description" elementType="p" className={styles.text}>
        {children}
      </Text>
      {errorMessage && (
        <p role="alert" className={styles.error}>
          {errorMessage}
        </p>
      )}
      {confirmationWord && (
        <div className={styles.confirmation}>
          <TextField
            size={32}
            label={formatMessage(messages.typeToConfirm, {
              word: confirmationWord,
            })}
            value={typed}
            onChange={setTyped}
          />
        </div>
      )}
    </DialogLayout>
  );
};

export default AlertDialogLayout;
