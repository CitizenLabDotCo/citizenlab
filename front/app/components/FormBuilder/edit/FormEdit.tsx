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

import { constructFlatCustomFields } from 'api/custom_fields/constructFlatCustomFields';
import customFieldsKeys from 'api/custom_fields/keys';
import {
  ICustomFieldInputType,
  ICustomFieldSettingsTab,
  IFlatCustomField,
} from 'api/custom_fields/types';
import useFormCustomFields from 'api/custom_fields/useCustomFields';
import useUpdateCustomField from 'api/custom_fields/useUpdateCustomFields';
import useCustomForm from 'api/custom_form/useCustomForm';
import { IPhaseData } from 'api/phases/types';

import useDebouncedValue from 'hooks/useDebouncedValue';
import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocale from 'hooks/useLocale';

import useAiAssistantEnabled from 'components/AiAssistant/useAiAssistantEnabled';
import useLatestConversation from 'components/AiAssistant/useLatestConversation';
import EditingLock from 'components/FormBuilder/components/EditingLock';
import FormBuilderSettings from 'components/FormBuilder/components/FormBuilderSettings';
import { FieldChange } from 'components/FormBuilder/components/FormBuilderSettings/fieldEditor';
import FormBuilderToolbox from 'components/FormBuilder/components/FormBuilderToolbox';
import FormBuilderTopBar from 'components/FormBuilder/components/FormBuilderTopBar';
import FormFields from 'components/FormBuilder/components/FormFields';
import { FieldActions } from 'components/FormBuilder/components/FormFields/types';
import LogicModal from 'components/FormBuilder/components/LogicModal';
import SurveyAssistant from 'components/FormBuilder/components/SurveyAssistant';
import surveyAssistantMessages from 'components/FormBuilder/components/SurveyAssistant/messages';
import HelmetIntl from 'components/HelmetIntl';
import FullPageFocusOn from 'components/UI/FullPageFocusOn';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';
import { type TypedLinkProps } from 'utils/cl-router/Link';
import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
import { useSearch } from 'utils/router';

import { DragAndDrop, Drop } from '../components/DragAndDrop';
import {
  fieldAreaDNDType,
  pageDNDType,
} from '../components/FormFields/constants';
import FormStatus from '../components/FormStatus';
import { getFieldNumbers } from '../components/utils';
import { followNewDisplaySource } from '../displayConditions';
import messages from '../messages';
import { ResolvedFormBuilderConfig } from '../utils';

import {
  followNewQuestionId,
  pageOf,
  pruneLogic,
  removeLogicTargeting,
  sortJumpsFarthestFirst,
} from './logic';
import {
  PanelState,
  closeIfSelected,
  closePanel,
  closedPanel,
  followNewId,
  selectField,
} from './panel';
import {
  asBuilderField,
  deleteField,
  findIndexById,
  insertField,
  replaceField,
} from './state';
import {
  DragAndDropResult,
  applyDrop,
  createValidationSchema,
  createNewField,
  getNestedGroupData,
  transformFieldForSubmission,
} from './utils';
import {
  SaveErrors,
  ValidationErrorsById,
  fieldsWithLogicErrors,
  fieldsWithVisibleErrors,
  hasErrorsBesidesLogic,
  mapServerErrors,
  noSaveErrors,
  pagesWithLogicErrors,
  serverErrorsFor,
  validateFields,
} from './validation';

const VALIDATION_DELAY_MS = 300;

