import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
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

import { BuilderFieldsProvider } from './BuilderFieldsContext';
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
  FieldErrorsByUid,
  SaveErrors,
  mapServerErrors,
  noSaveErrors,
  validateFields,
} from './validation';

type Selection = { uid: string; tab: ICustomFieldSettingsTab };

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
  // them from here; the panel edits one field in its own form.
  const [fields, setFields] = useState<BuilderField[]>(() =>
    toBuilderFields(initialFields)
  );
  // The fields as last loaded or saved, to tell whether there are changes.
  const [savedFields, setSavedFields] = useState<BuilderField[]>(fields);
  // Goes up when the fields are replaced by the server's, so the open panel
  // starts again from the saved values.
  const [savedVersion, setSavedVersion] = useState(0);
  const fieldsRef = useRef(fields);
  useLayoutEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);
  const getFields = useCallback(() => fieldsRef.current, []);

  const [selection, setSelection] = useState<Selection | undefined>();
  // Fields the admin opened and left; their errors show on the canvas.
  const [visitedUids, setVisitedUids] = useState<ReadonlySet<string>>(
    new Set()
  );
  // Failed save attempts since the last successful save.
  const [saveAttempts, setSaveAttempts] = useState(0);
  const [saveErrors, setSaveErrors] = useState<SaveErrors>(noSaveErrors);
  // The fields as they were sent in the failed save: a field's server errors
  // show until it changes.
  const [fieldsWithSaveErrors, setFieldsWithSaveErrors] = useState<
    BuilderField[]
  >([]);

  const [successMessageIsVisible, setSuccessMessageIsVisible] = useState(false);
  const [autosaveEnabled, setAutosaveEnabled] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Synchronous, to prevent double clicks and autosaves during a save.
  const isSubmittingRef = useRef(false);
  // Set when the form was changed elsewhere (AI assistant, schema editor):
  // the fields are replaced by the next load that started after this time.
  const [reloadRequestedAt, setReloadRequestedAt] = useState<number | null>(
    null
  );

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
  const locked =
    lockedByAssistant || isSubmitting || reloadRequestedAt !== null;

  const { mutateAsync: updateFormCustomFields } = useUpdateCustomField();
  const {
    data: serverFields,
    dataUpdatedAt,
    isFetching,
  } = useFormCustomFields({ projectId, phaseId });
  const { data: customForm, refetch: refetchCustomForm } = useCustomForm(phase);

  // Set the form opened at date from the API date only when the form is first loaded
  const [formOpenedAt, setFormOpenedAt] = useState<string | undefined>();
  useEffect(() => {
    if (!formOpenedAt && customForm?.data.attributes.opened_at) {
      setFormOpenedAt(customForm.data.attributes.opened_at);
    }
  }, [formOpenedAt, customForm]);

  useEffect(() => {
    if (
      reloadRequestedAt === null ||
      isFetching ||
      !serverFields ||
      dataUpdatedAt <= reloadRequestedAt
    ) {
      return;
    }
    const reloaded = toBuilderFields(serverFields);
    setFields(reloaded);
    setSavedFields(reloaded);
    setSavedVersion((version) => version + 1);
    setReloadRequestedAt(null);
  }, [reloadRequestedAt, isFetching, serverFields, dataUpdatedAt]);

  const requestReload = () => {
    setReloadRequestedAt(Date.now());
    queryClient.invalidateQueries({ queryKey: customFieldsKeys.lists() });
  };

  const schema = useMemo(
    () => createValidationSchema(formatMessage),
    [formatMessage]
  );
  const validationErrors: FieldErrorsByUid = useMemo(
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
        (saveAttempts > 0 || visitedUids.has(field.uid))
      ) {
        uids.add(field.uid);
      }
    });
    fieldsWithSaveErrors.forEach((field) => {
      if (saveErrors.byUid[field.uid] && fields.includes(field)) {
        uids.add(field.uid);
      }
    });
    return uids;
  }, [
    fields,
    validationErrors,
    saveAttempts,
    visitedUids,
    fieldsWithSaveErrors,
    saveErrors,
  ]);
  const hasErrors = uidsWithErrors.size > 0 || saveErrors.general;

  const selectedField = selection
    ? fields.find((field) => field.uid === selection.uid)
    : undefined;
  const selectedFieldServerErrors =
    selectedField && fieldsWithSaveErrors.includes(selectedField)
      ? saveErrors.byUid[selectedField.uid]
      : undefined;

  const select = useCallback(
    (uid: string, tab: ICustomFieldSettingsTab = 'content') => {
      setSelection((current) => {
        if (current && current.uid !== uid) {
          setVisitedUids((visited) => new Set(visited).add(current.uid));
        }
        return { uid, tab };
      });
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
    const sent = fieldsRef.current;
    setSuccessMessageIsVisible(false);

    // Invalid fields get highlighted once a save was attempted.
    if (Object.keys(validateFields(sent, schema)).length > 0) {
      setSaveAttempts((attempts) => attempts + 1);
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
        setSavedVersion((version) => version + 1);
      } else {
        setSavedFields(sent);
        requestReload();
      }
      setSaveAttempts(0);
      setSaveErrors(noSaveErrors);
      setFieldsWithSaveErrors([]);
      setSuccessMessageIsVisible(true);
      resetCopyFrom();
    } catch (error) {
      setSaveAttempts((attempts) => attempts + 1);
      setSaveErrors(mapServerErrors(error, sent));
      setFieldsWithSaveErrors(sent);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const closeSettings = (triggerAutosave?: boolean) => {
    if (selection) {
      setVisitedUids((visited) => new Set(visited).add(selection.uid));
    }
    setSelection(undefined);

    if (
      triggerAutosave &&
      autosaveEnabled &&
      totalSubmissions === 0 &&
      isDirty
    ) {
      save('auto');
    }
  };

  const onFieldChange = useCallback((field: BuilderField) => {
    setFields((fields) => replaceField(fields, field.uid, () => field));
  }, []);

  const fieldActions: FieldActions = useMemo(
    () => ({
      onEdit: select,
      onDelete: (uid) => {
        setFields((fields) => deleteField(fields, uid));
        setSelection((current) => (current?.uid === uid ? undefined : current));
      },
      onDeletePageAndLogic: (uid) => {
        setFields((fields) => {
          const page = fields.find((field) => field.uid === uid);
          if (!page) return fields;
          return deleteField(removeLogicTargeting(fields, page), uid);
        });
        setSelection((current) => (current?.uid === uid ? undefined : current));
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
    const currentFields = fieldsRef.current;
    const nestedGroupData = getNestedGroupData(currentFields);

    // Toolbox drags create a new field or enable a built-in field.
    if (result.draggableId.startsWith('toolbox_')) {
      const fieldTypeOrKey = result.draggableId.replace('toolbox_', '');
      const builtInField = currentFields.find(
        (field) =>
          field.key === fieldTypeOrKey &&
          builderConfig.builtInFields.some((key) => key === fieldTypeOrKey)
      );

      if (builtInField) {
        const enabled = enableBuiltInField(
          fieldTypeOrKey,
          currentFields,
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
        currentFields,
        nestedGroupData
      );
      if (newField && targetIndex !== null) {
        setFields(insertField(currentFields, targetIndex, newField));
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
    <BuilderFieldsProvider value={fields}>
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
              onFormSave={requestReload}
              isDirty={isDirty}
              customFields={fields}
              locked={lockedByAssistant}
            />
            <DragAndDrop onDragEnd={reorderFields}>
              <Drop id="droppable" type={pageDNDType}>
                <Box mt={`${stylingConsts.menuHeight}px`} display="flex">
                  <Box width="210px">
                    <EditingLock locked={locked}>
                      <FormBuilderToolbox builderConfig={builderConfig} />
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
                          {formatMessage(
                            surveyAssistantMessages.editingLocked2
                          )}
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
                      !isNilOrError(selectedField) || assistantEnabled
                        ? '1'
                        : '0'
                    }
                  >
                    {selection && selectedField && (
                      <EditingLock locked={locked}>
                        <FormBuilderSettings
                          key={`${selectedField.uid}-${savedVersion}`}
                          field={selectedField}
                          onChange={onFieldChange}
                          getFields={getFields}
                          currentTab={selection.tab}
                          setCurrentTab={(tab) =>
                            select(selectedField.uid, tab)
                          }
                          serverErrors={selectedFieldServerErrors}
                          saveAttempts={saveAttempts}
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
                            setSelection(undefined);
                            requestReload();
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
    </BuilderFieldsProvider>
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
