import React from 'react';

import FileChip from 'design-system/FileChip';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';
import { returnFileSize } from 'utils/fileUtils';

import messages from './messages';
import { FileError, QuestionFile } from './questionFiles';

const ERROR_MESSAGES: Record<FileError, typeof messages.fileWrongType> = {
  type: messages.fileWrongType,
  size: messages.fileTooLarge,
  failed: messages.fileUploadFailed,
};

interface Props {
  files: QuestionFile[];
  onRemove: (key: string) => void;
}

// The files waiting in the composer, each as a chip.
const ComposerFiles = ({ files, onRemove }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();

  return (
    <>
      {files.map((file) => (
        <FileChip
          key={file.key}
          name={file.name}
          state={file.state}
          detail={
            file.state === 'uploading'
              ? formatMessage(messages.fileUploading)
              : file.state === 'error'
              ? formatMessage(ERROR_MESSAGES[file.error])
              : returnFileSize(file.size, locale)
          }
          removeLabel={formatMessage(
            file.state === 'uploading'
              ? messages.cancelUpload
              : messages.removeFile,
            { name: file.name }
          )}
          onRemove={() => onRemove(file.key)}
        />
      ))}
    </>
  );
};

export default ComposerFiles;
