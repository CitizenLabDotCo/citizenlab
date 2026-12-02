import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Box, stylingConsts, colors } from '@citizenlab/cl2-component-library';
import { useQueryClient } from '@tanstack/react-query';
import { isEqual } from 'lodash-es';
import { FocusOn } from 'react-focus-on';

import { constructFlatCustomFields } from 'api/custom_fields/constructFlatCustomFields';
import customFieldsKeys from 'api/custom_fields/keys';
import {
  ICustomFieldInputType,
  ICustomFieldSettingsTab,
  IFlatCreateCustomField,
  IFlatCustomField,
} from 'api/custom_fields/types';
import useFormCustomFields from 'api/custom_fields/useCustomFields';
import useUpdateCustomField from 'api/custom_fields/useUpdateCustomFields';
import { isNewCustomFieldObject } from 'api/custom_fields/util';
import useCustomForm from 'api/custom_form/useCustomForm';
import { IPhaseData } from 'api/phases/types';

import useLocale from 'hooks/useLocale';

import useAiAssistantEnabled from 'components/AiAssistant/useAiAssistantEnabled';
import useLatestConversation from 'components/AiAssistant/useLatestConversation';
import EditingLock from 'components/FormBuilder/components/EditingLock';
import FormBuilderSettings from 'components/FormBuilder/components/FormBuilderSettings';
import FormBuilderToolbox from 'components/FormBuilder/components/FormBuilderToolbox';
import FormBuilderTopBar from 'components/FormBuilder/components/FormBuilderTopBar';
import FormFields from 'components/FormBuilder/components/FormFields';
import { FieldActions } from 'components/FormBuilder/components/FormFields/types';
import SurveyAssistant from 'components/FormBuilder/components/SurveyAssistant';
import surveyAssistantMessages from 'components/FormBuilder/components/SurveyAssistant/messages';
import HelmetIntl from 'components/HelmetIntl';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';
import { type TypedLinkProps } from 'utils/cl-router/Link';
import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
import { useSearch } from 'utils/router';

import { DragAndDrop, Drop } from '../components/DragAndDrop';
import { pageDNDType } from '../components/FormFields/constants';
import FormStatus from '../components/FormStatus';
import messages from '../messages';
import { ResolvedFormBuilderConfig } from '../utils';

import {
  PanelState,
  closeIfSelected,
  closePanel,
  closedPanel,
  selectField,
} from './panel';
import {
  BuilderField,
  adoptSavedFields,
  deleteField,
  findIndexByUid,
  insertField,
  newUid,
  removeLogicTargeting,
  replaceField,
  toBuilderFields,
} from './state';
import {
  DragAndDropResult,
  applyDrop,
  createValidationSchema,
  createNewField,
  transformFieldForSubmission,
} from './utils';
import {
  SaveErrors,
  ValidationErrorsByUid,
  fieldsWithVisibleErrors,
  mapServerErrors,
  noSaveErrors,
  serverErrorsFor,
  validateFields,
} from './validation';

type FormEditProps = {
  initialFields: IFlatCustomField[];
  builderConfig: ResolvedFormBuilderConfig;
  totalSubmissions: number;
  viewFormLink: TypedLinkProps;
  phase: IPhaseData;
};

const toNewBuilderField = (
  field: IFlatCreateCustomField
): BuilderField | null =>
  isNewCustomFieldObject(field) ? { ...field, uid: newUid() } : null;

