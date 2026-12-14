import React, { useRef, useEffect, useMemo, useState } from 'react';

import { Box, useBreakpoint } from '@citizenlab/cl2-component-library';
import { FieldErrors, FormProvider } from 'react-hook-form';
import styled from 'styled-components';

import { IFlatCustomField } from 'api/custom_fields/types';
import useIdeaById from 'api/ideas/useIdeaById';
import useAuthUser from 'api/me/useAuthUser';
import { IPhaseData, ParticipationMethod } from 'api/phases/types';
import usePhases from 'api/phases/usePhases';
import useProjectById from 'api/projects/useProjectById';

import useLocalize from 'hooks/useLocalize';

import { triggerPostParticipationFlow } from 'containers/Authentication/events';

import CustomFieldsSignupHelperText from 'components/CustomFieldsForm/CustomFieldsSignupHelperText';
import SubmissionReference from 'components/CustomFieldsForm/SubmissionReference';
import Feedback from 'components/HookForm/Feedback';

import { ScreenReaderOnly } from 'utils/a11y';
import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { handleHookFormSubmissionError } from 'utils/errorUtils';
import { isPage } from 'utils/helperUtils';
import { useLocation, useSearch } from 'utils/router';

import CustomFields from '../CustomFields';
import PageEsriDivider from '../Map/PageEsriDivider';
import PageEsriMap from '../Map/PageEsriMap';
import useEsriMapPage from '../Map/useEsriMapPage';
import messages from '../messages';
import PageFooter from '../Page/PageFooter';
import PageTitle from '../Page/PageTitle';
import { FormValues } from '../Page/types';
import usePageForm from '../Page/usePageForm';
import PostParticipationBox from '../PostParticipationBox';
import {
  getFormCompletionPercentage,
  hasUnansweredQuestions,
  isUnanswered,
  Pages,
  trackFormPageView,
} from '../util';

import {
  determineNextPageNumber,
  determinePreviousPageNumber,
  getHiddenQuestionKeys,
  getVisibilityChanges,
} from './logic';
import SubmitConfirmation from './SubmitConfirmation';

const StyledForm = styled.form`
  height: 100%;
`;

type QuestionTarget = {
  questionId: string;
  // The name of the control to focus, when it isn't the question's first one.
  controlName?: string;
};

// Hidden and disabled inputs can't take focus. The rating field renders a
// hidden input before its slider, and options past a selection limit are
// disabled.
const FOCUSABLE =
  'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]):not(:disabled)';
// Some questions have only a button as their control, like the date picker.
// Elsewhere a button is secondary, like the one that enlarges an image
// option, so it is only used when the question has no other control.
const FALLBACK_FOCUSABLE = 'button:not(:disabled)';

// Takes the respondent to a question: focuses its control and scrolls its
// error into view, or the question itself when it shows no error. The
// question can be taller than the screen, so the error is the better target.
const goToQuestion = ({ questionId, controlName }: QuestionTarget) => {
  const questionEl = document.querySelector(
    `[data-question-id="${questionId}"]`
  );
  if (!questionEl) return;

  const control =
    (controlName &&
      questionEl.querySelector<HTMLElement>(`[name="${controlName}"]`)) ||
    questionEl.querySelector<HTMLElement>(FOCUSABLE) ||
    questionEl.querySelector<HTMLElement>(FALLBACK_FOCUSABLE);
  control?.focus({ preventScroll: true });

  const errorEl = questionEl.querySelector('[data-testid="error-message"]');
  (errorEl ?? questionEl).scrollIntoView({
    behavior: 'smooth',
    block: 'center',
  });
};

