import React, { useEffect } from 'react';

import Skeleton from 'design-system/Skeleton';

import { useIntl } from 'utils/cl-intl';

import contextMessages from '../ProjectSetupForm/ProjectContextSection/messages';
import { SpaceAndFolderId } from '../ProjectSetupForm/ProjectContextSection/types';
import { useShowSpaceSelect } from '../ProjectSetupForm/ProjectContextSection/useProjectContext';

import styles from './ProjectContextPickers.module.css';
import useContextPickers from './useContextPickers';
import 'design-system/tokens.css';

// Figma New project, loading: the pills' widths while their values load. No
// token holds them.
const SPACE_PLACEHOLDER_WIDTH = 93;
const FOLDER_PLACEHOLDER_WIDTH = 174;

interface Props {
  spaceId: string | null;
  folderId: string | null;
  projectInRoot: boolean;
  onChange: (spaceAndFolderId: SpaceAndFolderId) => void;
  // Whether the spaces and folders have loaded, so they can be chosen.
  onReadyChange?: (ready: boolean) => void;
}

const ProjectContextPickers = ({
  spaceId,
  folderId,
  projectInRoot,
  onChange,
  onReadyChange,
}: Props) => {
  const { formatMessage } = useIntl();
  const showSpaceSelect = useShowSpaceSelect();
  const pickers = useContextPickers({
    spaceId,
    folderId,
    projectInRoot,
    onChange,
    layout: 'pill',
  });
  const ready = !!pickers;

  useEffect(() => {
    onReadyChange?.(ready);
  }, [onReadyChange, ready]);

  // While they load, the labels show with a grey pill in each picker's place.
  if (!pickers) {
    const placeholder = (label: string, width: number) => (
      <div className={styles.placeholder}>
        <span className={styles.placeholderLabel}>{label}</span>
        <Skeleton width={width} height={24} radius="999px" />
      </div>
    );

    return (
      <div className={styles.row} aria-busy>
        {showSpaceSelect &&
          placeholder(
            formatMessage(contextMessages.spaceLabel),
            SPACE_PLACEHOLDER_WIDTH
          )}
        {placeholder(
          formatMessage(contextMessages.folderLabel),
          FOLDER_PLACEHOLDER_WIDTH
        )}
      </div>
    );
  }

  const { spacePicker, folderPicker, approvalWarning } = pickers;

  return (
    <div className={styles.pickers}>
      <div className={styles.row}>
        {spacePicker && <div className={styles.picker}>{spacePicker}</div>}
        <div className={styles.picker}>{folderPicker}</div>
      </div>

      {approvalWarning}
    </div>
  );
};

export default ProjectContextPickers;
