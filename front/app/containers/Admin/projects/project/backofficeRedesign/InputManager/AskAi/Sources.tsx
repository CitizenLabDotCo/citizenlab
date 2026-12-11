import React, { useId, useState } from 'react';

import Button from 'design-system/Button';
import Icon from 'design-system/Icon';
import UnstyledButton from 'design-system/UnstyledButton';

import { useIntl } from 'utils/cl-intl';

import styles from './AskAi.module.css';
import messages from './messages';
import SourceRow from './SourceRow';

interface Props {
  citedIds: string[];
  // Cited inputs deleted since: they stay in the list but do not open.
  deletedIds: string[];
  deletedReason: string;
  onOpenCitation: (inputId: string) => void;
  onShowInputs: (inputIds: string[]) => void;
}

// The inputs an answer cites, folded away under their count.
const Sources = ({
  citedIds,
  deletedIds,
  deletedReason,
  onOpenCitation,
  onShowInputs,
}: Props) => {
  const { formatMessage } = useIntl();
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();

  if (citedIds.length === 0) return null;

  return (
    <div className={styles.sources}>
      <UnstyledButton
        className={styles.sourcesToggle}
        aria-expanded={isOpen}
        aria-controls={listId}
        onPress={() => setIsOpen((open) => !open)}
      >
        {formatMessage(messages.sources)}
        <span className={styles.sourcesCount}>{citedIds.length}</span>
        <Icon
          name="chevron-down-12"
          className={isOpen ? styles.chevronOpen : undefined}
        />
      </UnstyledButton>
      {isOpen && (
        <div id={listId} className={styles.sourcesBody}>
          <ol className={styles.sourceList}>
            {citedIds.map((inputId, index) => (
              <SourceRow
                key={inputId}
                inputId={inputId}
                number={index + 1}
                deletedReason={
                  deletedIds.includes(inputId) ? deletedReason : undefined
                }
                onOpen={() => onOpenCitation(inputId)}
              />
            ))}
          </ol>
          <div>
            <Button
              variant="quietSubtle"
              size={28}
              icon="eye-16"
              onPress={() => onShowInputs(citedIds)}
            >
              {formatMessage(messages.showInList)}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sources;
