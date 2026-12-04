import React, { useState } from 'react';

import { IOption } from '@citizenlab/cl2-component-library';
import { CLErrors } from 'typings';

import {
  IdeaSortMethod,
  InputTerm,
  PresentationMode,
  PrescreeningMode,
} from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import ExpandAllContext from 'containers/Admin/projects/_shared/components/SettingsPanel/ExpandAllContext';
import PanelGroup from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelGroup';
import PanelHeading from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelHeading';
import projectMessages from 'containers/Admin/projects/project/messages';

import AnonymousPostingToggle from 'components/admin/AnonymousPostingToggle';
import useApiErrorText from 'components/admin/MultilocFields/useApiErrorText';

import { useIntl } from 'utils/cl-intl';
import { useSearch } from 'utils/router';

import configMessages from '../../../messages';
import CustomFieldPicker from '../../shared/CustomFieldPicker';
import SimilarityDetectionConfig from '../../shared/SimilarityDetectionConfig';
import ViewSelector from '../../shared/ViewSelector';
import ModerationAssignee, {
  AssigneeDraft,
} from '../_shared/ModerationAssignee';
import PrescreeningModeSelector from '../_shared/PrescreeningModeSelector';
import ReactionLimitSettings from '../_shared/ReactionLimitSettings';
import SortingPicker from '../_shared/SortingPicker';
import useAssigneeSummary from '../_shared/useAssigneeSummary';
import useParticipantActionsSummary from '../_shared/useParticipantActionsSummary';
import UserActions from '../_shared/UserActions';

import DislikingSettings from './DislikingSettings';
import DislikingToggle from './DislikingToggle';
import styles from './IdeationInputs.module.css';
import 'design-system/tokens.css';

const NO_EXPAND_ALL = { count: 0, opened: false };

interface Props {
  input_term: InputTerm | undefined;
  handleInputTermChange: (option: IOption) => void;
  submission_enabled?: boolean | null;
  commenting_enabled?: boolean | null;
  reacting_enabled?: boolean | null;
  reacting_like_method: 'unlimited' | 'limited' | null | undefined;
  reacting_like_limited_max: number | null | undefined;
  similarity_enabled?: boolean | null;
  similarity_threshold_title: number | null | undefined;
  similarity_threshold_body: number | null | undefined;
  allow_anonymous_participation: boolean | null | undefined;
  toggleAnonymousPostingDisabledReason?: string;
  noLikingLimitError?: string;
  reacting_dislike_enabled: boolean | null | undefined;
  reacting_dislike_method: 'unlimited' | 'limited' | null | undefined;
  reacting_dislike_limited_max: number | null | undefined;
  noDislikingLimitError?: string;
  apiErrors: CLErrors | null | undefined;
  togglePostingEnabled: () => void;
  toggleCommentingEnabled: () => void;
  toggleReactingEnabled: () => void;
  handleReactingLikeMethodOnChange: (
    reacting_like_method: 'unlimited' | 'limited'
  ) => void;
  handleReactingDislikeMethodOnChange: (
    reacting_dislike_method: 'unlimited' | 'limited'
  ) => void;
  handleLikingLimitOnChange: (reacting_like_limited_max: string) => void;
  handleDislikingLimitOnChange: (reacting_dislike_limited_max: string) => void;
  handleReactingDislikeEnabledOnChange: (
    reacting_dislike_enabled: boolean
  ) => void;
  handleAllowAnonymousParticipationOnChange: (
    allow_anonymous_participation: boolean
  ) => void;
  presentation_mode: PresentationMode | null | undefined;
  available_views: PresentationMode[] | null | undefined;
  handleIdeasDisplayChange: (presentation_mode: PresentationMode) => void;
  handleAvailableViewsChange: (
    available_views: PresentationMode[],
    presentation_mode?: PresentationMode
  ) => void;
  ideas_order: IdeaSortMethod | undefined;
  handleIdeaDefaultSortMethodChange: (ideas_order: IdeaSortMethod) => void;
  prescreening_mode: PrescreeningMode | null | undefined;
  onPrescreeningModeChange: (mode: PrescreeningMode | null) => void;
  handleSimilarityEnabledChange: (value: boolean) => void;
  handleThresholdChange: (
    field: 'similarity_threshold_title' | 'similarity_threshold_body',
    value: number
  ) => void;
  layout?: 'page' | 'panel';
  phaseId?: string;
}

