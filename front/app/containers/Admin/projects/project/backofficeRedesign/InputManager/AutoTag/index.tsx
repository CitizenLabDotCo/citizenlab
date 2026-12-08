import React, { useState } from 'react';

import useAutoTagRun from 'api/auto_tag_runs/useAutoTagRun';
import { IIdeaQueryParameters } from 'api/ideas/types';
import { IPhaseData } from 'api/phases/types';

import { Option } from '../OptionList';

import AutoTagCard from './AutoTagCard';
import AutoTagModal from './AutoTagModal';

type Filters = IIdeaQueryParameters<string | string[]>;

interface Props {
  phase: IPhaseData;
  listFilters: Filters;
  allFilters: Filters;
  listedCount: number | undefined;
  allCount: number | undefined;
  isFiltered: boolean;
  countLabel: (count: number) => string;
  tagOptions: Option[];
  // Why Auto-tag can't start, and how to make it possible.
  disabledReason?: string;
  isLocked?: boolean;
}

/** The side column's Auto-tag card and its modal. */
const AutoTag = ({ phase, disabledReason, isLocked, ...modalProps }: Props) => {
  const [opened, setOpened] = useState(false);
  const { data: run } = useAutoTagRun(phase.id, { enabled: !isLocked });

  return (
    <>
      <AutoTagCard
        run={run?.data}
        countLabel={modalProps.countLabel}
        onOpen={() => setOpened(true)}
        disabledReason={disabledReason}
        isLocked={isLocked}
      />
      {opened && (
        <AutoTagModal
          phaseId={phase.id}
          participationMethod={phase.attributes.participation_method}
          listFilters={modalProps.listFilters}
          allFilters={modalProps.allFilters}
          listedCount={modalProps.listedCount}
          allCount={modalProps.allCount}
          isFiltered={modalProps.isFiltered}
          countLabel={modalProps.countLabel}
          tagOptions={modalProps.tagOptions}
          onClose={() => setOpened(false)}
        />
      )}
    </>
  );
};

export default AutoTag;
