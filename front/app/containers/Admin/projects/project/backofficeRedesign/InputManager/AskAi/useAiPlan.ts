import useFeatureFlag from 'hooks/useFeatureFlag';

// The AI features of the plan, as the backend checks them. Questions and
// auto-tagging each need AI analysis too.
const useAiPlan = () => {
  const hasAnalysis = useFeatureFlag({ name: 'analysis' });
  const askAQuestionEnabled = useFeatureFlag({ name: 'ask_a_question' });
  const advancedAutotaggingEnabled = useFeatureFlag({
    name: 'advanced_autotagging',
  });

  return {
    hasAnalysis,
    hasQuestions: hasAnalysis && askAQuestionEnabled,
    hasAutoTag: hasAnalysis && advancedAutotaggingEnabled,
  };
};

export default useAiPlan;
