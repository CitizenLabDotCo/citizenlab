import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';

import Error, { TFieldName } from 'components/UI/Error';

import { SettingError } from '../fieldEditor';

type Props = {
  id?: string;
  error: SettingError | undefined;
  // Picks a message for the server's error code that is specific to the
  // attribute, where there is one.
  fieldName?: TFieldName;
};

const SettingErrorMessage = ({ id, error, fieldName }: Props) => {
  if (!error) return null;

  return (
    <Box id={id}>
      {error.message && (
        <Error
          marginTop="8px"
          marginBottom="8px"
          text={error.message}
          scrollIntoView={false}
        />
      )}
      {error.apiError && (
        <Error
          fieldName={fieldName}
          apiErrors={[error.apiError]}
          marginTop="8px"
          marginBottom="8px"
          scrollIntoView={false}
        />
      )}
    </Box>
  );
};

export default SettingErrorMessage;
