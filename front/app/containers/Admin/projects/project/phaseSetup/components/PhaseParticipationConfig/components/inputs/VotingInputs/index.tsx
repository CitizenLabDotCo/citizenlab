import React, { useState } from 'react';

import {
  Toggle,
  IconTooltip,
  Text,
  Box,
  colors,
} from '@citizenlab/cl2-component-library';
import styled from 'styled-components';
import { CLErrors, IOption } from 'typings';

import Banner from 'design-system/Banner';

import { PresentationMode, VoteTerm, VotingMethod } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';

import PhaseActionAccessRow from 'containers/Admin/projects/_shared/components/PhaseActionAccessRow';
import phaseActionMessages from 'containers/Admin/projects/_shared/components/phaseActions/messages';
import PanelGroup from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelGroup';
import PanelHeading from 'containers/Admin/projects/_shared/components/SettingsPanel/PanelHeading';
import usePhaseInputTerm from 'containers/Admin/projects/_shared/components/usePhaseInputTerm';

import useApiErrorText from 'components/admin/MultilocFields/useApiErrorText';
import {
  SectionDescription,
  SectionField,
  SubSectionTitle,
  SubSectionTitleWithDescription,
} from 'components/admin/Section';
import SettingToggleRow from 'components/admin/SettingToggleRow';
import Error from 'components/UI/Error';
import Warning from 'components/UI/Warning';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import Link from 'utils/cl-router/Link';
import { useParams } from 'utils/router';

import messages from '../../../../../../messages';
import { ValidationErrors } from '../../../../../typings';
import configMessages from '../../../messages';
import SimilarityDetectionConfig from '../../shared/SimilarityDetectionConfig';
import { ToggleRow } from '../../shared/styling';
import ViewSelector from '../../shared/ViewSelector';
import ActionToggle from '../_shared/ActionToggle';
import ActionToggleRow from '../_shared/ActionToggleRow';
import useParticipantActionsSummary from '../_shared/useParticipantActionsSummary';

import votingMessages from './messages';
import styles from './VotingInputs.module.css';
import VotingMethodChangeModal from './VotingMethodChangeModal';
import BudgetingInputs from './votingMethodInputs/BudgetingInputs';
import MultipleVotingInputs from './votingMethodInputs/MultipleVotingInputs';
import ShareResultsToggle from './votingMethodInputs/ShareResultsToggle/ShareResultsToggle';
import SingleVotingInputs from './votingMethodInputs/SingleVotingInputs';
import VotingMethodPanelSettings from './VotingMethodPanelSettings';
import VotingMethodSelector from './VotingMethodSelector';
import 'design-system/tokens.css';

export const StyledSectionDescription = styled(SectionDescription)`
  margin-top: 0;
  margin-bottom: 20px;
`;

const WideToggleRow = styled(ToggleRow)`
  max-width: 500px;
`;

export interface VotingInputsProps {
  voting_method: VotingMethod | null | undefined;
  voting_min_total: number | null | undefined;
  voting_max_total: number | null | undefined;
  commenting_enabled: boolean | null | undefined;
  autoshare_results_enabled: boolean | null | undefined;
  voting_max_votes_per_idea?: number | null;
  voting_min_selected_options?: number | null;
  voting_filtering_enabled?: boolean | null;
  handleMinVotingOptionsChange: (newMinVotingOptions: string | null) => void;
  handleVotingMinTotalChange: (newVotingMinTotal: string) => void;
  handleVotingMaxTotalChange: (newVotingMaxTotal: string | null) => void;
  handleMaxVotesPerOptionAmountChange: (newMaxVotesPerOption: string) => void;
  toggleVotingFilteringEnabled: () => void;
  handleVoteTermChange: (option: IOption) => void;
  voteTerm?: VoteTerm;
  toggleCommentingEnabled: () => void;
  toggleAutoshareResultsEnabled: () => void;
  apiErrors: CLErrors | null | undefined;
  validationErrors: ValidationErrors;
  presentation_mode: 'card' | 'map' | 'feed' | null | undefined;
  available_views: PresentationMode[] | null | undefined;
  handleIdeasDisplayChange: (
    presentation_mode: 'map' | 'card' | 'feed'
  ) => void;
  handleAvailableViewsChange: (
    available_views: PresentationMode[],
    presentation_mode?: PresentationMode
  ) => void;
  handleVotingMethodOnChange: (voting_method: VotingMethod) => void;
  similarity_enabled?: boolean | null;
  similarity_threshold_title: number | null | undefined;
  similarity_threshold_body: number | null | undefined;
  handleSimilarityEnabledChange: (value: boolean) => void;
  handleThresholdChange: (
    field: 'similarity_threshold_title' | 'similarity_threshold_body',
    value: number
  ) => void;
  layout?: 'page' | 'panel';
}

