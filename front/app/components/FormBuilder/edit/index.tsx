import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Box,
  Spinner,
  stylingConsts,
  colors,
} from '@citizenlab/cl2-component-library';
import { useQueryClient } from '@tanstack/react-query';
import { isEqual } from 'lodash-es';
import { createPortal } from 'react-dom';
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
import usePhase from 'api/phases/usePhase';
import useSubmissionsCount from 'api/submission_count/useSubmissionCount';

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
import { isNilOrError } from 'utils/helperUtils';
import { useParams, useSearch } from 'utils/router';

import { DragAndDrop, Drop } from '../components/DragAndDrop';
import { pageDNDType } from '../components/FormFields/constants';
import FormStatus from '../components/FormStatus';
import messages from '../messages';
import {
  FormBuilderConfig,
  ResolvedFormBuilderConfig,
  resolveFormBuilderConfig,
} from '../utils';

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
  getReorderedFields,
  DragAndDropResult,
  getNestedGroupData,
  createValidationSchema,
  createNewField,
  transformFieldForSubmission,
  calculateDropTargetIndex,
  enableBuiltInField,
} from './utils';
import {
  SaveErrors,
  ValidationErrorsByUid,
  mapServerErrors,
  noSaveErrors,
  serverErrorsFor,
  validateFields,
} from './validation';

type Selection = { uid: string; tab: ICustomFieldSettingsTab };

type PanelState = {
  // The field whose settings are open, and on which tab.
  selection: Selection | undefined;
  // Fields the admin opened and left; their errors show on the canvas.
  visitedUids: ReadonlySet<string>;
};

const markLeft = ({ selection, visitedUids }: PanelState) =>
  selection ? new Set(visitedUids).add(selection.uid) : visitedUids;

const deselect = (panel: PanelState, uid: string): PanelState =>
  panel.selection?.uid === uid ? { ...panel, selection: undefined } : panel;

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

  // One state, so selecting a field can mark the one it leaves as visited in
  // a single update.
  const [panel, setPanel] = useState<PanelState>({
    selection: undefined,
    visitedUids: new Set(),
  });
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

  const uidsWithErrors: ReadonlySet<string> = useMemo(() => {
    const uids = new Set<string>();
    fields.forEach((field) => {
      if (
        validationErrors[field.uid] &&
        (saveFailed || visitedUids.has(field.uid))
      ) {
        uids.add(field.uid);
      }
    });
    fields.forEach((field) => {
      if (serverErrorsFor(saveErrors, field)) uids.add(field.uid);
    });
    return uids;
  }, [fields, validationErrors, saveFailed, visitedUids, saveErrors]);
  const hasErrors =
    uidsWithErrors.size > 0 || saveErrors.general || saveErrors.staleData;

  const selectedField = selection
    ? fields.find((field) => field.uid === selection.uid)
    : undefined;

  const select = useCallback(
    (uid: string, tab: ICustomFieldSettingsTab = 'content') => {
      setPanel((current) => ({
        selection: { uid, tab },
        visitedUids:
          current.selection?.uid === uid
            ? current.visitedUids
            : markLeft(current),
      }));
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
    setPanel((current) => ({
      selection: undefined,
      visitedUids: markLeft(current),
    }));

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

  const fieldActions: FieldActions = useMemo(
    () => ({
      onEdit: select,
      onDelete: (uid) => {
        setFields((fields) => deleteField(fields, uid));
        setPanel((current) => deselect(current, uid));
      },
      onDeletePageAndLogic: (uid) => {
        setFields((fields) => {
          const page = fields.find((field) => field.uid === uid);
          if (!page) return fields;
          return deleteField(removeLogicTargeting(fields, page), uid);
        });
        setPanel((current) => deselect(current, uid));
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
    if (isNilOrError(locale)) return null;
    return toNewBuilderField(createNewField(type, locale, formatMessage));
  };

  const reorderFields = (result: DragAndDropResult) => {
    const nestedGroupData = getNestedGroupData(fields);

    // Toolbox drags create a new field or enable a built-in field.
    if (result.draggableId.startsWith('toolbox_')) {
      const fieldTypeOrKey = result.draggableId.replace('toolbox_', '');
      const builtInField = fields.find(
        (field) =>
          field.key === fieldTypeOrKey &&
          builderConfig.builtInFields.some((key) => key === fieldTypeOrKey)
      );

      if (builtInField) {
        const enabled = enableBuiltInField(
          fieldTypeOrKey,
          fields,
          result,
          nestedGroupData
        );
        if (enabled) {
          setFields(enabled);
          select(builtInField.uid);
        }
        return;
      }

      // Toolbox items that aren't built-in fields are named after input types.
      const newField = createField(fieldTypeOrKey as ICustomFieldInputType);
      const targetIndex = calculateDropTargetIndex(
        result,
        fields,
        nestedGroupData
      );
      if (newField && targetIndex !== null) {
        setFields(insertField(fields, targetIndex, newField));
        select(newField.uid);
      }
      return;
    }

    const reorderedFields = getReorderedFields(result, nestedGroupData);
    if (reorderedFields) {
      setFields(reorderedFields);
    }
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
                <Box
                  flex={
                    !isNilOrError(selectedField) || assistantEnabled ? '1' : '0'
                  }
                >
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
                          setPanel((current) => ({
                            ...current,
                            selection: undefined,
                          }));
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

type FormBuilderPageProps = {
  builderConfig: FormBuilderConfig;
  formCustomFields: IFlatCustomField[] | undefined | Error;
  goBackUrl: string;
  viewFormLink: TypedLinkProps;
};

const FormBuilderPage = ({
  builderConfig,
  formCustomFields,
  goBackUrl,
  viewFormLink,
}: FormBuilderPageProps) => {
  const modalPortalElement = document.getElementById('modal-portal');
  const { phaseId } = useParams({ strict: false });
  const { data: submissionCount } = useSubmissionsCount({
    phaseId,
  });
  const { data: phase } = usePhase(phaseId);
  const resolvedBuilderConfig = useMemo(
    () =>
      phase
        ? resolveFormBuilderConfig(builderConfig, phase.data, goBackUrl)
        : undefined,
    [builderConfig, phase, goBackUrl]
  );

  if (!phase || !resolvedBuilderConfig) {
    return null;
  }

  if (isNilOrError(formCustomFields) || isNilOrError(submissionCount)) {
    return <Spinner />;
  }

  return modalPortalElement
    ? createPortal(
        <FormEdit
          initialFields={formCustomFields}
          phase={phase.data}
          builderConfig={resolvedBuilderConfig}
          totalSubmissions={submissionCount.data.attributes.totalSubmissions}
          viewFormLink={viewFormLink}
        />,
        modalPortalElement
      )
    : null;
};

export default FormBuilderPage;
