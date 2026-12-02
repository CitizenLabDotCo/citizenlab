import { InputTerm, ParticipationMethod } from 'api/phases/types';
import usePhase from 'api/phases/usePhase';

interface Options {
  phaseId?: string;
  // An unsaved phase, or a term the admin is still changing, overrides the saved phase.
  participationMethod?: ParticipationMethod;
  inputTerm?: InputTerm | null;
}

/** What participants post in a phase, as the `inputTerm` of action labels. */
const usePhaseInputTerm = ({
  phaseId,
  participationMethod,
  inputTerm,
}: Options): InputTerm | 'statement' | 'other' => {
  const { data: phase } = usePhase(phaseId);
  const method =
    participationMethod ?? phase?.data.attributes.participation_method;

  if (method === 'common_ground') return 'statement';

  // Voting has no naming option; its views call the inputs options too.
  if (method === 'voting') return 'option';

  return inputTerm ?? phase?.data.attributes.input_term ?? 'other';
};

export default usePhaseInputTerm;
