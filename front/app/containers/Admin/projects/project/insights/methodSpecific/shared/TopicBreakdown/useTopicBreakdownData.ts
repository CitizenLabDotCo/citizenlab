import { useMemo } from 'react';

import useAnalyses from 'api/analyses/useAnalyses';
import useAnalysisTags from 'api/analysis_tags/useAnalysisTags';
import useIdeasFilterCounts from 'api/ideas_filter_counts/useIdeasFilterCounts';
import { IInputTopicData } from 'api/input_topics/types';
import useInputTopics from 'api/input_topics/useInputTopics';
import { ParticipationMethod } from 'api/phases/types';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize, { Localize } from 'hooks/useLocalize';
import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import { getAnalysisScope } from 'containers/Admin/projects/_shared/components/AnalysisBanner/utils';
import { isInternal } from 'containers/Admin/projects/project/backofficeRedesign/InputManager/useTagOptions';

import { useParams } from 'utils/router';

export interface TopicData {
  id: string;
  name: string;
  count: number;
  percentage: number;
}

// Counted on the same ideas as Manage, so the numbers match its filters.
const toTopicData = (
  topics: IInputTopicData[],
  countsByTopicId: Record<string, number>,
  totalIdeas: number,
  localize: Localize
): TopicData[] =>
  topics
    .filter((topic) => (countsByTopicId[topic.id] || 0) > 0)
    .map((topic) => {
      const count = countsByTopicId[topic.id] || 0;
      return {
        id: topic.id,
        name: localize(topic.attributes.title_multiloc),
        count,
        percentage: totalIdeas > 0 ? Math.round((count / totalIdeas) * 100) : 0,
      };
    })
    .sort((a, b) => b.count - a.count);

interface UseTopicBreakdownDataProps {
  phaseId: string;
  participationMethod?: ParticipationMethod;
}

const useTopicBreakdownData = ({
  phaseId,
  participationMethod,
}: UseTopicBreakdownDataProps) => {
  const localize = useLocalize();
  const redesigned = useProjectBackofficeRedesign();
  const { projectId } = useParams({ strict: false }) as { projectId: string };

  const isAiTopicsAllowed = useFeatureFlag({
    name: 'large_summaries',
    onlyCheckAllowed: true,
  });

  // Determine the correct scope based on participation method
  const scope = getAnalysisScope(participationMethod);

  // 1. Fetch Analysis with correct scope (projectId for ideation/voting, phaseId for others)
  const {
    data: analyses,
    isLoading: isLoadingAnalyses,
    error: errorAnalyses,
  } = useAnalyses(scope === 'project' ? { projectId } : { phaseId });

  const analysisId = analyses?.data[0]?.id;

  // 2. Fetch AI Topics (Dependent on analysisId)
  const {
    data: tags,
    isLoading: isLoadingTags,
    error: errorTags,
  } = useAnalysisTags({
    analysisId: analysisId || '',
  });

  // 3. Fetch Manual Topic Data
  const {
    data: filterCounts,
    isLoading: isLoadingCounts,
    error: errorCounts,
  } = useIdeasFilterCounts({
    phase: phaseId,
  });

  const {
    data: topics,
    isLoading: isLoadingTopics,
    error: errorTopics,
  } = useInputTopics(projectId);

  const analysisTopics = useMemo((): TopicData[] => {
    if (!tags?.data || !isAiTopicsAllowed) return [];

    const nlpTopics = tags.data.filter(
      (tag) => tag.attributes.tag_type === 'nlp_topic'
    );

    const totalTopicCount = nlpTopics.reduce(
      (sum, tag) => sum + tag.attributes.total_input_count,
      0
    );

    // Sort a copy to avoid mutating the original query cache
    return [...nlpTopics]
      .sort(
        (a, b) =>
          b.attributes.total_input_count - a.attributes.total_input_count
      )
      .map((tag) => ({
        id: tag.id,
        name: tag.attributes.name,
        count: tag.attributes.total_input_count,
        percentage:
          totalTopicCount > 0
            ? Math.round(
                (tag.attributes.total_input_count / totalTopicCount) * 100
              )
            : 0,
      }));
  }, [tags, isAiTopicsAllowed]);

  // The tags participants chose: the public tags, without the auto tags
  // Auto-tag may have left on them. Internal tags have no count here.
  const manualTopics = useMemo((): TopicData[] => {
    if (!filterCounts?.data || !topics?.data) return [];

    return toTopicData(
      topics.data,
      filterCounts.data.attributes.public_input_topic_id,
      filterCounts.data.attributes.total,
      localize
    );
  }, [filterCounts, topics, localize]);

  // In the redesign, Auto-tag puts its tags on the project's internal tags,
  // which take over from the AI analysis topics. Elsewhere the analysis
  // topics are still the AI topics.
  const autoTopics = useMemo((): TopicData[] => {
    if (!filterCounts?.data || !topics?.data || !isAiTopicsAllowed) return [];

    const all = topics.data;
    return toTopicData(
      all.filter((topic) => isInternal(topic, all)),
      filterCounts.data.attributes.input_topic_id,
      filterCounts.data.attributes.total,
      localize
    );
  }, [filterCounts, topics, isAiTopicsAllowed, localize]);

  const aiTopics = redesigned ? autoTopics : analysisTopics;

  const totalInputs = filterCounts?.data.attributes.total || 0;

  const aggregates = useMemo(() => {
    return {
      maxAiTopicCount:
        aiTopics.length > 0 ? Math.max(...aiTopics.map((t) => t.count)) : 0,
      maxManualTopicCount:
        manualTopics.length > 0
          ? Math.max(...manualTopics.map((t) => t.count))
          : 0,
    };
  }, [aiTopics, manualTopics]);

  return {
    isAiTopicsAllowed,
    aiTopics,
    manualTopics,
    totalInputs,
    ...aggregates,
    isLoading:
      isLoadingAnalyses || isLoadingTags || isLoadingCounts || isLoadingTopics,
    hasError: !!(errorAnalyses || errorTags || errorCounts || errorTopics),
  };
};

export default useTopicBreakdownData;
