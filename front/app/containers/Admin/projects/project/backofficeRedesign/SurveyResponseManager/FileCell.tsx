import React from 'react';

import Icon from 'design-system/Icon';

import { FileAnswer, fileKind } from './answers';
import { fileIcon } from './fileIcon';
import styles from './SurveyResponseManager.module.css';
import useFileUrl from './useFileUrl';

interface Props {
  responseId: string;
  file: FileAnswer;
}

// A file answer in the list: a small picture for an image, else the file's
// name. The row opens the response, where the file opens.
const FileCell = ({ responseId, file }: Props) => {
  const kind = fileKind(file.name);
  // Only images need the file itself here.
  const url = useFileUrl(kind === 'image' ? responseId : undefined, file);

  return (
    <span className={styles.fileCell} title={file.name}>
      {url ? (
        <img className={styles.thumbnail} src={url} alt="" loading="lazy" />
      ) : (
        <Icon name={fileIcon(kind)} className={styles.fileIcon} />
      )}
      <span className={styles.fileName}>{file.name}</span>
    </span>
  );
};

export default FileCell;
