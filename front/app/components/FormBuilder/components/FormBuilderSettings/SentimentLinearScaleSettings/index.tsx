import React from 'react';

import { Box, Toggle } from '@citizenlab/cl2-component-library';
import { SupportedLocale } from 'typings';

import { useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';
import ScaleLabelInput from '../LinearAndRatingSettings/ScaleLabelsInput';

import messages from './messages';

interface Props {
  editor: FieldEditor;
  locales: SupportedLocale[];
  platformLocale: SupportedLocale;
}

const SentimentLinearScaleSettings = ({
  editor,
  platformLocale,
  locales,
}: Props) => {
  const { formatMessage } = useIntl();
  const { field, update } = editor;

  return (
    <Box mb="32px">
      <ScaleLabelInput
        editor={editor}
        platformLocale={platformLocale}
        locales={locales}
      />
      <Box mt="24px" mb="-20px">
        <Toggle
          checked={!!field.ask_follow_up}
          onChange={() => update({ ask_follow_up: !field.ask_follow_up })}
          label={formatMessage(messages.askFollowUpToggleLabel)}
        />
      </Box>
    </Box>
  );
};

export default SentimentLinearScaleSettings;
