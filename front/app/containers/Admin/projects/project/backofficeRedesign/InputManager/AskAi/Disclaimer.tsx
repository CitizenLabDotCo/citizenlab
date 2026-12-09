import React, { useId, useState } from 'react';

import Icon from 'design-system/Icon';
import Link from 'design-system/Link';
import UnstyledButton from 'design-system/UnstyledButton';

import { useIntl } from 'utils/cl-intl';

import autoTagMessages from '../AutoTag/messages';

import styles from './AskAi.module.css';
import messages from './messages';

interface Props {
  nouns: string;
}

// Above each answer: AI can make mistakes, unfolding into how to check it.
const Disclaimer = ({ nouns }: Props) => {
  const { formatMessage } = useIntl();
  const [isOpen, setIsOpen] = useState(false);
  const detailsId = useId();

  return (
    <div className={styles.disclaimer}>
      <UnstyledButton
        className={styles.disclaimerToggle}
        aria-expanded={isOpen}
        aria-controls={detailsId}
        onPress={() => setIsOpen((open) => !open)}
      >
        <span>{formatMessage(messages.disclaimer2)}</span>
        <Icon
          name="chevron-down-12"
          className={isOpen ? styles.chevronOpen : undefined}
        />
      </UnstyledButton>
      {isOpen && (
        <p id={detailsId} className={styles.disclaimerDetails}>
          {formatMessage(messages.disclaimerDetails, { nouns })}{' '}
          <Link
            href={formatMessage(autoTagMessages.aiSupportArticleLink)}
            target="_blank"
          >
            {formatMessage(messages.howToWorkWithAi)}
          </Link>
        </p>
      )}
    </div>
  );
};

export default Disclaimer;
