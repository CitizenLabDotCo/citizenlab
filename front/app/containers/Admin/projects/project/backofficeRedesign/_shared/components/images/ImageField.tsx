import React, { useState } from 'react';

import { UploadFile } from 'typings';

import Banner from 'design-system/Banner';
import DropZone from 'design-system/DropZone';
import Text from 'design-system/Text';

import imagesDropzoneMessages from 'components/UI/ImagesDropzone/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './ImageField.module.css';
import ImageFileRow from './ImageFileRow';
import {
  ACCEPTED_IMAGE_TYPES,
  isImageTooLarge,
  MAX_IMAGE_FILE_SIZE_MB,
  toUploadFile,
} from './imageUpload';
import 'design-system/tokens.css';

interface Props {
  label: string;
  image?: UploadFile;
  onChange: (image?: UploadFile) => void;
  acceptedFileTypes?: string[];
}

/** A labelled image picker: a drop zone, then the picked file's row. */
const ImageField = ({
  label,
  image,
  onChange,
  acceptedFileTypes = ACCEPTED_IMAGE_TYPES,
}: Props) => {
  const { formatMessage } = useIntl();
  const [tooLarge, setTooLarge] = useState(false);

  const addFile = async (files: File[]) => {
    const file = files.at(0);
    if (!file) return;

    const isTooLarge = isImageTooLarge(file);
    setTooLarge(isTooLarge);
    if (isTooLarge) return;

    onChange(await toUploadFile(file));
  };

  return (
    <div className={styles.field}>
      <Text as="span" variant="small" tone="secondary">
        {label}
      </Text>
      {image ? (
        <ImageFileRow
          image={image}
          thumbnail={image.base64}
          acceptedFileTypes={acceptedFileTypes}
          onReplace={onChange}
          onRemove={() => onChange(undefined)}
        />
      ) : (
        <DropZone
          aria-label={label}
          acceptedFileTypes={acceptedFileTypes}
          onSelect={addFile}
        />
      )}
      {tooLarge && (
        <Banner tone="error">
          {formatMessage(imagesDropzoneMessages.errorImageMaxSizeExceeded, {
            maxFileSize: MAX_IMAGE_FILE_SIZE_MB,
          })}
        </Banner>
      )}
    </div>
  );
};

export default ImageField;
