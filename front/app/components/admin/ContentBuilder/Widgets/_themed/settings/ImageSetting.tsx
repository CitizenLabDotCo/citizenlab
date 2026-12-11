import React, { useState } from 'react';

import {
  Box,
  Button,
  Image,
  Label,
  Spinner,
  colors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';
import { UploadFile } from 'typings';

import useAddContentBuilderImage from 'api/content_builder_images/useAddContentBuilderImage';

import { IMAGE_UPLOADING_EVENT } from 'components/admin/ContentBuilder/constants';
import Error from 'components/UI/Error';
import ImagesDropzone from 'components/UI/ImagesDropzone';

import { useIntl } from 'utils/cl-intl';
import eventEmitter from 'utils/eventEmitter';

import messages from '../messages';
import { ThemedImage } from '../props';

const PREVIEW_WIDTH = '160px';

interface Props {
  id: string;
  image: ThemedImage | null;
  onChange: (image: ThemedImage | null) => void;
}

// One image of a themed widget, uploaded as the builder's other images are. A removed image
// is stored as null.
const ImageSetting = ({ id, image, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const { mutateAsync: addContentBuilderImage } = useAddContentBuilderImage();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);

  const handleAdd = async (uploadedFiles: UploadFile[]) => {
    setUploadFailed(false);
    setIsUploading(true);
    // Blocks saving the layout while the upload is in flight, so it can never be saved
    // while the image it points to still has no url.
    eventEmitter.emit(IMAGE_UPLOADING_EVENT, true);

    try {
      const response = await addContentBuilderImage(uploadedFiles[0].base64);
      onChange({
        dataCode: response.data.attributes.code,
        imageUrl: response.data.attributes.image_url,
      });
    } catch {
      setUploadFailed(true);
    } finally {
      setIsUploading(false);
      eventEmitter.emit(IMAGE_UPLOADING_EVENT, false);
    }
  };

  return (
    <Box>
      <Label htmlFor={id}>{formatMessage(messages.image)}</Label>
      {image ? (
        <Box display="flex" alignItems="center" gap="12px">
          <Box
            flex="0 0 auto"
            w={PREVIEW_WIDTH}
            border={`1px solid ${colors.borderDark}`}
            borderRadius={stylingConsts.borderRadius}
            overflow="hidden"
          >
            <Image
              src={image.imageUrl}
              alt={formatMessage(messages.imagePreviewAlt)}
              w="100%"
            />
          </Box>
          <Button
            id={`${id}-remove`}
            type="button"
            buttonStyle="text"
            icon="delete"
            p="0px"
            onClick={() => onChange(null)}
          >
            {formatMessage(messages.removeImage)}
          </Button>
        </Box>
      ) : isUploading ? (
        <Box
          w={PREVIEW_WIDTH}
          h={PREVIEW_WIDTH}
          display="flex"
          alignItems="center"
          justifyContent="center"
          border={`1px dashed ${colors.borderDark}`}
          borderRadius={stylingConsts.borderRadius}
        >
          <Spinner />
        </Box>
      ) : (
        <ImagesDropzone
          id={id}
          images={[]}
          imagePreviewRatio={1}
          maxImagePreviewWidth={PREVIEW_WIDTH}
          label={formatMessage(messages.uploadImage)}
          acceptedFileTypes={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }}
          onAdd={handleAdd}
          onRemove={() => onChange(null)}
        />
      )}
      {uploadFailed && (
        <Error text={formatMessage(messages.imageUploadError)} />
      )}
    </Box>
  );
};

export default ImageSetting;
