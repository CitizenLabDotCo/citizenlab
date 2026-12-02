import useFeatureFlag from 'hooks/useFeatureFlag';

// The same flags as the questions in AI analysis, which the backend checks too.
const useAskAiAvailable = () => {
  const analysisEnabled = useFeatureFlag({ name: 'analysis' });
  const askAQuestionEnabled = useFeatureFlag({ name: 'ask_a_question' });
  return analysisEnabled && askAQuestionEnabled;
};

export default useAskAiAvailable;
