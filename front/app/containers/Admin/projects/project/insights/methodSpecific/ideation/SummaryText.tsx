import React from 'react';

import useAnalysisBackgroundTask from 'api/analysis_background_tasks/useAnalysisBackgroundTask';

import InsightBody from 'containers/Admin/projects/project/analysis/Insights/InsightBody';
import AnswerText from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/AnswerText';
import { citedIds } from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/citations';
import useNouns from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useNouns';

interface Props {
  summary: string;
  analysisId: string;
  projectId: string;
  phaseId: string;
  backgroundTaskId: string;
  inputTerm: string;
  // Opens a cited input in Manage.
  onOpenInput: (inputId: string) => void;
}

// The AI summary as a chat answer reads: its paragraphs and lists, and each
// cited input as a numbered chip, with a card on hover. While it is written
// again, or when that failed, the analysis screen's own body says so.
const SummaryText = ({
  summary,
  analysisId,
  projectId,
  phaseId,
  backgroundTaskId,
  inputTerm,
  onOpenInput,
}: Props) => {
  const { noun } = useNouns(inputTerm);
  const { data: task } = useAnalysisBackgroundTask(
    analysisId,
    backgroundTaskId,
    true
  );
  const state = task?.data.attributes.state;

  if (state === 'queued' || state === 'in_progress' || state === 'failed') {
    return (
      <InsightBody
        text={summary}
        analysisId={analysisId}
        projectId={projectId}
        phaseId={phaseId}
        backgroundTaskId={backgroundTaskId}
      />
    );
  }

  return (
    <AnswerText
      answer={summary}
      citations={{
        citedIds: citedIds(summary),
        quotes: {},
        deletedIds: [],
        deletedReason: '',
        noun,
        openInputId: undefined,
        onOpenCitation: onOpenInput,
      }}
    />
  );
};

export default SummaryText;