type SurveyPage = {
  page: IFlatCustomField;
  pages: Pages;
  pageQuestions: IFlatCustomField[];
  currentPageIndex: number;
  setCurrentPageIndex: React.Dispatch<React.SetStateAction<number>>;
  userNavigationHistory: number[];
  setUserNavigationHistory: React.Dispatch<React.SetStateAction<number[]>>;
  lastPageIndex: number;
  participationMethod?: ParticipationMethod;
  ideaId?: string;
  projectId: string;
  onSubmit: ({
    formValues,
    pageValues,
    isSubmitPage,
  }: {
    // Validated by the yup resolver, which casts values to the types the API
    // expects (a number input hands React Hook Form a string).
    formValues: FormValues;
    // The same answers before validation. The resolver drops keys whose value
    // is undefined, so a cleared answer is missing from formValues and the
    // parent would carry the previous one forward. Here it is still present.
    pageValues: FormValues;
    isSubmitPage: boolean;
  }) => Promise<void>;
  // Called when this page unmounts via the Previous button so the parent can
  // accumulate the user's in-progress answers. Forward navigation goes through
  // onSubmit and doesn't need this callback.
  onCapturePageValues?: (values: FormValues) => void;
  phase?: IPhaseData;
  defaultValues?: FormValues;
};

