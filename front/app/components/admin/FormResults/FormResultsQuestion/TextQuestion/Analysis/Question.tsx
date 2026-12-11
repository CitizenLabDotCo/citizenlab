import React from 'react';

import { Box, Spinner } from '@citizenlab/cl2-component-library';

import useInfiniteAnalysisInputs from 'api/analysis_inputs/useInfiniteAnalysisInputs';
import useAnalysisQuestion from 'api/analysis_questions/useAnalysisQuestion';
import useRegenerateAnalysisQuestion from 'api/analysis_questions/useRegenerateAnalysisQuestion';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import InsightBody from 'containers/Admin/projects/project/analysis/Insights/InsightBody';
import InsightFooter from 'containers/Admin/projects/project/analysis/Insights/InsightFooter';
import QuestionHeader from 'containers/Admin/projects/project/analysis/Insights/QuestionHeader';

import AskAiInManageLink from 'components/admin/AskAiInManageLink';
import ButtonWithLink from 'components/UI/ButtonWithLink';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../../../messages';

const Question = ({
  questionId,
  analysisId,
  projectId,
  phaseId,
}: {
  questionId: string;
  analysisId: string;
  projectId: string;
  phaseId?: string;
}) => {
  const { formatMessage } = useIntl();
  const redesigned = useProjectBackofficeRedesign();

  const largeSummariesAllowed = useFeatureFlag({
    name: 'large_summaries',
    onlyCheckAllowed: true,
  });

  const { data } = useAnalysisQuestion({ analysisId, id: questionId });

  const { mutate: regenerateQuestion, isPending: isLoadingRegenerateQuestion } =
    useRegenerateAnalysisQuestion();

  const question = data?.data.attributes.question;
  const answer = data?.data.attributes.answer;
  const filters = data?.data.attributes.filters;
  const fileIds = data?.data.relationships.files?.data.map((file) => file.id);
  const generatedAt = data?.data.attributes.generated_at;
  const missingInputsCount = data?.data.attributes.missing_inputs_count || 0;

  const { data: filteredInputs } = useInfiniteAnalysisInputs({
    analysisId,
    queryParams: filters,
  });

  const filteredInputCount = filteredInputs?.pages[0].meta.filtered_count || 0;

  // The refresh button stays active even with 0 new responses, so admins can
  // choose to re-trigger; only the hard capacity limit (too many inputs without
  // large summaries) disables it.
  const refreshDisabled = !largeSummariesAllowed && filteredInputCount > 30;

  if (!question || !answer) {
    return <Spinner />;
  }

  return (
    <Box
      flexDirection="column"
      justifyContent="space-between"
      h="460px"
      gap="16px"
      display="flex"
    >
      <Box overflowY="auto" h="100%">
        <QuestionHeader question={question} />
        <InsightBody
          text={answer}
          filters={filters}
          fileIds={fileIds}
          analysisId={analysisId}
          projectId={projectId}
          phaseId={phaseId}
          generatedAt={generatedAt}
          backgroundTaskId={data.data.relationships.background_task.data.id}
        />
      </Box>
      <InsightFooter
        filters={filters}
        generatedAt={generatedAt}
        analysisId={analysisId}
        projectId={projectId}
        phaseId={phaseId}
        customFieldIds={data.data.attributes.custom_field_ids}
      />
      <Box display="flex" gap="16px">
        <ButtonWithLink
          disabled={refreshDisabled}
          buttonStyle="secondary-outlined"
          icon="refresh"
          onClick={() => {
            regenerateQuestion({ analysisId, questionId });
          }}
          processing={isLoadingRegenerateQuestion}
        >
          <FormattedMessage
            {...messages.refresh}
            values={{ count: missingInputsCount }}
          />
        </ButtonWithLink>
        {redesigned ? (
          <AskAiInManageLink projectId={projectId} phaseId={phaseId} />
        ) : (
          <ButtonWithLink
            buttonStyle="secondary-outlined"
            icon="eye"
            to="/admin/projects/$projectId/analysis/$analysisId"
            params={{ projectId, analysisId }}
            search={{
              ...filters,
              phase_id: phaseId,
            }}
          >
            {formatMessage(messages.explore)}
          </ButtonWithLink>
        )}
      </Box>
    </Box>
  );
};

export default Question;
