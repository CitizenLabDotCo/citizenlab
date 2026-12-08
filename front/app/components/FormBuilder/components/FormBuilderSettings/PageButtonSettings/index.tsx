import React, { useState } from 'react';

import {
  Box,
  Input,
  Toggle,
  Label,
  Text,
} from '@citizenlab/cl2-component-library';

import useLocalize from 'hooks/useLocalize';

import { SectionField } from 'components/admin/Section';
import ButtonWithLink from 'components/UI/ButtonWithLink';

import { useIntl } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';
import SettingInputMultiloc from '../inputs/SettingInputMultiloc';

import messages from './messages';

type Props = {
  editor: FieldEditor;
};

const PageButtonSettings = ({ editor }: Props) => {
  const { field, update, touch, error } = editor;
  const localize = useLocalize();
  const { formatMessage } = useIntl();

  const [useCustomButton, setUseCustomButton] = useState(
    !!field.page_button_link
  );
  const buttonLabel = localize(field.page_button_label_multiloc);

  return (
    <Box mb="16px" id="e2e-custom-button-toggle">
      <Toggle
        data-cy="e2e-use-custom-button"
        checked={useCustomButton}
        label={formatMessage(messages.useCustomButton)}
        onChange={() => {
          update({ page_button_label_multiloc: {}, page_button_link: '' });
          setUseCustomButton(!useCustomButton);
        }}
      />

      {useCustomButton && (
        <Box pt="20px">
          <Box mb="28px" data-cy="e2e-custom-button-link">
            <Label htmlFor={'page_button_link'}>
              {formatMessage(messages.buttonLink)}
            </Label>
            <Input
              id="page_button_link"
              type="text"
              value={field.page_button_link ?? ''}
              onChange={(page_button_link) => update({ page_button_link })}
            />
          </Box>

          <SectionField>
            <SettingInputMultiloc
              id="e2e-custom-button-label"
              maxCharCount={25}
              valueMultiloc={field.page_button_label_multiloc}
              onChange={(page_button_label_multiloc) =>
                update({ page_button_label_multiloc })
              }
              onBlur={() => touch('page_button_label_multiloc')}
              label={formatMessage(messages.buttonLabel)}
              error={error('page_button_label_multiloc')}
            />
          </SectionField>

          {buttonLabel && (
            <Box ml="auto" display="flex" gap="16px" mb="30px">
              <Text color="textSecondary" my="auto">
                {formatMessage(messages.preview)}
              </Text>
              <ButtonWithLink
                linkTo={field.page_button_link}
                openLinkInNewTab={true}
              >
                {buttonLabel}
              </ButtonWithLink>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};

export default PageButtonSettings;
