import React, { useRef } from 'react';

import Link from 'design-system/Link';
import UnstyledButton from 'design-system/UnstyledButton';

import { IFileAttachmentData } from 'api/file_attachments/types';
import useFileById from 'api/files/useFileById';

import useLocale from 'hooks/useLocale';
import useSortableItem from 'hooks/useSortableItem';

import { useIntl } from 'utils/cl-intl';
import { returnFileSize } from 'utils/fileUtils';

import messages from './components/messages';
import styles from './PanelFileAttachmentDisplay.module.css';
import 'design-system/tokens.css';

const DRAG_TYPE = 'FILE_ATTACHMENT';

interface Props {
  fileAttachment: IFileAttachmentData;
  index: number;
  moveRow: (fromIndex: number, toIndex: number) => void;
  dropRow: () => void;
  onRemove: () => void;
  disabled: boolean;
}

// The file type as residents know it, from the name: "PDF", "XLSX".
const fileType = (name: string) =>
  name.includes('.') ? name.split('.').pop()?.toUpperCase() : undefined;

// Figma Attachments row: the name, "type · size", then View and Delete. The
// order still changes by dragging a row, as before.
const PanelFileAttachmentDisplay = ({
  fileAttachment,
  index,
  moveRow,
  dropRow,
  onRemove,
  disabled,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const ref = useRef<HTMLLIElement | null>(null);
  const { data: file } = useFileById(fileAttachment.relationships.file.data.id);

  const { drag, drop, isDragging } = useSortableItem({
    type: DRAG_TYPE,
    item: { index },
    ref,
    moveRow,
    onDrop: dropRow,
    canDrag: !disabled,
  });

  drag(drop(ref));

  if (!file) return null;

  const { name, content, size } = file.data.attributes;
  const meta = [fileType(name), returnFileSize(size, locale)]
    .filter(Boolean)
    .join(' · ');

  return (
    <li
      ref={ref}
      className={styles.row}
      data-disabled={disabled}
      data-dragging={isDragging}
    >
      <div className={styles.text}>
        <p className={styles.name} title={name}>
          {name}
        </p>
        <p className={styles.meta}>{meta}</p>
      </div>
      <Link href={content.url} target="_blank" rel="noopener noreferrer">
        {formatMessage(messages.viewFile)}
      </Link>
      <UnstyledButton
        className={styles.delete}
        aria-label={formatMessage(messages.deleteFileAriaLabel, {
          fileName: name,
        })}
        isDisabled={disabled}
        onPress={onRemove}
      >
        {formatMessage(messages.deleteFile)}
      </UnstyledButton>
    </li>
  );
};

export default PanelFileAttachmentDisplay;
