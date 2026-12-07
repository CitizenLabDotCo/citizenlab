import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Box,
  Button,
  colors,
  Icon,
  Spinner,
} from '@citizenlab/cl2-component-library';
import { useQueryClient } from '@tanstack/react-query';
import { isEqual } from 'lodash-es';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { createPortal } from 'react-dom';
import { FocusOn } from 'react-focus-on';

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
import usePhase from 'api/phases/usePhase';
import useSubmissionsCount from 'api/submission_count/useSubmissionCount';

import useDebouncedValue from 'hooks/useDebouncedValue';
import useLocale from 'hooks/useLocale';

import useAiAssistantEnabled from 'components/AiAssistant/useAiAssistantEnabled';
import useLatestConversation from 'components/AiAssistant/useLatestConversation';
import EditingLock from 'components/FormBuilder/components/EditingLock';
import FormBuilderSettings from 'components/FormBuilder/components/FormBuilderSettings';
import { FieldChange } from 'components/FormBuilder/components/FormBuilderSettings/fieldEditor';
import fieldMessages from 'components/FormBuilder/components/FormFields/FormField/messages';
import SurveyAssistant from 'components/FormBuilder/components/SurveyAssistant';
import surveyAssistantMessages from 'components/FormBuilder/components/SurveyAssistant/messages';
import {
  followNewQuestionId,
  tidyLogic,
} from 'components/FormBuilder/edit/logic';
import {
  PanelState,
  closeIfSelected,
  closePanel,
  closedPanel,
  followNewId,
  selectField as selectPanelField,
} from 'components/FormBuilder/edit/panel';
import {
  asBuilderField,
  replaceField,
} from 'components/FormBuilder/edit/state';
import {
  createNewField,
  createValidationSchema,
  transformFieldForSubmission,
} from 'components/FormBuilder/edit/utils';
import {
  SaveErrors,
  fieldsWithVisibleErrors,
  mapServerErrors,
  noSaveErrors,
  serverErrorsFor,
  validateFields,
} from 'components/FormBuilder/edit/validation';
import formBuilderMessages from 'components/FormBuilder/messages';
import {
  FormBuilderConfig,
  ResolvedFormBuilderConfig,
  resolveFormBuilderConfig,
} from 'components/FormBuilder/utils';
import HelmetIntl from 'components/HelmetIntl';
import CloseIconButton from 'components/UI/CloseIconButton';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';
import { type TypedLinkProps } from 'utils/cl-router/Link';
import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
import { reportError } from 'utils/loggingUtils';
import { useParams, useSearch } from 'utils/router';

import AddElementModal from './AddElementModal';
import Canvas from './Canvas';
import { BuilderContext } from './context';
import DeletePageModal from './DeletePageModal';
import messages from './messages';
import PageList from './PageList';
import SaveStatusToast from './SaveStatusToast';
import ShareDndManager from './ShareDndManager';
import SidebarHeader from './SidebarHeader';
import {
  DeletePageMode,
  PageActionBlocker,
  PageGroup,
  QuestionPosition,
  extractUserPage,
  getDeletePageBlocker,
  getDisplayGroups,
  getDuplicatePageBlocker,
  getMergeTargetPage,
  getPageGroups,
  insertDuplicatePage,
  insertDuplicateQuestion,
  insertPageAfter,
  insertQuestion,
  isFormEndPage,
  isUserPage,
  movePage,
  moveQuestion,
  removePage,
  removeQuestion,
} from './utils';

const SIDEBAR_WIDTH = '240px';
const PANEL_WIDTH = '420px';
const VALIDATION_DELAY_MS = 300;

type RightPanel = 'settings' | 'assistant' | null;

