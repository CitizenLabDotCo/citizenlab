import React, { useState } from 'react';

import { ListBoxOption } from 'design-system/ListBox';
import NumberField from 'design-system/NumberField';
import Select from 'design-system/Select';

import { useIntl } from 'utils/cl-intl';

import {
  Comparison,
  CountFilter,
  isComparison,
  minCount,
} from '../countFilter';
import messages from '../messages';
import useInputTermLabels from '../useInputTermLabels';

interface Props {
  filter: CountFilter | undefined;
  onChange: (filter: CountFilter | undefined) => void;
}

// "Show ideas: Above / Below" and a number, for the number of reactions or
// comments. The list follows once both are set; an empty number clears it.
const CountFilterForm = ({ filter, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const { inputTerm } = useInputTermLabels();
  const [comparison, setComparison] = useState<Comparison>(
    filter?.comparison ?? 'above'
  );
  const [count, setCount] = useState(filter?.count);

  const apply = (nextComparison: Comparison, nextCount: number | undefined) => {
    if (nextCount === undefined) {
      onChange(undefined);
      return;
    }

    const bounded = Math.max(nextCount, minCount(nextComparison));
    setCount(bounded);
    onChange({ comparison: nextComparison, count: bounded });
  };

  return (
    <>
      <Select
        label={formatMessage(messages.showInputs, { inputTerm })}
        size={32}
        value={comparison}
        onChange={(key) => {
          if (!isComparison(key)) return;
          setComparison(key);
          if (count !== undefined) apply(key, count);
        }}
      >
        <ListBoxOption id="above">
          {formatMessage(messages.countAbove)}
        </ListBoxOption>
        <ListBoxOption id="below">
          {formatMessage(messages.countBelow)}
        </ListBoxOption>
      </Select>
      <NumberField
        label={formatMessage(messages.countNumber)}
        size={32}
        hideStepButtons
        minValue={minCount(comparison)}
        step={1}
        value={count ?? NaN}
        onChange={(value) => {
          const next = Number.isNaN(value) ? undefined : value;
          setCount(next);
          apply(comparison, next);
        }}
      />
    </>
  );
};

export default CountFilterForm;
