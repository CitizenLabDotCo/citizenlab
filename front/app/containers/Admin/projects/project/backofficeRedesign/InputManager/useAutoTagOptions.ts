import usePhaseAutoTags from 'api/phase_auto_tags/usePhaseAutoTags';

import { Option } from './OptionList';

// The tags of the phase's main analysis, as filter options; undefined while
// they load.
const useAutoTagOptions = (phaseId: string): Option[] | undefined => {
  const { data: autoTags } = usePhaseAutoTags({ phaseId });

  return autoTags?.data.map((tag) => ({
    value: tag.id,
    label: tag.attributes.name,
  }));
};

export default useAutoTagOptions;
