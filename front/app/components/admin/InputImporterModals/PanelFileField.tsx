import React from 'react';

import { useFormContext } from 'react-hook-form';

import DropZone from 'design-system/DropZone';
import IconButton from 'design-system/IconButton';
import Text from 'design-system/Text';

import fileMessages from 'components/UI/FileUploader/messages';

import { useIntl } from 'utils/cl-intl';
import { getBase64FromFile, returnFileSize } from 'utils/fileUtils';

import { IDEA_IMPORT_FILE_MAX_SIZE_MB } from './constants';
import messages from './messages';
import styles from './PanelImportModal.module.css';

interface Props {
  // MIME types the drop zone accepts.
  acceptedFileTypes: string[];
}

type PickedFile = { filename: string; base64: string; size: number };

const isPickedFile = (value: unknown): value is PickedFile =>
  typeof value === 'object' &&
  value !== null &&
  'filename' in value &&
  'base64' in value;

// The import modals' file: dropped or browsed, then shown with a remove button.
// It is stored as the old uploader stored it, with its base64 content.
const PanelFileField = ({ acceptedFileTypes }: Props) => {
  const { formatMessage, locale } = useIntl();
  const { watch, setValue, setError, clearErrors, trigger, formState } =
    useFormContext();
  const file: unknown = watch('file');
  const errorMessage = formState.errors.file?.message;

  const pick = async (files: File[]) => {
    const picked = files.at(0);
    if (!picked) return;
    if (picked.size / 1000000 > IDEA_IMPORT_FILE_MAX_SIZE_MB) {
      setError('file', {
        message: formatMessage(fileMessages.file_too_large, {
          maxSizeMb: IDEA_IMPORT_FILE_MAX_SIZE_MB,
        }),
      });
      return;
    }

    clearErrors('file');
    setValue('file', {
      filename: picked.name,
      base64: await getBase64FromFile(picked),
      size: picked.size,
    });
    trigger('file');
  };

  return (
    <div className={styles.file}>
      {isPickedFile(file) ? (
        <div className={styles.pickedFile}>
          <div>
            <Text variant="ui" tone="primary">
              {file.filename}
            </Text>
            <Text variant="small" tone="secondary">
              {returnFileSize(file.size, locale)}
            </Text>
          </div>
          <IconButton
            icon="trash-2-16"
            aria-label={formatMessage(messages.removeFile)}
            onPress={() => setValue('file', undefined)}
          />
        </div>
      ) : (
        <DropZone
          aria-label={formatMessage(messages.selectFile)}
          acceptedFileTypes={acceptedFileTypes}
          onSelect={pick}
        />
      )}
      {typeof errorMessage === 'string' && (
        <Text variant="small" tone="danger" role="alert">
          {errorMessage}
        </Text>
      )}
    </div>
  );
};

export default PanelFileField;
