import React, { useEffect, useState } from 'react';

import {
  Box,
  IconButton,
  colors,
  Dropdown,
  DropdownListItem,
  Spinner,
} from '@citizenlab/cl2-component-library';
import { useQueryClient } from '@tanstack/react-query';
import { stringify } from 'qs';

import { IAddAnalysis } from 'api/analyses/types';
import useAddAnalysis, {
  addAnalysisMutationKey,
} from 'api/analyses/useAddAnalysis';
import useAnalyses from 'api/analyses/useAnalyses';
import useUpdateAnalysis from 'api/analyses/useUpdateAnalysis';
import { IInputsFilterParams } from 'api/analysis_inputs/types';
import useAnalysisInsights from 'api/analysis_insights/useAnalysisInsights';
import useAnalysisSummaries from 'api/analysis_summaries/useAnalysisSummaries';
import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import AskAiInManageLink from 'components/admin/AskAiInManageLink';
import ButtonWithLink from 'components/UI/ButtonWithLink';
import Warning from 'components/UI/Warning';

import { useIntl } from 'utils/cl-intl';
import clHistory from 'utils/cl-router/history';
import { isObject } from 'utils/helperUtils';
import { useParams, useSearch } from 'utils/router';

import messages from '../../../messages';
import { TextResponseSource } from '../utils';

import AnalysisInsights from './AnalysisInsights';
import {
  filterForCommunityMonitorQuarter,
  isFollowUpFiltered,
  isOtherFiltered,
} from './utils';

// Minimum number of (non-empty) text responses before the analysis is created
// automatically (which in turn triggers its default summary). Used by both the
// auto-create guard and the info box that explains it, so the two can't drift.
// ./AnalysisInsights gates its default summary on the same textResponsesCount
// and threshold value, so all three stay in step.
const AUTO_ANALYSIS_MIN_RESPONSES = 10;

// The mutation cache types every mutation's variables as unknown.
const isAddAnalysis = (variables: unknown): variables is IAddAnalysis =>
  isObject(variables) &&
  ['projectId', 'phaseId', 'mainCustomField'].every(
    (key) => variables[key] === undefined || typeof variables[key] === 'string'
  );

type Props = {
  customFieldId: string;
  textResponsesCount: number;
  textResponseSource?: TextResponseSource;
  projectId?: string;
  phaseId?: string;
};