const VotingInputs = ({
  voting_method,
  voting_min_total,
  voting_max_total,
  voting_min_selected_options,
  voting_filtering_enabled,
  commenting_enabled,
  autoshare_results_enabled,
  voting_max_votes_per_idea,
  handleVotingMinTotalChange,
  handleVotingMaxTotalChange,
  toggleCommentingEnabled,
  toggleAutoshareResultsEnabled,
  handleMaxVotesPerOptionAmountChange,
  handleMinVotingOptionsChange,
  toggleVotingFilteringEnabled,
  apiErrors,
  validationErrors,
  presentation_mode,
  available_views,
  handleIdeasDisplayChange,
  handleAvailableViewsChange,
  handleVotingMethodOnChange,
  similarity_enabled,
  similarity_threshold_title,
  similarity_threshold_body,
  handleSimilarityEnabledChange,
  handleThresholdChange,
  handleVoteTermChange,
  voteTerm,
  layout = 'page',
}: VotingInputsProps) => {
  const { formatMessage } = useIntl();
  const getApiErrorMessage = useApiErrorText();
  const actionsSummary = useParticipantActionsSummary({
    voting: true,
    commenting_enabled,
  });
  const { projectId, phaseId } = useParams({ strict: false });
  const { data: phase } = usePhase(phaseId);
  const phaseInputTerm = usePhaseInputTerm({
    phaseId,
    participationMethod: 'voting',
  });
  const [pendingVotingMethod, setPendingVotingMethod] =
    useState<VotingMethod | null>(null);

  const hasVotes =
    !!phase &&
    (phase.data.attributes.votes_count > 0 ||
      phase.data.attributes.baskets_count > 0);
  const panel = layout === 'panel';

  const handleVotingMethodSelect = (method: VotingMethod) => {
    if (method === voting_method) return;

    if (panel && hasVotes && method !== phase.data.attributes.voting_method) {
      setPendingVotingMethod(method);
    } else {
      handleVotingMethodOnChange(method);
    }
  };

  const getVoteTypeDescription = () => {
    switch (voting_method) {
      case 'multiple_voting':
        return formatMessage(messages.multipleVotesPerOption);
      case 'single_voting':
        return formatMessage(messages.singleVotePerOption);
      case 'budgeting':
        return formatMessage(messages.budgetAllocation);
      default:
        return '';
    }
  };

  const methodSelector = (
    <VotingMethodSelector
      voting_method={voting_method}
      handleVotingMethodOnChange={handleVotingMethodSelect}
      layout={layout}
    />
  );

  const changeModal = (
    <VotingMethodChangeModal
      opened={pendingVotingMethod !== null}
      onClose={() => setPendingVotingMethod(null)}
      onConfirm={() => {
        if (pendingVotingMethod) {
          handleVotingMethodOnChange(pendingVotingMethod);
        }
        setPendingVotingMethod(null);
      }}
    />
  );

  const similarity = (
    <SimilarityDetectionConfig
      variant={panel ? 'panel' : undefined}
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
      inputTerm="option"
      presentation_mode={presentation_mode}
      available_views={available_views}
      apiErrors={apiErrors}
      handleIdeasDisplayChange={handleIdeasDisplayChange}
      handleAvailableViewsChange={handleAvailableViewsChange}
      title={messages.defaultViewOptions}
      hideFeed
      variant={panel ? 'panel' : undefined}
    />
  );

  if (panel) {
    const commentingError = getApiErrorMessage(apiErrors?.commenting_enabled);

    return (
      <>
        <div className={styles.heading}>
          <PanelHeading
            label={formatMessage(configMessages.settingsGroup)}
            expandable
          />
        </div>
        {/* Open by default: the method is the decision that defines the phase. */}
        <PanelGroup
          label={formatMessage(votingMessages.votingMethodSelectorTitle)}
          reviewKey="voting_method"
          reviewNeedsChoice={!voting_method}
          defaultOpen
        >
          {methodSelector}
          {voting_method && (
            <div className={styles.methodSettings}>
              {/* Remounts per method, as switching resets the vote limits. */}
              <VotingMethodPanelSettings
                key={voting_method}
                voting_method={voting_method}
                voting_min_total={voting_min_total}
                voting_max_total={voting_max_total}
                voting_max_votes_per_idea={voting_max_votes_per_idea}
                voting_min_selected_options={voting_min_selected_options}
                voteTerm={voteTerm}
                apiErrors={apiErrors}
                validationErrors={validationErrors}
                handleVotingMinTotalChange={handleVotingMinTotalChange}
                handleVotingMaxTotalChange={handleVotingMaxTotalChange}
                handleMaxVotesPerOptionAmountChange={
                  handleMaxVotesPerOptionAmountChange
                }
                handleMinVotingOptionsChange={handleMinVotingOptionsChange}
                handleVoteTermChange={handleVoteTermChange}
              />
            </div>
          )}
        </PanelGroup>
        <PanelGroup
          label={formatMessage(configMessages.participantActionsGroup)}
          reviewKey="participant_actions"
          summary={actionsSummary}
          hasError={!!commentingError}
        >
          {/* One block, so the rows sit as close as in the other methods. */}
          <div>
            {phaseId && (
              <PhaseActionAccessRow
                phaseId={phaseId}
                action="voting"
                label={configMessages.votingAction}
              />
            )}
            <ActionToggleRow
              phaseId={phaseId}
              action="commenting_idea"
              error={
                commentingError && (
                  <Banner tone="error">{commentingError}</Banner>
                )
              }
            >
              <ActionToggle
                layout="panel"
                checked={!!commenting_enabled}
                onChange={toggleCommentingEnabled}
                label={formatMessage(phaseActionMessages.commentingOnInputs, {
                  inputTerm: phaseInputTerm,
                })}
              />
            </ActionToggleRow>
            {phaseId && (
              <PhaseActionAccessRow
                phaseId={phaseId}
                action="attending_event"
                label={messages.attendingEventAction}
              />
            )}
          </div>
        </PanelGroup>
        <PanelGroup
          label={formatMessage(configMessages.votingDisplayGroup)}
          defaultOpen
        >
          <div className={styles.displaySettings}>
            <SettingToggleRow
              title={formatMessage(messages.enabledVotingFiltering)}
              description={formatMessage(messages.votingFilteringEnabled)}
              checked={!!voting_filtering_enabled}
              onChange={toggleVotingFilteringEnabled}
            />
            {similarity}
          </div>
        </PanelGroup>
        {views}
        {changeModal}
      </>
    );
  }

  return (
    <>
      {methodSelector}
      <Box paddingLeft="32px" borderLeft={`1px solid ${colors.divider}`}>
        <Box my="16px" maxWidth="700px">
          <Warning>
            <FormattedMessage
              {...messages.learnMoreVotingMethod}
              values={{
                b: (chunks) => (
                  <strong style={{ fontWeight: 'bold' }}>{chunks}</strong>
                ),
                voteTypeDescription: getVoteTypeDescription(),
                optionAnalysisArticleLink: (
                  <a
                    href="https://support.govocal.com/en/articles/527581-voting-and-prioritization-methods-for-enhanced-decision-making"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FormattedMessage {...messages.optionAnalysisLinkText} />
                  </a>
                ),
              }}
            />
          </Warning>
        </Box>
        <SectionField>
          <SubSectionTitleWithDescription>
            <FormattedMessage {...messages.optionsToVoteOn} />
          </SubSectionTitleWithDescription>
          {phaseId && projectId ? (
            <FormattedMessage
              {...messages.optionsToVoteOnDescription}
              values={{
                optionsPageLink: (
                  <Link
                    to="/admin/projects/$projectId/phases/$phaseId/ideas"
                    params={{ projectId, phaseId }}
                    rel="noreferrer"
                  >
                    <FormattedMessage {...messages.optionsPageText} />
                  </Link>
                ),
              }}
            />
          ) : (
            <FormattedMessage {...messages.optionsToVoteOnDescWihoutPhase} />
          )}
        </SectionField>
        {voting_method === 'budgeting' && (
          <BudgetingInputs
            voting_min_total={voting_min_total}
            voting_max_total={voting_max_total}
            minTotalVotesError={validationErrors.minTotalVotesError}
            maxTotalVotesError={validationErrors.maxTotalVotesError}
            apiErrors={apiErrors}
            handleMinBudgetingAmountChange={handleVotingMinTotalChange}
            handleMaxBudgetingAmountChange={handleVotingMaxTotalChange}
          />
        )}
        {voting_method === 'multiple_voting' && (
          <MultipleVotingInputs
            voting_max_total={voting_max_total}
            apiErrors={apiErrors}
            maxTotalVotesError={validationErrors.maxTotalVotesError}
            maxVotesPerOptionError={validationErrors.maxVotesPerOptionError}
            voting_max_votes_per_idea={voting_max_votes_per_idea}
            handleMaxVotingAmountChange={handleVotingMaxTotalChange}
            handleMaxVotesPerOptionAmountChange={
              handleMaxVotesPerOptionAmountChange
            }
            handleVoteTermChange={handleVoteTermChange}
            voteTerm={voteTerm}
            voting_min_selected_options={voting_min_selected_options}
            handleMinVotingOptionsChange={handleMinVotingOptionsChange}
            minSelectedOptionsError={validationErrors.minSelectedOptionsError}
          />
        )}
        {voting_method === 'single_voting' && (
          <SingleVotingInputs
            voting_max_total={voting_max_total}
            voting_min_selected_options={voting_min_selected_options}
            apiErrors={apiErrors}
            maxTotalVotesError={validationErrors.maxTotalVotesError}
            handleMaxVotingAmountChange={handleVotingMaxTotalChange}
            handleMinVotingOptionsChange={handleMinVotingOptionsChange}
            minSelectedOptionsError={validationErrors.minSelectedOptionsError}
          />
        )}
        <SectionField>
          <SubSectionTitleWithDescription>
            <FormattedMessage {...messages.enabledActionsForUsers} />
            <IconTooltip
              content={<FormattedMessage {...messages.enabledActionsTooltip} />}
            />
          </SubSectionTitleWithDescription>
          <StyledSectionDescription>
            <FormattedMessage {...messages.enabledActionsForUsersDescription} />
          </StyledSectionDescription>
          <ActionToggleRow action="commenting_idea">
            <Toggle
              checked={!!commenting_enabled}
              onChange={toggleCommentingEnabled}
              label={formatMessage(messages.inputCommentingEnabled)}
            />
          </ActionToggleRow>
          <Text mb="0px" pb="0px" color={'textSecondary'} fontSize="s">
            {formatMessage(messages.commentingBias)}
          </Text>
          <Error apiErrors={apiErrors && apiErrors.commenting_enabled} />
        </SectionField>
        <SectionField>
          <SubSectionTitle>
            <FormattedMessage {...messages.enabledVotingFiltering} />
          </SubSectionTitle>
          <WideToggleRow>
            <Toggle
              checked={!!voting_filtering_enabled}
              onChange={toggleVotingFilteringEnabled}
              label={formatMessage(messages.votingFilteringEnabled)}
            />
          </WideToggleRow>
          <Error apiErrors={apiErrors && apiErrors.votingFilteringEnabled} />
        </SectionField>

        <ShareResultsToggle
          autoshare_results_enabled={autoshare_results_enabled}
          toggleAutoshareResultsEnabled={toggleAutoshareResultsEnabled}
          apiErrors={apiErrors}
        />

        {similarity}
        {views}
      </Box>
    </>
  );
};

export default VotingInputs;
