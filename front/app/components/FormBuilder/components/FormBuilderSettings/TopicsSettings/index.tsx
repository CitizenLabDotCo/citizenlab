import React from 'react';

import { FieldEditor } from '../fieldEditor';
import SelectCountSettings from '../SelectCountSettings';

import messages from './messages';

type Props = {
  editor: FieldEditor;
};

const TopicsSettings = ({ editor }: Props) => (
  <SelectCountSettings
    editor={editor}
    messages={{
      limit: messages.limitNumberTags,
      limitTooltip: messages.limitNumberTagsTooltip,
      minimum: messages.minimum,
      maximum: messages.maximum,
    }}
    inputIds={{ minimum: 'minimumInput', maximum: 'maximumInput' }}
    dataCyPrefix="e2e-limit-topics"
  />
);

export default TopicsSettings;
