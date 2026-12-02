import React from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';

import useAppConfigurationLocales from 'hooks/useAppConfigurationLocales';
import useLocale from 'hooks/useLocale';

import { SectionField } from 'components/admin/Section';
import {
  getAdditionalSettings,
  ResolvedFormBuilderConfig,
} from 'components/FormBuilder/utils';

import { FormattedMessage } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { useParams } from 'utils/router';

import messages from '../../messages';
import AnswerFilterToggle from '../AnswerFilterToggle';
import AnswerVisibilityToggle from '../AnswerVisibilityToggle';
import { FieldEditor } from '../fieldEditor';
import FieldTypeSwitcher from '../FieldTypeSwitcher';
import SettingInputMultiloc from '../inputs/SettingInputMultiloc';
import SettingQuillMultiloc from '../inputs/SettingQuillMultiloc';
import SettingToggle from '../inputs/SettingToggle';

type ContentSettingsProps = {
  editor: FieldEditor;
  builderConfig: ResolvedFormBuilderConfig;
};

const ContentSettings = ({ editor, builderConfig }: ContentSettingsProps) => {
  const { field, update, touch, error } = editor;
  const { projectId } = useParams({ strict: false });

  const locales = useAppConfigurationLocales();
  const lockedAttributes = field.constraints?.locks?.attributes ?? [];
  const platformLocale = useLocale();
  const isFieldGrouping = field.input_type === 'page';

  const handleKeyDown = (event: React.KeyboardEvent) => {
    // Enter would otherwise submit, which closes the settings.
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  };

  if (!locales) {
    return null;
  }

  return (
    <Box mt="16px">
      {!isFieldGrouping && (
        <>
          <FieldTypeSwitcher editor={editor} />
          {!lockedAttributes.includes('title_multiloc') && (
            <SectionField>
              <SettingInputMultiloc
                id="e2e-title-multiloc"
                valueMultiloc={field.title_multiloc}
                onChange={(title_multiloc) => update({ title_multiloc })}
                onBlur={() => touch('title_multiloc')}
                label={<FormattedMessage {...messages.questionTitle} />}
                onKeyDown={handleKeyDown}
                error={error('title_multiloc')}
                fieldName="title_multiloc"
              />
            </SectionField>
          )}
          {field.input_type === 'topic_ids' && projectId && (
            <Text>
              <FormattedMessage
                {...messages.manageTagsExplanation}
                values={{
                  inputTagsLink: (
                    <Link
                      to="/admin/projects/$projectId/general/input-tags"
                      params={{ projectId }}
                      target="_blank"
                    >
                      <FormattedMessage {...messages.inputTagsPage} />
                    </Link>
                  ),
                }}
              />
            </Text>
          )}
          <SectionField>
            <SettingQuillMultiloc
              id="description_multiloc"
              valueMultiloc={field.description_multiloc}
              onChange={(description_multiloc) =>
                update({ description_multiloc })
              }
              onBlur={() => touch('description_multiloc')}
              error={error('description_multiloc')}
              fieldName="description_multiloc"
              label={
                <FormattedMessage {...messages.questionDescriptionOptional} />
              }
              noAlign={true}
              maxHeight="150px"
            />
          </SectionField>
        </>
      )}
      {getAdditionalSettings(editor, locales, platformLocale)}
      {!isFieldGrouping && (
        <SectionField id="e2e-required-toggle">
          <SettingToggle
            id="required"
            checked={field.required}
            onChange={(required) => update({ required })}
            error={error('required')}
            fieldName="required"
            disabled={lockedAttributes.includes('required')}
            label={<FormattedMessage {...messages.requiredToggleLabel} />}
            description={
              <FormattedMessage {...messages.requiredToggleDescription} />
            }
          />
        </SectionField>
      )}
      <AnswerVisibilityToggle editor={editor} builderConfig={builderConfig} />
      <AnswerFilterToggle editor={editor} />
    </Box>
  );
};

export default ContentSettings;