type FormEditProps = {
  initialFields: IFlatCustomField[];
  builderConfig: ResolvedFormBuilderConfig;
  totalSubmissions: number;
  viewFormLink: TypedLinkProps;
  phase: IPhaseData;
};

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
  const [fields, setFields] = useState<IFlatCustomField[]>(initialFields);
  // The fields as last loaded or saved, to tell whether there are changes.
  const [savedFields, setSavedFields] = useState<IFlatCustomField[]>(fields);

  const [panel, setPanel] = useState<PanelState>(closedPanel);
  // The page or question the logic modal was opened from.
  const [logicFieldId, setLogicFieldId] = useState<string | null>(null);
  const { selection, visitedIds } = panel;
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
        setFields(reloaded);
        setSavedFields(reloaded);
      } else {
        setSaveErrors({ ...noSaveErrors, general: true });
      }
    } finally {
      setReloading(false);
    }
  };

  // Without the feature, display conditions are not checked (see
  // createValidationSchema for why) and jumps are saved farthest target first.
  const displayConditionsEnabled = useFeatureFlag({
    name: 'advanced_survey_logic',
  });
  const orderJumps = displayConditionsEnabled
    ? (fields: IFlatCustomField[]) => fields
    : sortJumpsFarthestFirst;
  const schema = useMemo(
    () => createValidationSchema(formatMessage, { displayConditionsEnabled }),
    [formatMessage, displayConditionsEnabled]
  );
  // Validating the whole form on every keystroke is slow for large forms.
  // Saving validates the current fields itself.
  const fieldsToValidate = useDebouncedValue(fields, VALIDATION_DELAY_MS);
  const validationErrors: ValidationErrorsById = useMemo(
    () => validateFields(fieldsToValidate, schema),
    [fieldsToValidate, schema]
  );
  const isDirty = useMemo(
    () => !isEqual(fields, savedFields),
    [fields, savedFields]
  );

  const idsWithErrors = useMemo(
    () =>
      fieldsWithVisibleErrors({
        fields,
        validationErrors,
        saveErrors,
        saveFailed,
        visitedIds,
      }),
    [fields, validationErrors, saveErrors, saveFailed, visitedIds]
  );
  const hasErrors =
    idsWithErrors.size > 0 || saveErrors.general || saveErrors.staleData;
  const idsWithLogicErrors = useMemo(
    () => fieldsWithLogicErrors(fields, validationErrors, saveErrors),
    [fields, validationErrors, saveErrors]
  );
  // The numbers the canvas shows, to say where the invalid logic is.
  const logicErrorPlaces = useMemo(() => {
    const numbers = getFieldNumbers(fields);
    return {
      pages: pagesWithLogicErrors(fields, idsWithLogicErrors).map(
        (page) => numbers[page.id]
      ),
      questions: fields
        .filter(
          (field) =>
            field.input_type !== 'page' && idsWithLogicErrors.has(field.id)
        )
        .map((question) => numbers[question.id]),
    };
  }, [fields, idsWithLogicErrors]);
  const hasOtherErrors =
    saveErrors.general ||
    hasErrorsBesidesLogic(fields, idsWithErrors, validationErrors, saveErrors);

  const selectedField = selection
    ? fields.find((field) => field.id === selection.id)
    : undefined;

  const select = useCallback(
    (id: string, tab: ICustomFieldSettingsTab = 'content') => {
      setPanel((current) => selectField(current, id, tab));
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
        customFields: orderJumps(sent).map((field) =>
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
        setFields(saved);
        setSavedFields(saved);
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
    (id: string, change: FieldChange) => {
      // Only a type switch gives a field a new id, and it doesn't use a function.
      const newId = typeof change === 'function' ? undefined : change.id;
      const idChanged = newId !== undefined && newId !== id;
      setFields((fields) => {
        const updated = replaceField(fields, id, (field) => ({
          ...field,
          ...(typeof change === 'function' ? change(field) : change),
        }));
        // A changed type gives a question a new id, and options and statements
        // can be deleted: logic that uses them goes too, except what still means
        // the same for the new type (followNewQuestionId, followNewDisplaySource).
        return pruneLogic(
          idChanged
            ? followNewDisplaySource(
                followNewQuestionId(updated, id, newId, {
                  advancedLogic: displayConditionsEnabled,
                }),
                id,
                newId
              )
            : updated
        );
      });
      if (idChanged) {
        setPanel((current) => followNewId(current, id, newId));
      }
    },
    [displayConditionsEnabled]
  );

  // Every row gets these: they must stay the same object, or every memoized
  // row re-renders on every change.
  const fieldActions: FieldActions = useMemo(
    () => ({
      onEdit: select,
      onDelete: (id) => {
        setFields((fields) => pruneLogic(deleteField(fields, id)));
        setPanel((current) => closeIfSelected(current, id));
      },
      onDeletePageAndLogic: (id) => {
        setFields((fields) => {
          const page = fields.find((field) => field.id === id);
          if (!page) return fields;
          return pruneLogic(
            deleteField(removeLogicTargeting(fields, page), id)
          );
        });
        setPanel((current) => closeIfSelected(current, id));
      },
      onOpenLogic: setLogicFieldId,
      onInsertAfter: (id, field) => {
        setFields((fields) =>
          insertField(
            fields,
            findIndexById(fields, id) + 1,
            asBuilderField(field)
          )
        );
      },
    }),
    [select]
  );

  const logicPage = logicFieldId ? pageOf(fields, logicFieldId) : undefined;

  const createField = (type: ICustomFieldInputType) => {
    return asBuilderField(createNewField(type, locale, formatMessage));
  };

  const reorderFields = (result: DragAndDropResult) => {
    const dropped = applyDrop({
      result,
      fields,
      builtInFields: builderConfig.builtInFields,
      createField,
    });
    if (!dropped) return;
    // A jump on questions that no longer share its page goes right away.
    setFields(pruneLogic(dropped.fields));
    if (dropped.selectId) select(dropped.selectId);
  };

  // See e2eMoveQuestion.ts. An effect, because it installs a function on
  // window for Cypress, which is outside React.
  useEffect(() => {
    if (!window.Cypress) return;
    window.__formBuilderMoveQuestion = (questionId, pageId) => {
      const groups = getNestedGroupData(fields);
      const from = groups.find(({ questions }) =>
        questions.some(({ id }) => id === questionId)
      );
      const to = groups.find(({ id }) => id === pageId);
      if (!from || !to || from === to) return;
      reorderFields({
        draggableId: questionId,
        type: fieldAreaDNDType,
        reason: 'DROP',
        mode: 'FLUID',
        source: {
          droppableId: from.id,
          index: from.questions.findIndex(({ id }) => id === questionId),
        },
        destination: { droppableId: to.id, index: to.questions.length },
      });
    };
    return () => {
      delete window.__formBuilderMoveQuestion;
    };
  });

  return (
    <Box
      display="flex"
      flexDirection="column"
      w="100%"
      zIndex="10000"
      position="fixed"
      bgColor={colors.background}
      h="100vh"
      // The builder sits in the modal portal, which React Aria never treats
      // as outside a popover, so it is inert while the logic modal is open:
      // otherwise a popover in the modal stays open when clicking next to it.
      // React 18 has no `inert` prop, so the attribute is set directly.
      ref={(element: HTMLElement | null) => {
        if (!element) return;
        if (logicPage) {
          element.setAttribute('inert', '');
        } else {
          element.removeAttribute('inert');
        }
      }}
      data-cy="e2e-survey-form-builder"
    >
      <HelmetIntl title={messages.helmetTitle} />
      {/* The modal is outside the form's focus lock, so the lock is off while it is open. */}
      <FullPageFocusOn enabled={!logicPage}>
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
                      hasOtherErrors={hasOtherErrors}
                      logicErrorPages={logicErrorPlaces.pages}
                      logicErrorQuestions={logicErrorPlaces.questions}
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
                        selectedId={selectedField?.id}
                        idsWithErrors={idsWithErrors}
                        idsWithLogicErrors={idsWithLogicErrors}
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
                        key={selectedField.id}
                        field={selectedField}
                        fields={fields}
                        onChange={onFieldChange}
                        onFieldsChange={setFields}
                        onOpenLogic={() => setLogicFieldId(selectedField.id)}
                        currentTab={selection.tab}
                        setCurrentTab={(tab) => select(selectedField.id, tab)}
                        validationErrors={validationErrors[selectedField.id]}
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
      </FullPageFocusOn>
      {logicFieldId && logicPage && (
        <LogicModal
          fields={fields}
          target={{
            pageId: logicPage.id,
            questionId:
              logicFieldId === logicPage.id ? undefined : logicFieldId,
          }}
          onFieldsChange={setFields}
          onClose={() => setLogicFieldId(null)}
        />
      )}
    </Box>
  );
};

export default FormEdit;
