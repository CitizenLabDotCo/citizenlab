import React, { useState } from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';
import { IInputReviewItemData } from 'api/input_review_items/types';

import { panelQuestions } from '../SurveyResponseManager/answers';

import ItemList from './ItemList';
import MessagePane from './MessagePane';
import ProposalsPane from './ProposalsPane';
import { isPending, nextPendingId } from './review';
import styles from './ReviewQueue.module.css';

interface Props {
  items: IInputReviewItemData[];
  selected: IInputReviewItemData;
  onSelect: (id: string) => void;
  fields: IFlatCustomField[];
  isSurvey: boolean;
}

/** The queue, the selected message, and what AI proposes from it. */
const ReviewPanes = ({
  items,
  selected,
  onSelect,
  fields,
  isSurvey,
}: Props) => {
  const [emphasis, setEmphasis] = useState<{ itemId: string; index: number }>();

  return (
    <div className={styles.panes}>
      <div className={styles.itemsPane}>
        <ItemList
          items={items}
          selectedId={selected.id}
          onSelect={onSelect}
          isSurvey={isSurvey}
        />
      </div>
      <div className={styles.messagePane}>
        <MessagePane
          item={selected}
          emphasised={
            emphasis?.itemId === selected.id ? emphasis.index : undefined
          }
        />
      </div>
      <div className={styles.proposalsPane}>
        <ProposalsPane
          // AI's result is where the manager's edits start from.
          key={`${selected.id}:${selected.attributes.ai_status}`}
          item={selected}
          questions={panelQuestions(fields)}
          isSurvey={isSurvey}
          onEmphasise={(index) =>
            setEmphasis(
              index === undefined ? undefined : { itemId: selected.id, index }
            )
          }
          onDecided={(item) => {
            if (!isPending(item)) {
              onSelect(nextPendingId(items, item.id) ?? item.id);
            }
          }}
        />
      </div>
    </div>
  );
};

export default ReviewPanes;
