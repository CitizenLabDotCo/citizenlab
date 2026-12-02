import React from 'react';

import { FieldEditor } from '../fieldEditor';
import SelectCountSettings from '../SelectCountSettings';

import messages from './messages';

type Props = {
  editor: FieldEditor;
};

const PinCountSettings = ({ editor }: Props) => (
  <SelectCountSettings
    editor={editor}
    messages={{
      limit: messages.limitNumberPins,
      limitTooltip: messages.limitNumberPinsTooltip,
      minimum: messages.minimum,
      maximum: messages.maximum,
    }}
    inputIds={{ minimum: 'minimumPinsInput', maximum: 'maximumPinsInput' }}
    dataCyPrefix="e2e-pin-count"
  />
);

export default PinCountSettings;
