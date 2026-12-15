import useFeatureFlag from 'hooks/useFeatureFlag';

// The AI features of the plan. Questions need AI analysis too. Auto-tag opens
// with AI analysis, as the AI analysis's auto-tagging does; its methods are
// then gated one by one (`isMethodAllowed`).
const useAiPlan = () => {
  const hasAnalysis = useFeatureFlag({ name: 'analysis' });
  const askAQuestionEnabled = useFeatureFlag({ name: 'ask_a_question' });

  return {
    hasAnalysis,
    hasQuestions: hasAnalysis && askAQuestionEnabled,
    hasAutoTag: hasAnalysis,
  };
};

export default useAiPlan;
