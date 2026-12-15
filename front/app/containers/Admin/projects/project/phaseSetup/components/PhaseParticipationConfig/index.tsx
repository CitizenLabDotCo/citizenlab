import React, { ReactNode } from 'react';

import {
  Box,
  IconTooltip,
  Input,
  IOption,
} from '@citizenlab/cl2-component-library';
import { CLErrors, Multiloc } from 'typings';

import usePhasePermissions from 'api/phase_permissions/usePhasePermissions';
import {
  IdeaSortMethod,
  InputTerm,
  IPhase,
  IUpdatedPhaseProperties,
  ParticipationMethod,
  PresentationMode,
  PrescreeningMode,
  TSurveyService,
  VoteTerm,
  VotingMethod,
} from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import phaseActionMessages from 'containers/Admin/projects/_shared/components/phaseActions/messages';
import PanelGroup from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelGroup';
import PanelHeading from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelHeading';
import projectMessages from 'containers/Admin/projects/project/general/messages';

import anonymousMessages from 'components/admin/AnonymousPostingToggle/messages';
import { SectionField, SubSectionTitle } from 'components/admin/Section';
import Error from 'components/UI/Error';
import FeatureCallout from 'components/UI/FeatureCallout';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { anyIsDefined } from 'utils/helperUtils';

import { ValidationErrors } from '../../typings';

import useParticipantActionsSummary from './components/inputs/_shared/useParticipantActionsSummary';
import UserActions from './components/inputs/_shared/UserActions';
import IdeationInputs from './components/inputs/IdeationInputs';
import NativeSurveyInputs from './components/inputs/NativeSurveyInputs';
import PollInputs from './components/inputs/PollInputs';
import ProposalsInputs from './components/inputs/ProposalsInputs';
import SurveyInputs from './components/inputs/SurveyInputs';
import VotingInputs from './components/inputs/VotingInputs';
import ParticipationMethodPicker from './components/ParticipationMethodPicker';
import { Container, StyledSection } from './components/shared/styling';
import messages from './messages';
import useSurveyProviders from './useSurveyProviders';
import { defaultConfigForMethod } from './utils/participationMethodConfigs';

interface Props {
  surveyPlacement?: ReactNode;
  phase?: IPhase;
  formData: IUpdatedPhaseProperties;
  validationErrors: ValidationErrors;
  apiErrors: CLErrors | null;
  onChange: (
    formData: IUpdatedPhaseProperties,
    changes: Partial<IUpdatedPhaseProperties>
  ) => void;
  setValidationErrors: React.Dispatch<React.SetStateAction<ValidationErrors>>;
  hideMethodPicker?: boolean;
  /** 'panel' groups the settings by concern for the narrow workspace panel. */
  layout?: 'page' | 'panel';
}

const MAX_VOTES_PER_VOTING_METHOD: Record<VotingMethod, number> = {
  single_voting: 1,
  multiple_voting: 10,
  budgeting: 100,
};