const IdeationInputs = ({
  input_term,
  handleInputTermChange,
  submission_enabled,
  commenting_enabled,
  reacting_enabled,
  reacting_like_method,
  reacting_dislike_method,
  allow_anonymous_participation,
  toggleAnonymousPostingDisabledReason,
  reacting_like_limited_max,
  reacting_dislike_limited_max,
  reacting_dislike_enabled,
  noLikingLimitError,
  noDislikingLimitError,
  apiErrors,
  togglePostingEnabled,
  toggleCommentingEnabled,
  toggleReactingEnabled,
  handleReactingLikeMethodOnChange,
  handleReactingDislikeMethodOnChange,
  handleLikingLimitOnChange,
  handleDislikingLimitOnChange,
  handleReactingDislikeEnabledOnChange,
  handleAllowAnonymousParticipationOnChange,
  presentation_mode,
  available_views,
  handleIdeasDisplayChange,
  handleAvailableViewsChange,
  ideas_order,
  handleIdeaDefaultSortMethodChange,
  prescreening_mode,
  onPrescreeningModeChange,
  similarity_enabled,
  similarity_threshold_title,
  similarity_threshold_body,
  handleSimilarityEnabledChange,
  handleThresholdChange,
  layout = 'page',
  phaseId,
}: Props) => {
  const { formatMessage } = useIntl();
  const { setup_action } = useSearch({ strict: false });
  const [assigneeDraft, setAssigneeDraft] = useState<AssigneeDraft>();
  const assigneeSummary = useAssigneeSummary(phaseId, assigneeDraft);
  const actionsSummary = useParticipantActionsSummary({
    submission_enabled,
    commenting_enabled,
    reacting_enabled,
  });
  const getApiErrorMessage = useApiErrorText();
  const prescreeningIdeationEnabled = useFeatureFlag({
    name: 'prescreening_ideation',
  });

  const anonymity = (
    <AnonymousPostingToggle
      variant={layout === 'panel' ? 'panel' : undefined}
      allow_anonymous_participation={allow_anonymous_participation}
      handleAllowAnonymousParticipationOnChange={
        handleAllowAnonymousParticipationOnChange
      }
      disabledReason={toggleAnonymousPostingDisabledReason}
    />
  );

  const inputTerm = (
    <CustomFieldPicker
      input_term={input_term}
      handleInputTermChange={handleInputTermChange}
    />
  );

  const screening = prescreeningIdeationEnabled ? (
    <PrescreeningModeSelector
      variant={layout === 'panel' ? 'panel' : undefined}
      prescreening_mode={prescreening_mode}
      onPrescreeningModeChange={onPrescreeningModeChange}
    />
  ) : null;

  const likes = reacting_enabled && (
    <ReactionLimitSettings
      name="likingmethod"
      nested
      title={formatMessage(projectMessages.likingMethodTitle)}
      method={reacting_like_method}
      max={reacting_like_limited_max}
      maxLabel={formatMessage(projectMessages.maxLikes)}
      onMethodChange={handleReactingLikeMethodOnChange}
      onMaxChange={handleLikingLimitOnChange}
      methodError={getApiErrorMessage(apiErrors?.reacting_method)}
      maxError={
        [noLikingLimitError, getApiErrorMessage(apiErrors?.reacting_limit)]
          .filter(Boolean)
          .join(' ') || undefined
      }
    />
  );

  const dislikingToggle = (
    <DislikingToggle
      reacting_enabled={reacting_enabled}
      reacting_dislike_enabled={reacting_dislike_enabled}
      reacting_dislike_method={reacting_dislike_method}
      reacting_dislike_limited_max={reacting_dislike_limited_max}
      noDislikingLimitError={noDislikingLimitError}
      apiErrors={apiErrors}
      handleReactingDislikeEnabledOnChange={
        handleReactingDislikeEnabledOnChange
      }
      handleReactingDislikeMethodOnChange={handleReactingDislikeMethodOnChange}
      handleDislikingLimitOnChange={handleDislikingLimitOnChange}
    />
  );

  const userActions = (
    <UserActions
      submission_enabled={submission_enabled || false}
      commenting_enabled={commenting_enabled || false}
      reacting_enabled={reacting_enabled || false}
      togglePostingEnabled={togglePostingEnabled}
      toggleCommentingEnabled={toggleCommentingEnabled}
      toggleReactingEnabled={toggleReactingEnabled}
      apiErrors={apiErrors}
      reacting_like_method={reacting_like_method}
      reacting_like_limited_max={reacting_like_limited_max}
      noLikingLimitError={noLikingLimitError}
      handleReactingLikeMethodOnChange={handleReactingLikeMethodOnChange}
      handleLikingLimitOnChange={handleLikingLimitOnChange}
      phaseId={phaseId}
      layout={layout}
      participationMethod="ideation"
      inputTerm={input_term}
      reactingSettings={
        layout === 'panel' && (
          <>
            <div className={styles.reactingSettings}>{likes}</div>
            {dislikingToggle}
          </>
        )
      }
    />
  );

  const disliking = (
    <DislikingSettings
      reacting_enabled={reacting_enabled}
      reacting_dislike_enabled={reacting_dislike_enabled}
      reacting_dislike_method={reacting_dislike_method}
      reacting_dislike_limited_max={reacting_dislike_limited_max}
      noDislikingLimitError={noDislikingLimitError}
      apiErrors={apiErrors}
      handleReactingDislikeEnabledOnChange={
        handleReactingDislikeEnabledOnChange
      }
      handleReactingDislikeMethodOnChange={handleReactingDislikeMethodOnChange}
      handleDislikingLimitOnChange={handleDislikingLimitOnChange}
    />
  );

  const similarity = (
    <SimilarityDetectionConfig
      variant={layout === 'panel' ? 'panel' : undefined}
      apiErrors={apiErrors}
      similarity_enabled={similarity_enabled}
      similarity_threshold_title={similarity_threshold_title}
      similarity_threshold_body={similarity_threshold_body}
      handleSimilarityEnabledChange={handleSimilarityEnabledChange}
      handleThresholdChange={handleThresholdChange}
    />
  );

  const views = (
    <ViewSelector
      inputTerm={input_term}
      variant={layout === 'panel' ? 'panel' : undefined}
      presentation_mode={presentation_mode}
      available_views={available_views}
      apiErrors={apiErrors}
      handleIdeasDisplayChange={handleIdeasDisplayChange}
      handleAvailableViewsChange={handleAvailableViewsChange}
    />
  );

  const sorting = (
    <SortingPicker
      variant={layout === 'panel' ? 'panel' : undefined}
      options={[
        { key: 'trending', value: 'trending' },
        { key: 'comments_count', value: 'comments_count' },
        { key: 'random', value: 'random' },
        { key: 'popular', value: 'popular' },
        { key: 'newest', value: 'new' },
        { key: 'oldest', value: '-new' },
      ]}
      ideas_order={ideas_order}
      apiErrors={apiErrors}
      handleIdeaDefaultSortMethodChange={handleIdeaDefaultSortMethodChange}
    />
  );

  if (layout === 'panel') {
    return (
      <>
        <div className={styles.heading}>
          <PanelHeading
            label={formatMessage(configMessages.howInputsAreShown, {
              inputTerm: input_term ?? 'idea',
            })}
          />
        </div>
        <ExpandAllContext.Provider value={NO_EXPAND_ALL}>
          {views}
          {sorting}
        </ExpandAllContext.Provider>
        <div className={styles.heading}>
          <PanelHeading
            label={formatMessage(configMessages.settingsGroup)}
            expandable
          />
        </div>
        <PanelGroup
          label={formatMessage(configMessages.participantActionsGroup)}
          reviewKey="participant_actions"
          summary={actionsSummary}
          hasError={
            !!noLikingLimitError ||
            !!noDislikingLimitError ||
            !!apiErrors?.reacting_limit ||
            !!apiErrors?.reacting_method ||
            !!apiErrors?.submission_enabled ||
            !!apiErrors?.commenting_enabled ||
            !!apiErrors?.reacting_enabled
          }
        >
          {userActions}
        </PanelGroup>
        <div id="phase-moderation-settings">
          <PanelGroup
            label={formatMessage(configMessages.moderationGroup)}
            defaultOpen={setup_action === 'moderation'}
            summary={assigneeSummary}
          >
            <div className={styles.moderation}>
              <ModerationAssignee
                phaseId={phaseId}
                assignee={assigneeDraft}
                onAssigneeChange={setAssigneeDraft}
              />
              {screening}
              {anonymity}
              {similarity}
            </div>
          </PanelGroup>
        </div>
      </>
    );
  }

  return (
    <>
      {anonymity}
      {inputTerm}
      {screening}
      {userActions}
      {disliking}
      {similarity}
      {views}
      {sorting}
    </>
  );
};

export default IdeationInputs;
