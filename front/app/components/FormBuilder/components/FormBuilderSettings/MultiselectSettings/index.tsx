import React from 'react';

import { FieldEditor } from '../fieldEditor';
import SelectCountSettings from '../SelectCountSettings';

import messages from './messages';

type Props = {
  editor: FieldEditor;
};

const MultiselectSettings = ({ editor }: Props) => (
  <SelectCountSettings
    editor={editor}
    messages={{
      limit: messages.limitNumberAnswers,
      limitTooltip: messages.limitNumberAnswersTooltip,
      minimum: messages.minimum,
      maximum: messages.maximum,
    }}
    inputIds={{ minimum: 'minimumInput', maximum: 'maximumInput' }}
    maxCount={editor.field.options?.length ?? 0}
  />
);

export default MultiselectSettings;
