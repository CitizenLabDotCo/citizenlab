import React from 'react';

import Error, { TFieldName } from 'components/UI/Error';

import useFieldErrors from './useFieldErrors';

type Props = {
  name: string;
  fieldName?: TFieldName;
  scrollErrorIntoView?: boolean;
};

const FieldErrors = ({ name, fieldName, scrollErrorIntoView }: Props) => {
  const { validationError, apiError } = useFieldErrors(name);

  return (
    <>
      {validationError && (
        <Error
          id={`${name}-error`}
          marginTop="8px"
          marginBottom="8px"
          text={validationError}
          scrollIntoView={scrollErrorIntoView}
          liveRegion={false}
        />
      )}
      {apiError && (
        <Error
          id={`${name}-error`}
          fieldName={fieldName || (name as TFieldName)}
          apiErrors={apiError}
          marginTop="8px"
          marginBottom="8px"
          scrollIntoView={scrollErrorIntoView}
        />
      )}
    </>
  );
};

export default FieldErrors;