const FormEdit = ({
  initialFields,
  builderConfig,
  totalSubmissions,
  viewFormLink,
  phase,
}: FormEditProps) => {
  const phaseId = phase.id;
  const projectId = phase.relationships.project.data.id;
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const queryClient = useQueryClient();

  // The builder's fields. Rows, the toolbox and the settings panel all read
  // and change them here.
  const [fields, setFields] = useState<BuilderField[]>(() =>
    toBuilderFields(initialFields)
  );
  // The fields as last loaded or saved, to tell whether there are changes.
  const [savedFields, setSavedFields] = useState<BuilderField[]>(fields);

  const [panel, setPanel] = useState<PanelState>(closedPanel);
  const { selection, visitedUids } = panel;
  // Set by a failed save, cleared by a successful one: until then every
  // validation error shows, not only those of fields and inputs that were left.
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveErrors, setSaveErrors] = useState<SaveErrors>(noSaveErrors);

  const [successMessageIsVisible, setSuccessMessageIsVisible] = useState(false);
  const [autosaveEnabled, setAutosaveEnabled] = useState(true);
  // The state shows the save (spinner, editing lock) once React re-renders.
  // The ref changes at once, so a second save() called before that re-render
  // still sees the first one and doesn't send a request of its own.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  // The form is being fetched again to replace the fields, after it was
  // changed elsewhere (AI assistant, schema editor).
  const [reloading, setReloading] = useState(false);

  const assistantEnabled =
    useAiAssistantEnabled() &&
    phase.attributes.participation_method === 'native_survey';
  const { conversation: assistantConversation } = useLatestConversation(
    { surfaceKey: 'survey_builder', subjectId: phaseId },
    { enabled: assistantEnabled }
  );
  const assistantStatus = assistantConversation?.data.attributes.status;
  // Editing by hand meanwhile would make the assistant's proposed change stale.
  const lockedByAssistant =
    assistantStatus === 'running' || assistantStatus === 'awaiting_user';
  // Nothing may change between sending a save and taking over its result.
  const locked = lockedByAssistant || isSubmitting || reloading;

  const { mutateAsync: updateFormCustomFields } = useUpdateCustomField();
  const { refetch: refetchServerFields } = useFormCustomFields({
    projectId,
    phaseId,
  });
  const { data: customForm, refetch: refetchCustomForm } = useCustomForm(phase);

  // Set the form opened at date from the API date only when the form is first loaded
  const [formOpenedAt, setFormOpenedAt] = useState<string | undefined>();
  useEffect(() => {
    if (!formOpenedAt && customForm?.data.attributes.opened_at) {
      setFormOpenedAt(customForm.data.attributes.opened_at);
    }
  }, [formOpenedAt, customForm]);

  const reload = async () => {
    setReloading(true);
    try {
      // Also refetches the other field lists, like the builder's own.
      queryClient.invalidateQueries({ queryKey: customFieldsKeys.lists() });
      // Joins the builder's refetch that the invalidation started.
      const { data } = await refetchServerFields({ cancelRefetch: false });
      const reloaded = data && constructFlatCustomFields(data);
      if (reloaded) {
        const builderFields = toBuilderFields(reloaded);
        setFields(builderFields);
        setSavedFields(builderFields);
      } else {
        setSaveErrors({ ...noSaveErrors, general: true });
      }
    } finally {
      setReloading(false);
    }
  };

  const schema = useMemo(
    () => createValidationSchema(formatMessage),
    [formatMessage]
  );
  const validationErrors: ValidationErrorsByUid = useMemo(
    () => validateFields(fields, schema),
    [fields, schema]
  );
  const isDirty = useMemo(
    () => !isEqual(fields, savedFields),
    [fields, savedFields]
  );

  const uidsWithErrors = useMemo(
    () =>
      fieldsWithVisibleErrors({
        fields,
        validationErrors,
        saveErrors,
        saveFailed,
        visitedUids,
      }),
    [fields, validationErrors, saveErrors, saveFailed, visitedUids]
  );
  const hasErrors =
    uidsWithErrors.size > 0 || saveErrors.general || saveErrors.staleData;

  const selectedField = selection
    ? fields.find((field) => field.uid === selection.uid)
    : undefined;

  const select = useCallback(
    (uid: string, tab: ICustomFieldSettingsTab = 'content') => {
      setPanel((current) => selectField(current, uid, tab));
    },
    []
  );

  // Remove copy_from param on save to avoid overwriting a saved survey when reloading
  const searchParams = useSearch({ strict: false });
  const resetCopyFrom = () => {
    if (searchParams.copy_from !== undefined) {
      updateSearchParams({ copy_from: undefined });
    }
  };

  const save = async (saveType: 'auto' | 'manual') => {
    if (isSubmittingRef.current) return;
    const sent = fields;
    setSuccessMessageIsVisible(false);

    // Invalid fields get highlighted once a save was attempted.
    if (Object.keys(validateFields(sent, schema)).length > 0) {
      setSaveFailed(true);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const response = await updateFormCustomFields({
        projectId,
        phaseId,
        customFields: sent.map((field) =>
          transformFieldForSubmission(field, sent)
        ),
        customForm: {
          saveType,
          openedAt: formOpenedAt,
          fieldsLastUpdatedAt:
            customForm?.data.attributes.fields_last_updated_at,
        },
      });
      // The next save has to send the form's new fields_last_updated_at.
      await refetchCustomForm();

      const saved = constructFlatCustomFields(response);
      if (saved) {
        const savedBuilderFields = adoptSavedFields(sent, saved);
        setFields(savedBuilderFields);
        setSavedFields(savedBuilderFields);
      } else {
        setSavedFields(sent);
      }
      setSaveFailed(false);
      setSaveErrors(noSaveErrors);
      setSuccessMessageIsVisible(true);
      resetCopyFrom();
      // Last, so a failed reload's error isn't cleared by the lines above.
      if (!saved) await reload();
    } catch (error) {
      setSaveFailed(true);
      setSaveErrors(mapServerErrors(error, sent));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const closeSettings = (triggerAutosave?: boolean) => {
    setPanel(closePanel);

    if (
      triggerAutosave &&
      autosaveEnabled &&
      totalSubmissions === 0 &&
      isDirty
    ) {
      save('auto');
    }
  };

  const onFieldChange = useCallback(
    (uid: string, changes: Partial<BuilderField>) => {
      setFields((fields) =>
        replaceField(fields, uid, (field) => ({ ...field, ...changes }))
      );
    },
    []
  );

  // Every row gets these: they must stay the same object, or every memoized
  // row re-renders on every change.
  const fieldActions: FieldActions = useMemo(
    () => ({
      onEdit: select,
      onDelete: (uid) => {
        setFields((fields) => deleteField(fields, uid));
        setPanel((current) => closeIfSelected(current, uid));
      },
      onDeletePageAndLogic: (uid) => {
        setFields((fields) => {
          const page = fields.find((field) => field.uid === uid);
          if (!page) return fields;
          return deleteField(removeLogicTargeting(fields, page), uid);
        });
        setPanel((current) => closeIfSelected(current, uid));
      },
      onInsertAfter: (uid, field) => {
        const newField = toNewBuilderField(field);
        if (!newField) return;
        setFields((fields) =>
          insertField(fields, findIndexByUid(fields, uid) + 1, newField)
        );
      },
    }),
    [select]
  );

  const createField = (type: ICustomFieldInputType) => {
    return toNewBuilderField(createNewField(type, locale, formatMessage));
  };

  const reorderFields = (result: DragAndDropResult) => {
    const dropped = applyDrop({
      result,
      fields,
      builtInFields: builderConfig.builtInFields,
      createField,
    });
    if (!dropped) return;
    setFields(dropped.fields);
    if (dropped.selectUid) select(dropped.selectUid);
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      w="100%"
      zIndex="10000"
      position="fixed"
      bgColor={colors.background}
      h="100vh"
      data-cy="e2e-survey-form-builder"
    >
      <HelmetIntl title={messages.helmetTitle} />
      <FocusOn>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save('manual');
          }}
        >
          <FormBuilderTopBar
            isSubmitting={isSubmitting}
            builderConfig={builderConfig}
            viewFormLink={viewFormLink}
            autosaveEnabled={autosaveEnabled}
            setAutosaveEnabled={setAutosaveEnabled}
            phaseId={phaseId}
            onFormSave={reload}
            isDirty={isDirty}
            customFields={fields}
            locked={lockedByAssistant}
          />
          <DragAndDrop onDragEnd={reorderFields}>
            <Drop id="droppable" type={pageDNDType}>
              <Box mt={`${stylingConsts.menuHeight}px`} display="flex">
                <Box width="210px">
                  <EditingLock locked={locked}>
                    <FormBuilderToolbox
                      fields={fields}
                      builderConfig={builderConfig}
                    />
                  </EditingLock>
                </Box>
                <Box
                  flex="1.8"
                  border={`1px solid ${colors.grey400}`}
                  overflowY="auto"
                  zIndex="2"
                  margin="0px"
                  paddingBottom="100px"
                  height={`calc(100vh - ${stylingConsts.menuHeight}px)`}
                  px="30px"
                >
                  <Box mt="16px">
                    <FormStatus
                      successMessageIsVisible={successMessageIsVisible}
                      setSuccessMessageIsVisible={setSuccessMessageIsVisible}
                      isSubmitting={isSubmitting}
                      builderConfig={builderConfig}
                      projectId={projectId}
                      phaseId={phaseId}
                      isDirty={isDirty}
                      hasErrors={hasErrors}
                      staleData={saveErrors.staleData}
                    />
                    {lockedByAssistant && (
                      <Warning mb="16px">
                        {formatMessage(surveyAssistantMessages.editingLocked2)}
                      </Warning>
                    )}
                    <EditingLock locked={locked}>
                      <FormFields
                        fields={fields}
                        selectedUid={selectedField?.uid}
                        uidsWithErrors={uidsWithErrors}
                        builderConfig={builderConfig}
                        actions={fieldActions}
                      />
                    </EditingLock>
                  </Box>
                </Box>
                <Box flex={selectedField || assistantEnabled ? '1' : '0'}>
                  {selection && selectedField && (
                    <EditingLock locked={locked}>
                      <FormBuilderSettings
                        key={selectedField.uid}
                        field={selectedField}
                        fields={fields}
                        onChange={onFieldChange}
                        currentTab={selection.tab}
                        setCurrentTab={(tab) => select(selectedField.uid, tab)}
                        validationErrors={validationErrors[selectedField.uid]}
                        serverErrors={serverErrorsFor(
                          saveErrors,
                          selectedField
                        )}
                        showAllErrors={saveFailed}
                        closeSettings={closeSettings}
                        builderConfig={builderConfig}
                      />
                    </EditingLock>
                  )}
                  {/* Hidden, not unmounted, so a typed request survives editing a field. */}
                  {assistantEnabled && (
                    <Box display={selectedField ? 'none' : 'block'}>
                      <SurveyAssistant
                        phaseId={phaseId}
                        projectId={projectId}
                        onFormReplaced={() => {
                          resetCopyFrom();
                          setPanel(closedPanel);
                          reload();
                        }}
                      />
                    </Box>
                  )}
                </Box>
              </Box>
            </Drop>
          </DragAndDrop>
        </form>
      </FocusOn>
    </Box>
  );
};

export default FormEdit;
