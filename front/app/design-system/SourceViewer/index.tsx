import React, { ReactNode } from 'react';

import Button from '../Button';
import IconButton from '../IconButton';

import styles from './SourceViewer.module.css';
import '../tokens.css';

export { default as SourcePassage } from './SourcePassage';
export { default as SourceProperties } from './SourceProperties';

type PlacementProps =
  | {
      // In the side panel it replaces the thread; Back returns to it.
      placement: 'panel';
      backLabel: string;
      onBack: () => void;
    }
  | {
      // Full size it sits next to the thread, with Close.
      placement: 'beside';
      closeLabel: string;
      onClose: () => void;
    };

type Props = PlacementProps & {
  // Where the source is among the answer's, e.g. "Idea 2 of 5". Also names the region.
  position: string;
  previousLabel: string;
  nextLabel: string;
  // Left out at the first or last source.
  onPrevious?: () => void;
  onNext?: () => void;
  // Where the source is worked on, e.g. "Manage this idea".
  action: { label: string; onPress: () => void };
  // The source: title, meta, SourcePassage, SourceProperties.
  children: ReactNode;
};

// A source an AI answer cites, opened from its reference.
const SourceViewer = (props: Props) => {
  const {
    placement,
    position,
    previousLabel,
    nextLabel,
    onPrevious,
    onNext,
    action,
    children,
  } = props;

  return (
    <section
      className={styles.viewer}
      data-placement={placement}
      aria-label={position}
    >
      <div className={styles.header}>
        {props.placement === 'panel' && (
          <Button
            variant="quietLink"
            size={24}
            icon="chevron-left-16"
            onPress={props.onBack}
          >
            {props.backLabel}
          </Button>
        )}
        <span className={styles.position}>{position}</span>
        <IconButton
          icon="chevron-left-16"
          aria-label={previousLabel}
          isDisabled={!onPrevious}
          onPress={onPrevious}
        />
        <IconButton
          icon="chevron-right-16"
          aria-label={nextLabel}
          isDisabled={!onNext}
          onPress={onNext}
        />
        {props.placement === 'beside' && (
          <IconButton
            icon="x-16"
            aria-label={props.closeLabel}
            onPress={props.onClose}
          />
        )}
      </div>
      <div className={styles.body}>
        <div className={styles.sheet}>{children}</div>
      </div>
      <div className={styles.footer}>
        <Button variant="quietLink" size={24} onPress={action.onPress}>
          {action.label}
        </Button>
      </div>
    </section>
  );
};

export default SourceViewer;
