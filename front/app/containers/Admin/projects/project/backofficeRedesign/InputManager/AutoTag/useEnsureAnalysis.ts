import useAddPhaseMainAnalysis from 'api/phase_main_analysis/useAddPhaseMainAnalysis';

// The id of the phase's main analysis, made first if the phase has none, as
// the AI analysis button does.
const useEnsureAnalysis = (phaseId: string, analysisId: string | null) => {
  const { mutateAsync: addMainAnalysis, isPending } = useAddPhaseMainAnalysis();

  const ensure = async () =>
    analysisId ?? (await addMainAnalysis(phaseId)).data.id;

  return { ensure, isPending };
};

export default useEnsureAnalysis;
