import React, { useState } from 'react';

import CauseRow from './CauseRow';
import styles from './CausesSection.module.css';
import {
  StagedCause,
  causeImageUrl,
  causeTitle,
  moveItem,
} from './useStagedCauses';

interface Props {
  causes: StagedCause[];
  onMove: (fromIndex: number, toIndex: number) => void;
  onEdit: (cause: StagedCause) => void;
  onDelete: (cause: StagedCause) => void;
}

// Keeps the order while a cause is dragged, and hands it over on drop. This
// state lives below the DndProvider: re-rendering the provider mid-drag can
// swap its drag manager and end the drag.
const CauseList = ({ causes, onMove, onEdit, onDelete }: Props) => {
  const [dragOrder, setDragOrder] = useState<StagedCause[] | null>(null);
  const list = dragOrder ?? causes;

  const drop = (key: string) => {
    const from = causes.findIndex((cause) => cause.key === key);
    const to = list.findIndex((cause) => cause.key === key);
    setDragOrder(null);
    if (from !== to) onMove(from, to);
  };

  return (
    <ul className={styles.list}>
      {list.map((cause, index) => (
        <CauseRow
          key={cause.key}
          id={cause.key}
          index={index}
          title={causeTitle(cause)}
          imageUrl={causeImageUrl(cause)}
          volunteersCount={cause.saved?.attributes.volunteers_count ?? 0}
          onEdit={() => onEdit(cause)}
          onDelete={() => onDelete(cause)}
          onMove={(from, to) =>
            setDragOrder((order) => moveItem(order ?? causes, from, to))
          }
          onDrop={() => drop(cause.key)}
        />
      ))}
    </ul>
  );
};

export default CauseList;