const Analysis = ({
  customFieldId,
  textResponsesCount,
  textResponseSource,
  ...props
}: Props) => {
  const search = useSearch({ strict: false });
  const { data: appConfig } = useAppConfiguration();
  const [dropdownOpened, setDropdownOpened] = useState(false);
  const { formatMessage } = useIntl();
  const redesigned = useProjectBackofficeRedesign();
  const queryClient = useQueryClient();
  const { mutate: addAnalysis, isPending: isAddAnalysisLoading } =
    useAddAnalysis();
  const { mutate: updateAnalysis, isPending } = useUpdateAnalysis();

  const { projectId: projectIdParam, phaseId: phaseIdParam } = useParams({
    strict: false,
  }) as {
    projectId: string;
    phaseId: string;
  };

  const projectId = props.projectId || projectIdParam;
  const phaseId = props.phaseId || phaseIdParam;

  const isCommunityMonitor =
    appConfig?.data.attributes.settings.community_monitor?.project_id ===
    projectId;

  const { data: analyses, isLoading: isAnalysesLoading } = useAnalyses({
    projectId: phaseId ? undefined : projectId,
    phaseId,
  });

  const relevantAnalysis =
    analyses?.data &&
    analyses.data.find(
      (analysis) =>
        analysis.relationships.main_custom_field?.data?.id === customFieldId
    );

  const { data: insightsData, isLoading: isInsightsLoading } =
    useAnalysisInsights({
      analysisId: relevantAnalysis?.id,
    });

  // Fetch the analysis summaries if we're looking at the Community Monitor
  // (So we can filter the analyses by quarter)
  const analysisSummaryIds = insightsData?.data.map(
    (insight) => insight.relationships.insightable.data.id
  );
  const analysisSummaries = useAnalysisSummaries({
    ids:
      analysisSummaryIds?.map((id) => ({
        analysisId: relevantAnalysis?.id,
        summaryId: id,
      })) || [],
    enabled: isCommunityMonitor,
  });

  // Filter the insights if necessary
  const insights = isCommunityMonitor
    ? filterForCommunityMonitorQuarter({
        insights: insightsData,
        yearParam: search.year,
        quarterParam: search.quarter,
        analysisSummaries,
      })
    : insightsData;

  // Only insights generated scoped to *this box's* responses belong here — the
  // "other" option for select questions, or non-empty follow-up text for
  // sentiment questions. Each insightable's stored filters are side-loaded on
  // the insights response; drop any (summary or Q&A) generated over the whole
  // question (e.g. on the Explore page).
  const filtersByInsightableId: Record<
    string,
    IInputsFilterParams | undefined
  > = {};
  insightsData?.included?.forEach((included) => {
    if (included.type === 'summary' || included.type === 'analysis_question') {
      filtersByInsightableId[included.id] = included.attributes?.filters;
    }
  });

  const requiresScopedInsights =
    textResponseSource === 'other_option' || textResponseSource === 'follow_up';

  const displayedInsights = requiresScopedInsights
    ? {
        data: (insights?.data ?? []).filter((insight) => {
          const filters =
            filtersByInsightableId[insight.relationships.insightable.data.id];
          return textResponseSource === 'other_option'
            ? isOtherFiltered(filters, customFieldId)
            : isFollowUpFiltered(filters);
        }),
      }
    : insights;

  // Create an analysis if there are no analyses yet
  useEffect(() => {
    if (
      !analyses ||
      !customFieldId ||
      relevantAnalysis ||
      textResponsesCount <= AUTO_ANALYSIS_MIN_RESPONSES
    ) {
      return;
    }

    const params: IAddAnalysis = {
      projectId: phaseId ? undefined : projectId,
      phaseId,
      mainCustomField: customFieldId,
    };

    // The effect can run again before the first request answers (StrictMode
    // re-runs it, and another box can show the same question), so check the
    // mutation cache rather than this component's state.
    const alreadyCreating =
      queryClient.isMutating({
        mutationKey: addAnalysisMutationKey,
        predicate: ({ state: { variables } }) =>
          isAddAnalysis(variables) &&
          variables.mainCustomField === params.mainCustomField &&
          variables.phaseId === params.phaseId &&
          variables.projectId === params.projectId,
      }) > 0;

    if (!alreadyCreating) {
      addAnalysis(params);
    }
  }, [
    customFieldId,
    relevantAnalysis,
    analyses,
    projectId,
    phaseId,
    addAnalysis,
    queryClient,
    textResponsesCount,
  ]);

  const toggleDropdown = () => {
    setDropdownOpened(!dropdownOpened);
  };

  const showAnalysisInsights =
    relevantAnalysis && relevantAnalysis.attributes.show_insights;

  const hideAnalysisInsights =
    relevantAnalysis && !relevantAnalysis.attributes.show_insights;

  const noInsights = !relevantAnalysis || displayedInsights?.data.length === 0;

  // When opening the analysis from a scoped box, carry that scope into the URL
  // so the AI explore page applies the same 'other'/follow-up filter (matching
  // the "Explore" button on an existing summary). Array values are JSON-encoded
  // the way the explore page's parser (TanStack search + handleArraySearchParam)
  // expects.
  const scopeSearchParams: Record<string, string> = {};
  if (textResponseSource === 'other_option') {
    scopeSearchParams.input_custom_field_no_empty_values = 'true';
    scopeSearchParams[`input_custom_${customFieldId}`] = JSON.stringify([
      'other',
    ]);
  } else if (textResponseSource === 'follow_up') {
    scopeSearchParams.input_custom_field_no_empty_values = 'true';
    scopeSearchParams.input_follow_up_not_empty = 'true';
  }

  const analysisUrl = (analysisId: string) =>
    `/admin/projects/${projectId}/analysis/${analysisId}?${stringify({
      phase_id: phaseId,
      ...scopeSearchParams,
    })}`;

  // Below the auto-summary threshold, no summary exists yet: let the admin know
  // a summary will be generated automatically once enough responses come in.
  // Applies to every textual case routed through this component (open text
  // question responses, select/multiselect "other" responses, and sentiment
  // follow-ups), since they all share the same auto-creation threshold.
  const showAutoSummaryInfo =
    noInsights && textResponsesCount <= AUTO_ANALYSIS_MIN_RESPONSES;

  const goToAnalysis = () => {
    if (relevantAnalysis?.id) {
      clHistory.push(analysisUrl(relevantAnalysis.id));
    } else {
      addAnalysis(
        {
          projectId: phaseId ? undefined : projectId,
          phaseId,
          mainCustomField: customFieldId,
        },
        {
          onSuccess: (response) => {
            clHistory.push(analysisUrl(response.data.id));
          },
        }
      );
    }
  };

  if (isAnalysesLoading || (relevantAnalysis?.id && isInsightsLoading)) {
    return <Spinner />;
  }

  return (
    <Box position="relative">
      {noInsights && (
        <Box display="flex" flexDirection="column" gap="12px">
          {showAutoSummaryInfo && (
            <Warning>{formatMessage(messages.autoSummaryInfo)}</Warning>
          )}
          <Box display="flex">
            {redesigned ? (
              <AskAiInManageLink projectId={projectId} phaseId={phaseId} />
            ) : (
              <ButtonWithLink
                processing={isAddAnalysisLoading}
                onClick={goToAnalysis}
                buttonStyle="secondary-outlined"
                icon="stars"
              >
                {formatMessage(messages.createAIAnalysis)}
              </ButtonWithLink>
            )}
          </Box>
        </Box>
      )}
      {showAnalysisInsights && (
        <>
          <Box
            justifyContent="flex-end"
            position="absolute"
            top="-40px"
            right="0"
            zIndex="1000"
            id="e2e-analysis-actions"
            display={noInsights ? 'none' : 'flex'}
          >
            <IconButton
              iconName="dots-horizontal"
              iconColor={colors.textSecondary}
              iconColorOnHover={colors.black}
              a11y_buttonActionMessage={formatMessage(
                messages.openAnalysisActions
              )}
              onClick={toggleDropdown}
              mr="20px"
            />
            <Dropdown
              opened={dropdownOpened}
              onClickOutside={() => setDropdownOpened(false)}
              content={
                <>
                  <DropdownListItem
                    id="e2e-hide-summaries"
                    onClick={() => {
                      updateAnalysis(
                        {
                          id: relevantAnalysis.id,
                          show_insights: false,
                        },
                        {
                          onSuccess: () => {
                            setDropdownOpened(false);
                          },
                        }
                      );
                    }}
                  >
                    {isPending ? (
                      <Spinner />
                    ) : (
                      formatMessage(messages.hideSummaries)
                    )}
                  </DropdownListItem>
                </>
              }
            />
          </Box>

          <AnalysisInsights
            analysis={relevantAnalysis}
            insights={displayedInsights}
            textResponseSource={textResponseSource}
            textResponsesCount={textResponsesCount}
            projectId={projectId}
            phaseId={phaseId}
          />
        </>
      )}
      {hideAnalysisInsights && (
        <Box display="flex">
          <ButtonWithLink
            id="e2e-show-summaries"
            processing={isPending}
            onClick={() =>
              updateAnalysis({
                id: relevantAnalysis.id,
                show_insights: true,
              })
            }
            buttonStyle="secondary-outlined"
            icon="stars"
          >
            {formatMessage(messages.showSummaries)}
          </ButtonWithLink>
        </Box>
      )}
    </Box>
  );
};

export default Analysis;
