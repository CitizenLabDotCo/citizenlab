import React, { ReactNode } from 'react';

import { Box, Text } from '@citizenlab/cl2-component-library';

import { IFlatCustomField } from 'api/custom_fields/types';

import useAppConfigurationLocales from 'hooks/useAppConfigurationLocales';
import useLocale from 'hooks/useLocale';

import { SectionField } from 'components/admin/Section';
import {
  getAdditionalSettings,
  hasAnswerOptions,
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
  // All of the builder's fields, to tell whether rules use an option.
  fields: IFlatCustomField[];
  // Goes under the answers of a question that has them, else at the bottom.
  logicButton?: ReactNode;
};

const ContentSettings = ({
  editor,
  builderConfig,
  fields,
  logicButton,
}: ContentSettingsProps) => {
  const { field, update, touch, error } = editor;
  const { projectId } = useParams({ strict: false });

  const locales = useAppConfigurationLocales();
  const lockedAttributes = field.constraints?.locks?.attributes ?? [];
  const platformLocale = useLocale();
  const isFieldGrouping = field.input_type === 'page';
  const logicBelowAnswers = hasAnswerOptions(field.input_type);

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
      {getAdditionalSettings(
        editor,
        locales,
        platformLocale,
        fields,
        logicBelowAnswers ? logicButton : undefined
      )}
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
      {!logicBelowAnswers && logicButton}
    </Box>
  );
};

export default ContentSettings;