type AddModalState = {
  questionPosition: QuestionPosition;
};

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

  // --- AI assistant (same rules as the current builder) ---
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

  // --- Fields (as in the current builder, see FormBuilder/edit) ---
  // Every change replaces the list.
  const [fields, setFields] = useState<IFlatCustomField[]>(initialFields);
  // The fields as last loaded or saved, to tell whether there are changes.
  const [savedFields, setSavedFields] = useState<IFlatCustomField[]>(fields);
  const groups = getPageGroups(fields);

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

  // The read-only demographics page, only present in the participant-facing
  // fields. Shown before the ending page, like participants see it.
  const { data: publicFields } = useFormCustomFields({
    projectId,
    phaseId,
    publicFields: true,
  });
  const userPage = extractUserPage(publicFields);
  const displayGroups = getDisplayGroups(groups, userPage);

  // --- What's shown where ---
  const [currentPageId, setCurrentPageId] = useState<string | undefined>(
    groups[0]?.page.id
  );
  // Empty when the form has no pages at all.
  const currentGroup: PageGroup | undefined =
    displayGroups.find((group) => group.page.id === currentPageId) ??
    (displayGroups.length > 0 ? displayGroups[0] : undefined);
  const shownPageId = currentGroup?.page.id;
  const showPage = useCallback((pageId: string) => {
    setCurrentPageId(pageId);
  }, []);

  // Which field's settings are open, on which tab, and which fields were left.
  const [panelState, setPanelState] = useState<PanelState>(closedPanel);
  const { selection, visitedIds } = panelState;
  const selectedFieldId = selection?.id;
  const selectedField = selectedFieldId
    ? fields.find((field) => field.id === selectedFieldId)
    : undefined;

  const [panel, setPanel] = useState<RightPanel>(null);
  const [addModal, setAddModal] = useState<AddModalState | null>(null);

  // --- Validation ---
  // Set by a failed save, cleared by a successful one: until then every
  // validation error shows, not only those of fields that were left.
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveErrors, setSaveErrors] = useState<SaveErrors>(noSaveErrors);
  const schema = useMemo(
    () => createValidationSchema(formatMessage),
    [formatMessage]
  );
  // Validating the whole form on every keystroke is slow for large forms.
  // Saving validates the current fields itself.
  const fieldsToValidate = useDebouncedValue(fields, VALIDATION_DELAY_MS);
  const validationErrors = useMemo(
    () => validateFields(fieldsToValidate, schema),
    [fieldsToValidate, schema]
  );
  const isDirty = useMemo(
    () => !isEqual(fields, savedFields),
    [fields, savedFields]
  );
  const erroredFieldIds = useMemo(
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

  // --- Saving ---
  const [successMessageIsVisible, setSuccessMessageIsVisible] = useState(false);
  const hideSuccessMessage = useCallback(
    () => setSuccessMessageIsVisible(false),
    []
  );
  // The ref changes at once, so a second save before the re-render (a
  // double-click, autosave during a manual save) doesn't send a request.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  // The form is being fetched again to replace the fields, after the AI
  // assistant changed it.
  const [reloading, setReloading] = useState(false);
  // Nothing may change between sending a save and taking over its result.
  const locked = lockedByAssistant || isSubmitting || reloading;

  const reload = async () => {
    setReloading(true);
    try {
      queryClient.invalidateQueries({ queryKey: customFieldsKeys.lists() });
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

  // Remove copy_from param on save to avoid overwriting a saved survey when reloading
  const searchParams = useSearch({ strict: false });
  const resetCopyFrom = () => {
    if (searchParams.copy_from !== undefined) {
      updateSearchParams({ copy_from: undefined });
    }
  };

  // New fields keep their ids when saved, so the open page and the selection
  // stay as they are.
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
        customFields: tidyLogic(sent).map((field) =>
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

  // Autosave when the settings panel is closed with its X, like the current
  // builder. Off once the survey has submissions.
  const closeSettings = (triggerAutosave?: boolean) => {
    setPanelState(closePanel);
    setPanel((current) => (current === 'settings' ? null : current));

    if (triggerAutosave && totalSubmissions === 0 && isDirty) {
      save('auto');
    }
  };

  const onFieldChange = useCallback((id: string, change: FieldChange) => {
    // Only a type switch gives a field a new id, and it doesn't use a function.
    const newId = typeof change === 'function' ? undefined : change.id;
    const idChanged = newId !== undefined && newId !== id;
    setFields((fields) => {
      const updated = replaceField(fields, id, (field) => ({
        ...field,
        ...(typeof change === 'function' ? change(field) : change),
      }));
      return idChanged
        ? followNewQuestionId(fields, updated, id, newId)
        : updated;
    });
    if (idChanged) {
      setPanelState((current) => followNewId(current, id, newId));
    }
  }, []);

  // --- Actions used throughout the builder ---
  const openSettings = (
    fieldId: string,
    tab: ICustomFieldSettingsTab = 'content'
  ) => {
    setPanelState((current) => selectPanelField(current, fieldId, tab));
    setPanel('settings');
  };

  const openAssistant = () => {
    if (panel === 'settings') closeSettings(true);
    setPanel('assistant');
  };

  const [dropTarget, setDropTargetState] = useState<QuestionPosition | null>(
    null
  );
  const dropTargetRef = useRef<QuestionPosition | null>(null);
  const setDropTarget = useCallback((target: QuestionPosition | null) => {
    const previous = dropTargetRef.current;
    if (
      previous?.pageId === target?.pageId &&
      previous?.index === target?.index
    ) {
      return;
    }
    dropTargetRef.current = target;
    setDropTargetState(target);
  }, []);

  const dropQuestion = (questionId: string, target?: QuestionPosition) => {
    const position = target ?? dropTargetRef.current;
    setDropTarget(null);
    if (!position) return;

    const reordered = moveQuestion(fields, questionId, position);
    if (reordered) setFields(reordered);
    setCurrentPageId(position.pageId);
  };

  const dropPage = (pageId: string, targetPageIndex: number) => {
    const reordered = movePage(fields, pageId, targetPageIndex);
    if (reordered) setFields(reordered);
  };

  const editableGroups = groups.filter((group) => !isFormEndPage(group.page));

  const getDefaultQuestionPosition = (): QuestionPosition | null => {
    // Right after the selected question...
    const groupWithSelected = groups.find((group) =>
      group.questions.some(({ field }) => field.id === selectedFieldId)
    );
    if (groupWithSelected) {
      const position = groupWithSelected.questions.findIndex(
        ({ field }) => field.id === selectedFieldId
      );
      return { pageId: groupWithSelected.page.id, index: position + 1 };
    }
    // ...otherwise at the end of the open page.
    const group = getOpenEditablePage();
    if (!group) return null;
    return { pageId: group.page.id, index: group.questions.length };
  };

  // The open page, or the last regular page when the demographics or ending
  // page is open (nothing can be added to those).
  const getOpenEditablePage = (): PageGroup | undefined =>
    currentGroup &&
    !isFormEndPage(currentGroup.page) &&
    !isUserPage(currentGroup.page)
      ? currentGroup
      : editableGroups.length > 0
      ? editableGroups[editableGroups.length - 1]
      : undefined;

  const openAddModal = (position?: QuestionPosition) => {
    const questionPosition = position ?? getDefaultQuestionPosition();
    if (!questionPosition) return;
    setAddModal({ questionPosition });
  };

  // Every structural change is a pure function on the field list (see
  // utils.ts, covered by tests) whose result replaces the list in one go.
  // A null result means the change wasn't possible: the UI shouldn't offer it
  // then, so it's reported instead of silently ignored.
  const applyChange = (
    action: string,
    updated: IFlatCustomField[] | null
  ): updated is IFlatCustomField[] => {
    if (!updated) {
      reportError(new Error(`FormBuilderNew: could not ${action}`));
      return false;
    }
    setFields(updated);
    return true;
  };

  const closeSelectionOf = (fieldIds: string[]) => {
    if (selectedFieldId && fieldIds.includes(selectedFieldId)) {
      setPanelState((current) => closeIfSelected(current, selectedFieldId));
      setPanel((current) => (current === 'settings' ? null : current));
    }
  };

  const addQuestion = (
    inputType: ICustomFieldInputType,
    position: QuestionPosition
  ) => {
    const question = asBuilderField(
      createNewField(inputType, locale, formatMessage)
    );
    if (
      !applyChange('add question', insertQuestion(fields, position, question))
    ) {
      return;
    }
    setAddModal(null);
    setCurrentPageId(position.pageId);
    openSettings(question.id);
  };

  const addPage = (afterPageId: string) => {
    const page = asBuilderField(createNewField('page', locale, formatMessage));
    if (!applyChange('add page', insertPageAfter(fields, afterPageId, page))) {
      return;
    }
    setCurrentPageId(page.id);
    openSettings(page.id);
  };

  const duplicateQuestion = (questionId: string) => {
    const result = insertDuplicateQuestion(
      fields,
      questionId,
      formatMessage(fieldMessages.copyNoun)
    );
    if (!applyChange('duplicate question', result?.fields ?? null) || !result) {
      return;
    }
    openSettings(result.newId);
  };

  const duplicatePage = (pageId: string) => {
    const result = insertDuplicatePage(
      fields,
      pageId,
      formatMessage(fieldMessages.copyNoun)
    );
    if (!applyChange('duplicate page', result?.fields ?? null) || !result) {
      return;
    }
    setCurrentPageId(result.newPageId);
    openSettings(result.newPageId);
  };

  // Page whose deletion is being confirmed (it has questions, so the admin
  // chooses what happens to them).
  const [pageToDelete, setPageToDelete] = useState<string | null>(null);

  const deletePage = (pageId: string, mode: DeletePageMode) => {
    // Show the page that took over the questions (or the neighbouring page).
    const target = getMergeTargetPage(fields, pageId);
    const pageQuestionIds =
      groups
        .find((group) => group.page.id === pageId)
        ?.questions.map(({ field }) => field.id) ?? [];
    if (!applyChange('delete page', removePage(fields, pageId, mode))) return;
    if (target && currentGroup?.page.id === pageId) {
      setCurrentPageId(target.id);
    }
    closeSelectionOf(
      mode === 'deleteQuestions' ? [pageId, ...pageQuestionIds] : [pageId]
    );
  };

  const deleteField = (fieldId: string) => {
    const field = fields.find((field) => field.id === fieldId);
    if (field?.input_type === 'page') {
      const hasQuestions = groups.some(
        (group) =>
          group.page.id === fieldId &&
          group.questions.some(({ field }) => field.enabled !== false)
      );
      if (hasQuestions) {
        setPageToDelete(fieldId);
      } else {
        deletePage(fieldId, 'keepQuestions');
      }
      return;
    }
    if (!applyChange('delete question', removeQuestion(fields, fieldId))) {
      return;
    }
    closeSelectionOf([fieldId]);
  };

  const getPageBlocker = (
    action: 'delete' | 'duplicate',
    pageId: string
  ): PageActionBlocker | null => {
    const page =
      fields.find((field) => field.id === pageId) ??
      (userPage?.page.id === pageId ? userPage.page : undefined);
    if (!page) return null;
    return action === 'delete'
      ? getDeletePageBlocker(fields, page)
      : getDuplicatePageBlocker(fields, page);
  };

  const panelOpen =
    panel === 'assistant' || (panel === 'settings' && !!selectedField);

  return (
    <Box
      display="flex"
      w="100%"
      h="100vh"
      zIndex="10000"
      position="fixed"
      bgColor={colors.grey100}
      data-cy="e2e-survey-form-builder-new"
    >
      <HelmetIntl title={formBuilderMessages.helmetTitle} />
      <FocusOn>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save('manual');
          }}
          style={{ display: 'flex', width: '100vw', height: '100vh' }}
        >
          <BuilderContext.Provider
            value={{
              fields,
              userPage,
              currentPageId: shownPageId,
              showPage,
              selectedFieldId,
              selectField: openSettings,
              erroredFieldIds,
              dropTarget,
              setDropTarget,
              dropQuestion,
              dropPage,
              openAddModal,
              duplicateField: duplicateQuestion,
              deleteField,
              duplicatePage,
              getPageBlocker,
              closeSettings,
            }}
          >
            {/* Left: page list with the Add button at the bottom */}
            <Box
              flex={`0 0 ${SIDEBAR_WIDTH}`}
              w={SIDEBAR_WIDTH}
              h="100vh"
              display="flex"
              flexDirection="column"
              bgColor={colors.white}
              borderRight={`1px solid ${colors.borderLight}`}
            >
              <SidebarHeader
                phase={phase}
                projectId={projectId}
                builderConfig={builderConfig}
                viewFormLink={viewFormLink}
                isDirty={isDirty}
              />
              <Box flex="1" overflowY="auto" pt="8px">
                <EditingLock locked={locked}>
                  <PageList />
                </EditingLock>
              </Box>
              <Box p="12px" borderTop={`1px solid ${colors.borderLight}`}>
                <Button
                  type="button"
                  buttonStyle="admin-dark"
                  icon="plus"
                  width="100%"
                  disabled={locked}
                  onClick={() => {
                    const afterPage = getOpenEditablePage();
                    if (afterPage) addPage(afterPage.page.id);
                  }}
                  data-cy="e2e-form-builder-new-add-button"
                >
                  {formatMessage(messages.addPage)}
                </Button>
              </Box>
            </Box>

            {/* Center: WYSIWYG preview of the open page */}
            <Box flex="1" minWidth="0px" h="100vh" position="relative">
              <EditingLock locked={locked}>
                <Canvas
                  phase={phase}
                  projectId={projectId}
                  top={
                    <>
                      {/* The save status is a toast (see below); only
                            the notice about existing submissions stays here. */}
                      {totalSubmissions > 0 &&
                        builderConfig.getWarningNotice?.()}
                      {lockedByAssistant && (
                        <Warning mb="16px">
                          {formatMessage(
                            surveyAssistantMessages.editingLocked2
                          )}
                        </Warning>
                      )}
                    </>
                  }
                />
              </EditingLock>

              <SaveStatusToast
                successMessage={builderConfig.formSavedSuccessMessage}
                isSubmitting={isSubmitting}
                successIsVisible={successMessageIsVisible}
                onDismissSuccess={hideSuccessMessage}
                isDirty={isDirty}
                hasFieldErrors={erroredFieldIds.size > 0}
                staleData={saveErrors.staleData}
                generalError={saveErrors.general}
              />

              {/* Bottom right, level with the Add page button: save and the
                    AI assistant bubble */}
              <Box
                position="absolute"
                right="12px"
                bottom="12px"
                zIndex="5"
                display="flex"
                alignItems="center"
                gap="12px"
              >
                <Button
                  type="submit"
                  buttonStyle="admin-dark"
                  icon="save"
                  processing={isSubmitting}
                  disabled={isSubmitting || lockedByAssistant}
                  boxShadow="0px 2px 8px rgba(0, 0, 0, 0.2)"
                  data-cy="e2e-form-builder-new-save"
                >
                  {formatMessage(messages.save)}
                </Button>
                {assistantEnabled && panel !== 'assistant' && (
                  <Box
                    as="button"
                    type="button"
                    aria-label={formatMessage(messages.openAssistant)}
                    title={formatMessage(messages.openAssistant)}
                    onClick={openAssistant}
                    w="36px"
                    h="36px"
                    p="0px"
                    border="none"
                    borderRadius="50%"
                    bgColor={colors.primary}
                    boxShadow="0px 2px 8px rgba(0, 0, 0, 0.25)"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    style={{ cursor: 'pointer' }}
                    data-cy="e2e-form-builder-new-assistant-bubble"
                  >
                    <Icon
                      name="stars"
                      width="20px"
                      height="20px"
                      fill={colors.white}
                    />
                  </Box>
                )}
              </Box>
            </Box>

            {/* Right: field/page settings or the AI assistant, one at a time */}
            {(panelOpen || assistantEnabled) && (
              <Box
                flex={`0 0 ${PANEL_WIDTH}`}
                w={PANEL_WIDTH}
                h="100vh"
                overflow="hidden"
                bgColor={colors.white}
                borderLeft={`1px solid ${colors.borderLight}`}
                display={panelOpen ? 'block' : 'none'}
              >
                {panel === 'settings' && selection && selectedField && (
                  <Box h="100vh" overflowY="auto">
                    <EditingLock locked={locked}>
                      <FormBuilderSettings
                        key={selectedField.id}
                        field={selectedField}
                        fields={fields}
                        onChange={onFieldChange}
                        onFieldsChange={setFields}
                        currentTab={selection.tab}
                        setCurrentTab={(tab) =>
                          openSettings(selectedField.id, tab)
                        }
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
                  </Box>
                )}
                {/* Hidden, not unmounted, so a typed request survives editing a field. */}
                {assistantEnabled && (
                  <Box display={panel === 'assistant' ? 'block' : 'none'}>
                    <Box
                      display="flex"
                      justifyContent="flex-end"
                      px="12px"
                      pt="8px"
                    >
                      <CloseIconButton
                        a11y_buttonActionMessage={messages.closePanel}
                        onClick={() => setPanel(null)}
                        iconColor={colors.textSecondary}
                        iconColorOnHover={'#000'}
                      />
                    </Box>
                    <SurveyAssistant
                      phaseId={phaseId}
                      projectId={projectId}
                      onFormReplaced={() => {
                        resetCopyFrom();
                        setPanelState(closedPanel);
                        reload();
                      }}
                    />
                  </Box>
                )}
              </Box>
            )}

            {pageToDelete && (
              <DeletePageModal
                fields={fields}
                pageId={pageToDelete}
                onClose={() => setPageToDelete(null)}
                onDelete={(mode) => {
                  deletePage(pageToDelete, mode);
                  setPageToDelete(null);
                }}
              />
            )}
            {addModal && (
              <AddElementModal
                groups={groups}
                initialQuestionPosition={addModal.questionPosition}
                builderConfig={builderConfig}
                onClose={() => setAddModal(null)}
                onAddQuestion={addQuestion}
              />
            )}
          </BuilderContext.Provider>
        </form>
      </FocusOn>
    </Box>
  );
};

type FormBuilderNewProps = {
  builderConfig: FormBuilderConfig;
  formCustomFields: IFlatCustomField[] | undefined;
  goBackUrl: string;
  viewFormLink: TypedLinkProps;
};

const FormBuilderNew = ({
  builderConfig,
  formCustomFields,
  goBackUrl,
  viewFormLink,
}: FormBuilderNewProps) => {
  const modalPortalElement = document.getElementById('modal-portal');
  const { phaseId } = useParams({ strict: false });
  const { data: submissionCount } = useSubmissionsCount({ phaseId });
  const { data: phase } = usePhase(phaseId);

  if (!phase) return null;

  if (!formCustomFields || !submissionCount) {
    return <Spinner />;
  }

  return modalPortalElement
    ? createPortal(
        <DndProvider backend={HTML5Backend}>
          <ShareDndManager />
          <FormEdit
            initialFields={formCustomFields}
            phase={phase.data}
            builderConfig={resolveFormBuilderConfig(
              builderConfig,
              phase.data,
              goBackUrl
            )}
            totalSubmissions={submissionCount.data.attributes.totalSubmissions}
            viewFormLink={viewFormLink}
          />
        </DndProvider>,
        modalPortalElement
      )
    : null;
};

export default FormBuilderNew;
