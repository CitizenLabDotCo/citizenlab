import React from 'react';

import { ListBoxOption } from 'design-system/ListBox';
import Select from 'design-system/Select';
import { Key } from 'design-system/types';

import { useIntl } from 'utils/cl-intl';

import { BirthyearRange, birthyearOptions } from '../authorFilters';
import messages from '../messages';

const ANY = 'any';

interface Props {
  range: BirthyearRange | undefined;
  onChange: (range: BirthyearRange | undefined) => void;
}

interface YearOption {
  id: string;
  label: string;
}

const asBound = (key: Key | null) =>
  key === null || key === ANY ? undefined : Number(key);

// "From" and "To" years of birth, each "Any" or a year. The list follows each
// change; both on "Any" clears the filter.
const BirthyearFilterForm = ({ range, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const years = birthyearOptions();
  const from = range?.from;
  const to = range?.to;

  // A range can't end before it starts, so each list stops at the other bound.
  const options = (keep: (year: number) => boolean): YearOption[] => [
    { id: ANY, label: formatMessage(messages.anyBirthyear) },
    ...years
      .filter(keep)
      .map((year) => ({ id: String(year), label: String(year) })),
  ];

  const apply = (next: BirthyearRange) =>
    onChange(
      next.from === undefined && next.to === undefined ? undefined : next
    );

  return (
    <>
      <Select
        label={formatMessage(messages.birthyearFrom)}
        size={32}
        items={options((year) => to === undefined || year <= to)}
        value={from === undefined ? ANY : String(from)}
        onChange={(key) => apply({ from: asBound(key), to })}
      >
        {(option: YearOption) => (
          <ListBoxOption id={option.id}>{option.label}</ListBoxOption>
        )}
      </Select>
      <Select
        label={formatMessage(messages.birthyearTo)}
        size={32}
        items={options((year) => from === undefined || year >= from)}
        value={to === undefined ? ANY : String(to)}
        onChange={(key) => apply({ from, to: asBound(key) })}
      >
        {(option: YearOption) => (
          <ListBoxOption id={option.id}>{option.label}</ListBoxOption>
        )}
      </Select>
    </>
  );
};

export default BirthyearFilterForm;
