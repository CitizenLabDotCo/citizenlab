import React from 'react';

import Icon from 'design-system/Icon';
import Link from 'design-system/Link';

import { FileAnswer, fileKind } from './answers';
import { fileIcon } from './fileIcon';
import styles from './SurveyResponseManager.module.css';
import useFileUrl from './useFileUrl';

interface Props {
  responseId: string;
  file: FileAnswer;
}

// A file answer in the response panel. Images show as a picture; images and
// PDFs open in a new tab, other files download.
const FilePreview = ({ responseId, file }: Props) => {
  const kind = fileKind(file.name);
  const url = useFileUrl(responseId, file);

  if (!url) {
    return <span className={styles.answerText}>{file.name}</span>;
  }

  return (
    <Link href={url} target="_blank" rel="noreferrer">
      <span className={styles.filePreview}>
        {kind === 'image' && (
          <img className={styles.previewImage} src={url} alt="" />
        )}
        <span className={styles.fileCell}>
          <Icon name={fileIcon(kind)} className={styles.fileIcon} />
          <span className={styles.fileName}>{file.name}</span>
        </span>
      </span>
    </Link>
  );
};

export default FilePreview;