const SurveyPage = ({
  page,
  pages,
  pageQuestions,
  lastPageIndex,
  participationMethod,
  ideaId: initialIdeaId,
  projectId,
  onSubmit,
  onCapturePageValues,
  currentPageIndex,
  setCurrentPageIndex,
  userNavigationHistory,
  setUserNavigationHistory,
  phase,
  defaultValues,
}: SurveyPage) => {
  const pageRef = useRef<HTMLDivElement>(null);

  const { data: phases } = usePhases(projectId);
  const { data: project } = useProjectById(projectId);

  const localize = useLocalize();
  const { pathname } = useLocation();
  const isAdminPage = isPage('admin', pathname);
  const isMapPage = page.page_layout === 'map';
  const isMobileOrSmaller = useBreakpoint('phone');
  const { data: authUser } = useAuthUser();

  const searchParams = useSearch({ strict: false });
  const ideaId = (initialIdeaId || searchParams.idea_id) ?? undefined;
  const { data: idea } = useIdeaById(ideaId);

  const visibleQuestionsFor = (formData: Record<string, unknown>) => {
    const hiddenKeys = new Set(getHiddenQuestionKeys({ pages, formData }));
    return pageQuestions.filter((question) => !hiddenKeys.has(question.key));
  };

  const { methods, setShowFormFeedback, showFormFeedback } = usePageForm({
    pageQuestions,
    defaultValues,
    // Its focus would scroll the page to the first field that takes focus,
    // away from the first error, which goToQuestion handles.
    shouldFocusError: false,
    getVisibleQuestions: visibleQuestionsFor,
  });
  const formData = methods.watch();

  // Questions appear and disappear as the respondent answers.
  const visibleQuestionIds = visibleQuestionsFor(formData)
    .map((question) => question.id)
    .join(',');
  const visibleQuestions = useMemo(
    () =>
      pageQuestions.filter((question) =>
        visibleQuestionIds.split(',').includes(question.id)
      ),
    [pageQuestions, visibleQuestionIds]
  );

  // Screen readers hear when questions of the page appear or disappear. The
  // visibility last announced is kept in state and compared while rendering,
  // so a change is announced in the render that shows it.
  const { formatMessage } = useIntl();
  const [visibilityAnnouncement, setVisibilityAnnouncement] = useState('');
  const [announcedVisibility, setAnnouncedVisibility] = useState({
    pageId: page.id,
    visibleIds: visibleQuestionIds,
  });
  // Keys of hidden questions whose answers were cleared since the last
  // announcement: by the time the page renders, those answers are gone.
  const [clearedKeys, setClearedKeys] = useState<string[]>([]);

  if (
    announcedVisibility.pageId !== page.id ||
    announcedVisibility.visibleIds !== visibleQuestionIds
  ) {
    setAnnouncedVisibility({ pageId: page.id, visibleIds: visibleQuestionIds });
    setClearedKeys([]);
    if (announcedVisibility.pageId === page.id) {
      const { added, removedAnswered, removedUnanswered } =
        getVisibilityChanges({
          questions: pageQuestions,
          previousVisibleIds: announcedVisibility.visibleIds.split(','),
          visibleIds: visibleQuestionIds.split(','),
          clearedKeys,
        });
      const sentences = [
        removedAnswered > 0 &&
          formatMessage(messages.answeredQuestionsRemoved, {
            count: removedAnswered,
          }),
        removedUnanswered > 0 &&
          formatMessage(messages.questionsRemoved, {
            count: removedUnanswered,
          }),
        added > 0 && formatMessage(messages.questionsAdded, { count: added }),
      ].filter(Boolean);
      if (sentences.length > 0) setVisibilityAnnouncement(sentences.join(' '));
    }
  }

  // Map logic
  const shouldShowMap = !isAdminPage && isMapPage;
  const { mapConfig, mapLayers, draggableDivRef, dragDividerRef } =
    useEsriMapPage({
      project,
      pages,
      currentPageIndex,
      localize,
    });

  const previousPageNumber = determinePreviousPageNumber({
    userNavigationHistory,
    currentPageIndex,
  });

  const nextPageNumber = determineNextPageNumber({
    pages,
    currentPageIndex,
    formData,
  });

  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false);
  const isSubmissionPage = nextPageNumber === lastPageIndex;

  useEffect(() => {
    trackFormPageView(currentPageIndex, lastPageIndex);
  }, [currentPageIndex, lastPageIndex]);

  // Reset confirmation when user changes form values
  useEffect(() => {
    if (!showSubmitConfirmation) return undefined;

    const subscription = methods.watch(() => {
      setShowSubmitConfirmation(false);
    });
    return () => subscription.unsubscribe();
  }, [showSubmitConfirmation, methods]);

  // Clear values from skipped pages when form data changes
  // This ensures that if a user changes an answer that affects conditional logic,
  // any previously filled values from now-skipped pages are removed
  useEffect(() => {
    const subscription = methods.watch((formData) => {
      const cleared = getHiddenQuestionKeys({
        pages,
        formData,
      }).filter((key) => {
        const currentValue = methods.getValues(key);
        // Only clear if there's actually a value to clear
        if (currentValue === undefined || currentValue === null) return false;
        methods.setValue(key, undefined, {
          shouldValidate: false,
          shouldDirty: false,
        });
        return !isUnanswered(currentValue);
      });
      if (cleared.length > 0) {
        setClearedKeys((keys) => [...keys, ...cleared]);
      }
    });

    return () => subscription.unsubscribe();
  }, [methods, pages]);

  const onFormSubmit = async (formValues: FormValues) => {
    // Go to the project page if this is the last page.
    // Use replace to remove the survey URL from browser history,
    // preventing back/forward navigation back into a completed survey.
    if (currentPageIndex === lastPageIndex) {
      clHistory.replace({
        pathname: `/projects/${project?.data.attributes.slug}`,
      });
      return;
    }

    try {
      setShowFormFeedback(false);
      setShowSubmitConfirmation(false);
      await onSubmit({
        formValues,
        pageValues: methods.getValues(),
        isSubmitPage: isSubmissionPage,
      });
      // Go to the next page
      if (currentPageIndex < lastPageIndex) {
        // Add the next page to navigation history
        setUserNavigationHistory((history) => [...history, nextPageNumber]);
        setCurrentPageIndex(nextPageNumber);
      }
    } catch (error) {
      // Only show feedback if the form submission failed
      // otherwise we rely on the field validation errors
      setShowFormFeedback(true);
      handleHookFormSubmissionError(error, methods.setError);
    }
  };

  // If the idea (survey submission) has no author relationship,
  // it was either created through 'anyone' permissions or with
  // the anonymous toggle on. In these cases, we show the idea id
  // on the success page.
  const showIdeaId = idea ? !idea.data.relationships.author?.data : false;

  const formCompletionPercentage = getFormCompletionPercentage({
    pageQuestions: visibleQuestions,
    currentPageIndex,
    lastPageIndex,
    formValues: methods.getValues(),
    userIsEditing: false,
  });

  // Next scrolls the page to the top, so an error further down (e.g. below a
  // long image grid) would stay out of sight without this. The errors aren't
  // rendered yet when the submit fails, so the scroll waits for the render
  // that shows them.
  const [invalidTarget, setInvalidTarget] = useState<QuestionTarget>();

  const handleInvalidSubmit = (errors: FieldErrors<FormValues>) => {
    // Select questions also validate the text of their 'Other' option.
    const firstInvalid = visibleQuestions.find(
      (q) => q.key in errors || `${q.key}_other` in errors
    );
    if (!firstInvalid) return;

    setInvalidTarget({
      questionId: firstInvalid.id,
      // When only the 'Other' text is wrong, that box is what needs filling.
      controlName:
        firstInvalid.key in errors ? undefined : `${firstInvalid.key}_other`,
    });
  };

  // Each new error scrolls itself into view when it mounts, and the last one
  // would win. Waiting a frame puts this scroll after all of them, so the page
  // ends on the first invalid question. Effects alone aren't enough: in
  // development, Strict Mode runs the errors' effects again after this one.
  useEffect(() => {
    if (!invalidTarget) return;
    const frame = requestAnimationFrame(() => goToQuestion(invalidTarget));
    return () => cancelAnimationFrame(frame);
  }, [invalidTarget]);

  const handleNextAndSubmit = () => {
    pageRef.current?.scrollTo(0, 0);
    methods.handleSubmit((e) => onFormSubmit(e), handleInvalidSubmit)();
  };

  const handleEnterKeySubmit = () => {
    pageRef.current?.scrollTo(0, 0);
    if (showSubmitConfirmation) setShowSubmitConfirmation(false);
    methods.handleSubmit((formValues) => {
      if (
        isSubmissionPage &&
        hasUnansweredQuestions(visibleQuestions, formValues)
      ) {
        setShowSubmitConfirmation(true);
        return;
      }
      return onFormSubmit(formValues);
    }, handleInvalidSubmit)();
  };

  const handleContinueEditing = () => {
    setShowSubmitConfirmation(false);

    const formValues = methods.getValues();
    const firstUnanswered = visibleQuestions.find((q) =>
      isUnanswered(formValues[q.key])
    );

    // Focus the user back to the first unanswered question on the page
    if (firstUnanswered) {
      goToQuestion({ questionId: firstUnanswered.id });
    }
  };

  // Ensure that pressing Enter in a text or number input field does not
  // accidentally submit the form with empty responses
  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter') return;
    const target = e.target as HTMLInputElement;
    // A dropdown's search box is a text input too, but Enter there belongs to
    // the dropdown, whether or not it has an option to pick.
    if (target.getAttribute('role') === 'combobox') {
      e.preventDefault();
      return;
    }
    if (target.tagName.toLowerCase() !== 'input') return;
    const inputType = target.type;
    if (inputType !== 'text' && inputType !== 'number') return;
    e.preventDefault();
    handleEnterKeySubmit();
  };

  const handlePrevious = () => {
    pageRef.current?.scrollTo(0, 0);
    setShowSubmitConfirmation(false);
    // Persist whatever the user has entered on this page so it survives the
    // remount that the page transition triggers.
    onCapturePageValues?.(methods.getValues());
    // Remove the current page from navigation history when going back
    setUserNavigationHistory((history) => history.slice(0, -1));
    setCurrentPageIndex(previousPageNumber);
  };

  const isLastPage = currentPageIndex === lastPageIndex;

  const showSubmissionReference = isLastPage && idea && showIdeaId;
  const showPostParticipationSignup = !!(isLastPage && idea && !authUser);

  return (
    <FormProvider {...methods}>
      <StyledForm id="idea-form" onKeyDown={handleFormKeyDown}>
        <Box
          id="container"
          display="flex"
          flexDirection={isMobileOrSmaller ? 'column' : 'row'}
          height="100%"
          w="100%"
          data-cy={`e2e-page-number-${currentPageIndex + 1}`}
        >
          {shouldShowMap && (
            <PageEsriMap
              currentPageIndex={currentPageIndex}
              mapConfig={mapConfig}
              mapLayers={mapLayers}
              draggableDivRef={draggableDivRef}
            />
          )}
          <Box
            flex={'1 1 auto'}
            h={shouldShowMap && isMobileOrSmaller ? '80%' : '100%'}
            position="relative"
            overflow="hidden"
            display="flex"
            flexDirection="column"
            justifyContent="space-between"
          >
            <Box
              display="flex"
              flexDirection="column"
              height="100%"
              overflowY="auto"
              overflowX="hidden"
              ref={pageRef}
            >
              {showFormFeedback && <Feedback />}

              {shouldShowMap && isMobileOrSmaller && (
                <PageEsriDivider dragDividerRef={dragDividerRef} />
              )}
              <Box
                h="100%"
                display="flex"
                flexDirection="column"
                mt={shouldShowMap && isMobileOrSmaller ? '20px' : undefined}
                mb="40px"
              >
                <Box h="100%" display="flex" flexDirection="column">
                  <Box p="24px" w="100%">
                    <Box display="flex" flexDirection="column">
                      <PageTitle page={page} />

                      {page.key === 'user_page' && (
                        <CustomFieldsSignupHelperText />
                      )}

                      <CustomFields
                        questions={visibleQuestions}
                        projectId={projectId}
                        ideaId={ideaId}
                        phase={phase}
                        participationMethod={participationMethod}
                      />
                      <ScreenReaderOnly role="status" aria-live="polite">
                        {visibilityAnnouncement}
                      </ScreenReaderOnly>
                      {showPostParticipationSignup && project && (
                        <Box mb="24px">
                          <PostParticipationBox
                            onCreateAccount={() => {
                              triggerPostParticipationFlow({
                                name: 'followProjectAndRedirect',
                                params: {
                                  projectId: project.data.id,
                                  // The community monitor project isn't meant to be
                                  // browsed by residents, so send them home instead.
                                  path:
                                    phase?.attributes.participation_method ===
                                    'community_monitor_survey'
                                      ? '/'
                                      : `/projects/${project.data.attributes.slug}`,
                                },
                              });
                            }}
                          />
                        </Box>
                      )}
                      {showSubmissionReference && (
                        <SubmissionReference
                          inputId={idea.data.id}
                          postParticipationSignUpVisible={
                            showPostParticipationSignup
                          }
                        />
                      )}
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Box>
            {showSubmitConfirmation && (
              <SubmitConfirmation
                onContinueEditing={handleContinueEditing}
                onConfirmSubmit={handleNextAndSubmit}
              />
            )}
          </Box>
          <PageFooter
            variant={
              currentPageIndex === lastPageIndex
                ? 'after-submission'
                : nextPageNumber === lastPageIndex
                ? 'submission'
                : 'other'
            }
            hasPreviousPage={currentPageIndex > 0}
            handleNextAndSubmit={handleNextAndSubmit}
            handlePrevious={handlePrevious}
            formCompletionPercentage={formCompletionPercentage}
            pageButtonLabelMultiloc={page.page_button_label_multiloc}
            pageButtonLink={page.page_button_link}
            phase={phase}
            project={project}
            phases={phases}
            isLoading={methods.formState.isSubmitting}
            isAdminPage={isAdminPage}
            isMapPage={isMapPage}
            pageQuestions={visibleQuestions}
            currentPageIndex={currentPageIndex}
          />
        </Box>
      </StyledForm>
    </FormProvider>
  );
};

export default SurveyPage;