const PhaseParticipationConfig = ({
  surveyPlacement,
  phase,
  formData,
  validationErrors,
  apiErrors,
  onChange,
  setValidationErrors,
  hideMethodPicker,
  layout = 'page',
}: Props) => {
  const surveys_enabled = useFeatureFlag({ name: 'surveys' });
  const surveyProviders = useSurveyProviders();
  const project_library_enabled = useFeatureFlag({ name: 'project_library' });
  const { formatMessage } = useIntl();
  const panelPhaseId = layout === 'panel' ? phase?.data.id : undefined;
  const { data: permissions } = usePhasePermissions({
    phaseId: phase?.data.id,
  });

  // If posting without an account is allowed, we allow logged-in users to post
  // anonymously.
  const toggleAnonymousPostingDisabledReason =
    permissions?.data.find((p) => p.attributes.action === 'posting_idea')
      ?.attributes.permitted_by === 'everyone'
      ? formatMessage(anonymousMessages.anonymousParticipationAutoEnabled)
      : undefined;

  const updateFormData = (changes: Partial<IUpdatedPhaseProperties>) => {
    onChange({ ...formData, ...changes }, changes);
  };

  const handleParticipationMethodOnChange = (
    participation_method: ParticipationMethod
  ) => {
    updateFormData(defaultConfigForMethod(participation_method));
  };

  const handleSurveyProviderChange = (survey_service: TSurveyService) => {
    updateFormData({
      survey_service,
    });
  };

  const handleSurveyEmbedUrlChange = (survey_embed_url: string) => {
    updateFormData({
      survey_embed_url,
    });
  };

  const handleDocumentAnnotationEmbedUrlChange = (
    document_annotation_embed_url: string
  ) => {
    updateFormData({
      document_annotation_embed_url,
    });
  };

  const toggleResponseCollection = () => {
    updateFormData({
      submission_enabled: formData.submission_enabled === false,
    });
  };

  const togglePostingEnabled = () => {
    updateFormData({
      submission_enabled: !formData.submission_enabled,
    });
  };

  const toggleCommentingEnabled = () => {
    updateFormData({
      commenting_enabled: !formData.commenting_enabled,
    });
  };

  const toggleAutoshareResultsEnabled = () => {
    updateFormData({
      autoshare_results_enabled: !formData.autoshare_results_enabled,
    });
  };

  const toggleReactingEnabled = () => {
    updateFormData({
      reacting_enabled: !formData.reacting_enabled,
    });
  };

  const handleReactingLikeMethodOnChange = (
    reacting_like_method: 'unlimited' | 'limited'
  ) => {
    updateFormData({
      reacting_like_method,
      reacting_like_limited_max:
        reacting_like_method === 'unlimited' ? null : 5,
    });
  };

  const handleLikingLimitOnChange = (reacting_like_limited_max: string) => {
    updateFormData({
      reacting_like_limited_max: parseInt(reacting_like_limited_max, 10),
    });
    setValidationErrors((errors) => ({
      ...errors,
      noLikingLimitError: undefined,
    }));
  };

  const handleReactingDislikeEnabledOnChange = (
    reacting_dislike_enabled: boolean
  ) => {
    updateFormData({
      reacting_dislike_enabled,
    });
  };

  const handleAllowAnonymousParticipationOnChange = (
    allow_anonymous_participation: boolean
  ) => {
    updateFormData({
      allow_anonymous_participation,
    });
  };

  const handleVotingMethodOnChange = (voting_method: VotingMethod) => {
    const maxVotes = MAX_VOTES_PER_VOTING_METHOD[voting_method];

    updateFormData({
      voting_method,
      voting_max_votes_per_idea:
        voting_method === 'single_voting'
          ? 1
          : formData.voting_max_votes_per_idea,
      voting_max_total: maxVotes,
    });
  };

  const handleReactingDislikeMethodOnChange = (
    reacting_dislike_method: 'unlimited' | 'limited'
  ) => {
    updateFormData({
      reacting_dislike_method,
      reacting_dislike_limited_max:
        reacting_dislike_method === 'unlimited' ? null : 5,
    });
  };

  const handleDislikingLimitOnChange = (
    rreacting_dislike_limited_max: string
  ) => {
    updateFormData({
      reacting_dislike_limited_max: parseInt(rreacting_dislike_limited_max, 10),
    });
    setValidationErrors((errors) => ({
      ...errors,
      noDislikingLimitError: undefined,
    }));
  };

  const handleIdeasDisplayChange = (presentation_mode: PresentationMode) => {
    updateFormData({
      presentation_mode,
    });
  };

  const handleAvailableViewsChange = (
    available_views: PresentationMode[],
    presentation_mode?: PresentationMode
  ) => {
    updateFormData({
      available_views,
      ...(presentation_mode !== undefined ? { presentation_mode } : {}),
    });
  };

  const handleIdeaDefaultSortMethodChange = (ideas_order: IdeaSortMethod) => {
    updateFormData({
      ideas_order,
    });
  };

  const handleVotingMinTotalChange = (newVotingMinTotal: string) => {
    const voting_min_total = parseInt(newVotingMinTotal, 10);
    updateFormData({
      voting_min_total,
    });
    setValidationErrors((errors) => ({
      ...errors,
      minTotalVotesError: undefined,
    }));
  };

  const handleVotingMaxTotalChange = (newVotingMaxTotal: string | null) => {
    const voting_max_total = newVotingMaxTotal
      ? parseInt(newVotingMaxTotal, 10)
      : null;
    updateFormData({
      voting_max_total,
    });
    setValidationErrors((errors) => ({
      ...errors,
      maxTotalVotesError: undefined,
    }));
  };

  const handleVotingMaxPerIdeaChange = (newVotingMaxPerIdeaTotal: string) => {
    const voting_max_votes_per_idea = parseInt(newVotingMaxPerIdeaTotal, 10);
    updateFormData({
      voting_max_votes_per_idea,
    });
    setValidationErrors((errors) => ({
      ...errors,
      maxVotesPerOptionError: undefined,
    }));
  };

  const handleMinVotingOptionsChange = (newMinVotingOptions: string | null) => {
    const voting_min_selected_options = newMinVotingOptions
      ? parseInt(newMinVotingOptions, 10)
      : null;
    updateFormData({
      voting_min_selected_options,
    });
    setValidationErrors((errors) => ({
      ...errors,
      minSelectedOptionsError: undefined,
    }));
  };

  const toggleVotingFilteringEnabled = () => {
    updateFormData({
      voting_filtering_enabled: !formData.voting_filtering_enabled,
    });
  };

  const handleInputTermChange = (option: IOption) => {
    const input_term: InputTerm = option.value;

    updateFormData({
      input_term,
    });
  };

  const handleVoteTermChange = (option: IOption) => {
    const voteTerm: VoteTerm = option.value;

    updateFormData({
      vote_term: voteTerm,
    });
  };

  const togglePollAnonymous = () => {
    updateFormData({
      poll_anonymous: !formData.poll_anonymous,
    });
  };

  const handleDaysLimitChange = (limit: string) => {
    updateFormData({
      expire_days_limit: parseInt(limit, 10),
    });
  };

  const handleReactingThresholdChange = (threshold: string) => {
    updateFormData({
      reacting_threshold: parseInt(threshold, 10),
    });
  };

  const onPrescreeningModeChange = (
    prescreening_mode: PrescreeningMode | null
  ) => {
    updateFormData({
      prescreening_mode,
    });
  };

  const handleSurveyTitleChange = (surveyTitle: Multiloc) => {
    updateFormData({
      native_survey_title_multiloc: surveyTitle,
    });
  };

  const handleSurveyCTAChange = (CTATitle: Multiloc) => {
    updateFormData({
      native_survey_button_multiloc: CTATitle,
    });
  };

  const handleAllowMultipleResponsesChange = (value: boolean) => {
    updateFormData({
      allow_multiple_responses: value,
    });
  };

  const handleSimilarityEnabledChange = (value: boolean) => {
    updateFormData({
      similarity_enabled: value,
    });
  };

  const handleThresholdChange = (
    field: 'similarity_threshold_title' | 'similarity_threshold_body',
    value: number
  ) => {
    updateFormData({
      [field]: value,
    });
  };

  const {
    participation_method,
    submission_enabled,
    commenting_enabled,
    autoshare_results_enabled,
    reacting_enabled,
    reacting_like_method,
    reacting_like_limited_max,
    reacting_dislike_enabled,
    reacting_dislike_method,
    reacting_dislike_limited_max,
    allow_anonymous_participation,
    voting_method,
    voting_min_total,
    voting_max_total,
    voting_min_selected_options,
    voting_max_votes_per_idea,
    voting_filtering_enabled,
    survey_service,
    survey_embed_url,
    poll_anonymous,
    presentation_mode,
    ideas_order,
    input_term,
    document_annotation_embed_url,
    expire_days_limit,
    reacting_threshold,
    prescreening_mode,
    similarity_enabled,
    similarity_threshold_title,
    similarity_threshold_body,
    vote_term: voteTerm,
    available_views,
  } = formData;

  const showSurveys =
    surveys_enabled && anyIsDefined(...Object.values(surveyProviders));

  const commonGroundSummary = useParticipantActionsSummary({
    adding_statements: submission_enabled,
    voting: true,
  });

  if (!participation_method) {
    // Type check, should in practice always be defined
    return null;
  }

  const commonGroundActions = (
    <UserActions
      submission_enabled={submission_enabled || false}
      commenting_enabled={commenting_enabled || false}
      reacting_enabled={false} // The ability to configure number of likes is irrelevant for common ground
      togglePostingEnabled={togglePostingEnabled}
      toggleCommentingEnabled={toggleCommentingEnabled}
      toggleReactingEnabled={toggleReactingEnabled}
      apiErrors={apiErrors}
      reacting_like_method={reacting_like_method}
      reacting_like_limited_max={reacting_like_limited_max}
      noLikingLimitError={validationErrors.noLikingLimitError}
      handleReactingLikeMethodOnChange={handleReactingLikeMethodOnChange}
      handleLikingLimitOnChange={handleLikingLimitOnChange}
      showCommentingToggle={false}
      showReactingToggle={false}
      phaseId={panelPhaseId}
      layout={layout}
      participationMethod="common_ground"
      accessOnlyActions={[
        {
          action: 'reacting_idea',
          label: phaseActionMessages.votingOnInputs,
        },
      ]}
    />
  );

  return (
    <Container>
      <StyledSection>
        {!hideMethodPicker && (
          <ParticipationMethodPicker
            participation_method={participation_method}
            showSurveys={showSurveys}
            apiErrors={apiErrors}
            handleParticipationMethodOnChange={
              handleParticipationMethodOnChange
            }
          />
        )}
        {project_library_enabled && (
          <Box mb="20px" maxWidth="750px">
            <FeatureCallout
              icon="info-solid"
              title={<FormattedMessage {...projectMessages.needInspiration} />}
              description={
                <FormattedMessage
                  {...projectMessages.needInspirationDescription}
                  values={{
                    inspirationHubLink: (
                      <Link to="/admin/inspiration-hub" target="_blank">
                        <FormattedMessage {...projectMessages.inspirationHub} />
                      </Link>
                    ),
                  }}
                />
              }
            />
          </Box>
        )}
        {participation_method === 'common_ground' &&
          (layout === 'panel' ? (
            <>
              <Box pt="14px" mb="10px">
                <PanelHeading
                  label={formatMessage(messages.settingsGroup)}
                  expandable
                />
              </Box>
              <PanelGroup
                label={formatMessage(messages.participantActionsGroup)}
                reviewKey="participant_actions"
                summary={commonGroundSummary}
              >
                {commonGroundActions}
              </PanelGroup>
            </>
          ) : (
            commonGroundActions
          ))}

        {participation_method === 'voting' && (
          <VotingInputs
            voting_method={voting_method}
            voting_min_total={voting_min_total}
            voting_max_total={voting_max_total}
            voting_min_selected_options={voting_min_selected_options}
            voting_filtering_enabled={voting_filtering_enabled}
            commenting_enabled={commenting_enabled}
            autoshare_results_enabled={autoshare_results_enabled}
            handleMinVotingOptionsChange={handleMinVotingOptionsChange}
            handleVotingMinTotalChange={handleVotingMinTotalChange}
            handleVotingMaxTotalChange={handleVotingMaxTotalChange}
            toggleVotingFilteringEnabled={toggleVotingFilteringEnabled}
            toggleCommentingEnabled={toggleCommentingEnabled}
            toggleAutoshareResultsEnabled={toggleAutoshareResultsEnabled}
            apiErrors={apiErrors}
            validationErrors={validationErrors}
            presentation_mode={presentation_mode}
            available_views={available_views}
            handleIdeasDisplayChange={handleIdeasDisplayChange}
            handleAvailableViewsChange={handleAvailableViewsChange}
            handleVotingMethodOnChange={handleVotingMethodOnChange}
            voting_max_votes_per_idea={voting_max_votes_per_idea}
            handleMaxVotesPerOptionAmountChange={handleVotingMaxPerIdeaChange}
            similarity_enabled={similarity_enabled}
            similarity_threshold_title={similarity_threshold_title}
            similarity_threshold_body={similarity_threshold_body}
            handleSimilarityEnabledChange={handleSimilarityEnabledChange}
            handleThresholdChange={handleThresholdChange}
            handleVoteTermChange={handleVoteTermChange}
            voteTerm={voteTerm}
            layout={layout}
          />
        )}

        {participation_method === 'ideation' && (
          <IdeationInputs
            input_term={input_term}
            handleInputTermChange={handleInputTermChange}
            submission_enabled={submission_enabled}
            commenting_enabled={commenting_enabled}
            reacting_enabled={reacting_enabled}
            reacting_like_method={reacting_like_method}
            reacting_dislike_method={reacting_dislike_method}
            reacting_like_limited_max={reacting_like_limited_max}
            reacting_dislike_limited_max={reacting_dislike_limited_max}
            reacting_dislike_enabled={reacting_dislike_enabled}
            noLikingLimitError={validationErrors.noLikingLimitError}
            noDislikingLimitError={validationErrors.noDislikingLimitError}
            allow_anonymous_participation={allow_anonymous_participation}
            toggleAnonymousPostingDisabledReason={
              toggleAnonymousPostingDisabledReason
            }
            apiErrors={apiErrors}
            togglePostingEnabled={togglePostingEnabled}
            toggleCommentingEnabled={toggleCommentingEnabled}
            toggleReactingEnabled={toggleReactingEnabled}
            handleReactingLikeMethodOnChange={handleReactingLikeMethodOnChange}
            handleReactingDislikeMethodOnChange={
              handleReactingDislikeMethodOnChange
            }
            handleLikingLimitOnChange={handleLikingLimitOnChange}
            handleDislikingLimitOnChange={handleDislikingLimitOnChange}
            handleReactingDislikeEnabledOnChange={
              handleReactingDislikeEnabledOnChange
            }
            handleAllowAnonymousParticipationOnChange={
              handleAllowAnonymousParticipationOnChange
            }
            presentation_mode={presentation_mode}
            available_views={available_views}
            handleIdeasDisplayChange={handleIdeasDisplayChange}
            handleAvailableViewsChange={handleAvailableViewsChange}
            ideas_order={ideas_order}
            handleIdeaDefaultSortMethodChange={
              handleIdeaDefaultSortMethodChange
            }
            prescreening_mode={prescreening_mode}
            onPrescreeningModeChange={onPrescreeningModeChange}
            similarity_enabled={similarity_enabled}
            similarity_threshold_title={similarity_threshold_title}
            similarity_threshold_body={similarity_threshold_body}
            handleSimilarityEnabledChange={handleSimilarityEnabledChange}
            handleThresholdChange={handleThresholdChange}
            layout={layout}
            phaseId={panelPhaseId}
          />
        )}

        {participation_method === 'proposals' && (
          <ProposalsInputs
            input_term={input_term}
            handleInputTermChange={handleInputTermChange}
            submission_enabled={submission_enabled}
            commenting_enabled={commenting_enabled}
            reacting_enabled={reacting_enabled}
            reacting_like_method={reacting_like_method}
            reacting_like_limited_max={reacting_like_limited_max}
            noLikingLimitError={validationErrors.noLikingLimitError}
            allow_anonymous_participation={allow_anonymous_participation}
            toggleAnonymousPostingDisabledReason={
              toggleAnonymousPostingDisabledReason
            }
            apiErrors={apiErrors}
            togglePostingEnabled={togglePostingEnabled}
            toggleCommentingEnabled={toggleCommentingEnabled}
            toggleReactingEnabled={toggleReactingEnabled}
            handleReactingLikeMethodOnChange={handleReactingLikeMethodOnChange}
            handleLikingLimitOnChange={handleLikingLimitOnChange}
            handleAllowAnonymousParticipationOnChange={
              handleAllowAnonymousParticipationOnChange
            }
            presentation_mode={presentation_mode}
            available_views={available_views}
            handleIdeasDisplayChange={handleIdeasDisplayChange}
            handleAvailableViewsChange={handleAvailableViewsChange}
            ideas_order={ideas_order}
            handleIdeaDefaultSortMethodChange={
              handleIdeaDefaultSortMethodChange
            }
            expire_days_limit={expire_days_limit}
            handleDaysLimitChange={handleDaysLimitChange}
            reacting_threshold={reacting_threshold}
            expireDateLimitError={validationErrors.expireDateLimitError}
            handleReactingThresholdChange={handleReactingThresholdChange}
            reactingThresholdError={validationErrors.reactingThresholdError}
            prescreening_mode={prescreening_mode}
            onPrescreeningModeChange={onPrescreeningModeChange}
            similarity_enabled={similarity_enabled}
            similarity_threshold_title={similarity_threshold_title}
            similarity_threshold_body={similarity_threshold_body}
            handleSimilarityEnabledChange={handleSimilarityEnabledChange}
            handleThresholdChange={handleThresholdChange}
            layout={layout}
            phaseId={panelPhaseId}
          />
        )}

        {participation_method === 'poll' && (
          <PollInputs
            responsesEnabled={submission_enabled !== false}
            onToggleResponses={toggleResponseCollection}
            poll_anonymous={poll_anonymous}
            apiErrors={apiErrors}
            togglePollAnonymous={togglePollAnonymous}
            layout={layout}
            phaseId={panelPhaseId}
          />
        )}

        {participation_method === 'document_annotation' && (
          <SectionField>
            <Box display="flex" alignItems="center">
              <Box mr="8px">
                <SubSectionTitle>
                  {formatMessage(messages.konveioDocumentAnnotationEmbedUrl)}
                </SubSectionTitle>
              </Box>
              <IconTooltip
                content={
                  <FormattedMessage
                    {...messages.konveioSupport}
                    values={{
                      supportArticleLink: (
                        <a
                          href={formatMessage(messages.konveioSupportPageURL2)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {formatMessage(messages.konveioSupportArticle)}
                        </a>
                      ),
                    }}
                  />
                }
              />
            </Box>
            <Input
              onChange={handleDocumentAnnotationEmbedUrlChange}
              type="text"
              value={document_annotation_embed_url}
            />
            <Error
              apiErrors={apiErrors && apiErrors.document_annotation_embed_url}
            />
          </SectionField>
        )}

        {participation_method === 'native_survey' && (
          <NativeSurveyInputs
            surveyPlacement={surveyPlacement}
            apiErrors={apiErrors}
            phase={phase}
            formData={formData}
            handleSurveyTitleChange={handleSurveyTitleChange}
            handleSurveyCTAChange={handleSurveyCTAChange}
            handleAllowMultipleResponsesChange={
              handleAllowMultipleResponsesChange
            }
            toggleSubmissionEnabled={togglePostingEnabled}
            layout={layout}
          />
        )}
        {participation_method === 'survey' && (
          <SurveyInputs
            responsesEnabled={submission_enabled !== false}
            onToggleResponses={toggleResponseCollection}
            survey_service={survey_service}
            survey_embed_url={survey_embed_url}
            apiErrors={apiErrors}
            surveyProviders={surveyProviders}
            handleSurveyProviderChange={handleSurveyProviderChange}
            handleSurveyEmbedUrlChange={handleSurveyEmbedUrlChange}
            layout={layout}
            phaseId={panelPhaseId}
          />
        )}
      </StyledSection>
    </Container>
  );
};

export default PhaseParticipationConfig;
