import React, { useEffect, useMemo } from 'react';

import {
  Box,
  Title,
  Text,
  stylingConsts,
  colors,
} from '@citizenlab/cl2-component-library';
import { cloneDeep } from 'lodash-es';
import { FieldValues, FormProvider, useForm } from 'react-hook-form';

import { ICustomFieldSettingsTab } from 'api/custom_fields/types';

import {
  BuilderField,
  isBuilderField,
} from 'components/FormBuilder/edit/state';
import { createValidationSchema } from 'components/FormBuilder/edit/utils';
import {
  ServerFieldErrors,
  createFieldResolver,
} from 'components/FormBuilder/edit/validation';
import { getTranslatedStringKey } from 'components/FormBuilder/fieldLabels';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';
import CloseIconButton from 'components/UI/CloseIconButton';

import { trackEventByName } from 'utils/analytics';
import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../messages';
import tracks from '../tracks';

import ContentSettings from './ContentSettings';
import LogicSettings from './LogicSettings';
import PrintSupportTooltip from './PrintSupportTooltip';

interface Props {
  // The panel edits this field in its own form, which takes the field's
  // values when the panel opens and reports every change through onChange.
  field: BuilderField;
  // All of the builder's fields. Validation and the logic tab need them:
  // logic targets depend on the other fields.
  fields: BuilderField[];
  onChange: (field: BuilderField) => void;
  currentTab: ICustomFieldSettingsTab;
  setCurrentTab: (tab: ICustomFieldSettingsTab) => void;
  // Errors the server returned for this field on the last save.
  serverErrors?: ServerFieldErrors;
  // Goes up with each failed save, so the panel shows its validation errors.
  saveAttempts: number;
  closeSettings: (triggerAutosave?: boolean) => void;
  builderConfig: ResolvedFormBuilderConfig;
}

const FormBuilderSettings = ({
  field,
  fields,
  onChange,
  currentTab,
  setCurrentTab,
  serverErrors,
  saveAttempts,
  closeSettings,
  builderConfig,
}: Props) => {
  const { formatMessage } = useIntl();
  const schema = useMemo(
    () => createValidationSchema(formatMessage),
    [formatMessage]
  );
  // useForm takes its options again on every render, so validation always
  // sees the current fields.
  const resolver = useMemo(
    () => createFieldResolver(fields, schema),
    [fields, schema]
  );
  // Untyped like the inputs in components/HookForm, which take a field name.
  const methods = useForm<FieldValues>({
    mode: 'onBlur',
    defaultValues: field,
    resolver,
  });
  const { watch, getValues, setError, trigger } = methods;

  useEffect(() => {
    const subscription = watch(() => {
      // getValues returns the form's own object, which it keeps changing.
      const values = cloneDeep(getValues());
      if (isBuilderField(values)) onChange(values);
    });
    return () => subscription.unsubscribe();
  }, [watch, getValues, onChange]);

  useEffect(() => {
    if (saveAttempts > 0) trigger();
  }, [saveAttempts, trigger]);

  useEffect(() => {
    if (!serverErrors) return;
    Object.entries(serverErrors).forEach(([name, error]) => {
      setError(name, error);
    });
  }, [serverErrors, setError]);

  const fieldType = watch('input_type');
  const translatedStringKey = getTranslatedStringKey(fieldType, field.key);
  const tabNotActiveBorder = `1px solid ${colors.grey400}`;
  const tabActiveBorder = `4px solid ${colors.primary}`;

  const getShowTabbedSettings = () => {
    const isFieldWithLogicTab = [
      'linear_scale',
      'select',
      'rating',
      'page',
    ].includes(fieldType);

    // For backwards compatibility (pre-2026), we only show the logic tab for multiselect/multiselect_image if they already have logic.
    const fieldHasLogic = field.logic.rules && field.logic.rules.length > 0;
    const isMultiselectWithLogic =
      ['multiselect', 'multiselect_image'].includes(fieldType) &&
      fieldHasLogic &&
      field.created_at < '2026-01-18';

    const isFormEndPage = fieldType === 'page' && field.key === 'form_end';

    return (isFieldWithLogicTab || isMultiselectWithLogic) && !isFormEndPage;
  };

  const showTabbedSettings = getShowTabbedSettings();

  return (
    <FormProvider {...methods}>
      <Box
        right="0"
        top={`${stylingConsts.menuHeight}px`}
        bottom="0"
        zIndex="99999"
        p="20px"
        w="100%"
        background="white"
        boxShadow="-2px 0px 1px 0px rgba(0, 0, 0, 0.06)"
        overflowY="auto"
        overflowX="hidden"
        height={`calc(100vh - ${stylingConsts.menuHeight}px)`}
      >
        <Box
          position="absolute"
          right="10px"
          data-cy="e2e-form-builder-close-settings"
        >
          <CloseIconButton
            a11y_buttonActionMessage={messages.close}
            onClick={() => {
              trackEventByName(tracks.formFieldSettingsCloseButtonClicked);
              closeSettings(true);
            }}
            iconColor={colors.textSecondary}
            iconColorOnHover={'#000'}
          />
        </Box>
        {translatedStringKey && (
          <Box display="flex">
            <Box>
              <Title variant="h4" as="h2" mb="8px">
                <FormattedMessage {...translatedStringKey} />
              </Title>
            </Box>
            <Box pt="16px" ml="8px">
              <PrintSupportTooltip fieldType={fieldType} />
            </Box>
          </Box>
        )}
        {showTabbedSettings && builderConfig.isLogicEnabled && (
          <Box display="flex" width="100%" mb="40px">
            <Box
              flexGrow={1}
              borderBottom={
                currentTab === 'content' ? tabActiveBorder : tabNotActiveBorder
              }
              onClick={() => {
                setCurrentTab('content');
              }}
              style={{ cursor: 'pointer' }}
            >
              <Text mb="12px" textAlign="center" color="coolGrey600">
                <FormattedMessage {...messages.content} />
              </Text>
            </Box>
            <Box
              flexGrow={1}
              borderBottom={
                currentTab === 'logic' ? tabActiveBorder : tabNotActiveBorder
              }
              onClick={() => {
                setCurrentTab('logic');
              }}
              style={{ cursor: 'pointer' }}
              data-cy="e2e-form-builder-logic-tab"
            >
              <Text mb="12px" textAlign="center" color="coolGrey600">
                <FormattedMessage {...messages.logic} />
              </Text>
            </Box>
          </Box>
        )}
        {(!showTabbedSettings ||
          !builderConfig.isLogicEnabled || // TODO: Fix this the next time the file is edited.
          // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
          (showTabbedSettings && currentTab === 'content')) && (
          <ContentSettings field={field} builderConfig={builderConfig} />
        )}
        {showTabbedSettings && currentTab === 'logic' && (
          <LogicSettings
            field={field}
            fields={fields}
            builderConfig={builderConfig}
          />
        )}
      </Box>
    </FormProvider>
  );
};

export default FormBuilderSettings;
