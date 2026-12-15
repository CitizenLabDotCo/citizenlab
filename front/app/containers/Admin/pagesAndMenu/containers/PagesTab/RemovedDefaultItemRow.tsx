import React, { ReactNode, useId } from 'react';

import Button from 'design-system/Button';
import Divider from 'design-system/Divider';

import { INavbarItem } from 'api/navbar/types';

import T from 'components/T';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';
import styles from './PagesTab.module.css';

interface Props {
  navbarItem: INavbarItem;
  onAdd: (navbarItem: INavbarItem) => void;
  isPending: boolean;
  isDisabled: boolean;
  disabledReason?: ReactNode;
}

const RemovedDefaultItemRow = ({
  navbarItem,
  onAdd,
  isPending,
  isDisabled,
  disabledReason,
}: Props) => {
  const { formatMessage } = useIntl();
  const titleId = useId();

  return (
    <>
      <div className={styles.row}>
        <div className={styles.titleGroup}>
          <p className={styles.title} id={titleId}>
            <T value={navbarItem.attributes.title_multiloc} />
          </p>
          <span className={styles.tag}>
            {formatMessage(messages.defaultItem)}
          </span>
        </div>
        <Button
          icon="plus-16"
          onPress={() => onAdd(navbarItem)}
          aria-describedby={titleId}
          isPending={isPending}
          isDisabled={isDisabled}
          disabledReason={disabledReason}
        >
          {formatMessage(messages.addToMenu)}
        </Button>
      </div>
      <Divider />
    </>
  );
};

export default RemovedDefaultItemRow;
