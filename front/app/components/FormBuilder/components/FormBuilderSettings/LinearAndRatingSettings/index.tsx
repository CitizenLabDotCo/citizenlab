import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { SupportedLocale } from 'typings';

import { FieldEditor } from '../fieldEditor';

import RangeInput from './RangeInput';
import ScaleLabelInput from './ScaleLabelsInput';

interface Props {
  editor: FieldEditor;
  // Whether rules use answers above this maximum, which lowering it deletes.
  isAboveInLogic: (maximum: number) => boolean;
  locales: SupportedLocale[];
  platformLocale: SupportedLocale;
}

const LinearAndRatingSettings = ({
  editor,
  isAboveInLogic,
  platformLocale,
  locales,
}: Props) => {
  const inputType = editor.field.input_type;

  return (
    <>
      <Box mb="16px">
        <RangeInput editor={editor} isAboveInLogic={isAboveInLogic} />
      </Box>
      {(inputType === 'matrix_linear_scale' ||
        inputType === 'linear_scale') && (
        <Box mb="32px">
          <ScaleLabelInput
            editor={editor}
            platformLocale={platformLocale}
            locales={locales}
          />
        </Box>
      )}
    </>
  );
};

export default LinearAndRatingSettings;
