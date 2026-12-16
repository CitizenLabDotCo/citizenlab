import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { useIntl } from 'utils/cl-intl';
import { Condition } from 'utils/formLogic/types';

import styles from './LogicModal.module.css';
import messages from './messages';
import VisibilityRule from './VisibilityRule';

type Props = {
  fields: IFlatCustomField[];
  // The page and its questions that have a condition, in form order.
  shown: IFlatCustomField[];
  // The ids of the cards that are open.
  expanded: string[];
  highlightedId: string | undefined;
  onDisplayChange: (fieldId: string, display: Condition | undefined) => void;
  onExpandedChange: (expanded: string[]) => void;
};

const ShowHideTab = ({
  fields,
  shown,
  expanded,
  highlightedId,
  onDisplayChange,
  onExpandedChange,
}: Props) => {
  const { formatMessage } = useIntl();

  if (shown.length === 0) {
    return (
      <p className={styles.empty}>{formatMessage(messages.noConditions)}</p>
    );
  }

  return (
    <div className={styles.rules}>
      {shown.map((field) => (
        <VisibilityRule
          key={field.id}
          fields={fields}
          field={field}
          isExpanded={expanded.includes(field.id)}
          onExpandedChange={(open) =>
            onExpandedChange(
              open
                ? [...expanded, field.id]
                : expanded.filter((id) => id !== field.id)
            )
          }
          isHighlighted={field.id === highlightedId}
          onChange={(display) => onDisplayChange(field.id, display)}
          onDelete={() => onDisplayChange(field.id, undefined)}
        />
      ))}
    </div>
  );
};

export default ShowHideTab;
