import React, { useMemo } from 'react';

import { useFormContext } from 'react-hook-form';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import CheckboxMultiSelect from 'components/HookForm/CheckboxMultiSelect';
import Input from 'components/HookForm/Input';
import MultipleSelect from 'components/HookForm/MultipleSelect';

import { useIntl } from 'utils/cl-intl';
import { isSelectionFull } from 'utils/selectionLimit';

import messages from '../messages';
import { extractOptions } from '../util';

const MultiSelectField = ({
  question,
  scrollErrorIntoView,
  disabled,
}: {
  question: IFlatCustomField;
  scrollErrorIntoView?: boolean;
  disabled?: boolean;
}) => {
  const localize = useLocalize();
  const { formatMessage } = useIntl();
  const { watch } = useFormContext();

  const value = watch(question.key);
  const selected: string[] = value || [];
  const maxSelections = question.maximum_select_count;

  const options = useMemo(() => {
    return extractOptions(question, localize, question.random_option_ordering);
  }, [question, localize]);

  // The dropdown locks at a maximum of 1 too, instead of replacing the pick
  // like the checkboxes do: its chips have their own remove button.
  const dropdownFull = isSelectionFull(selected.length, maxSelections);
  const dropdownOptions = options.map((option) => ({
    ...option,
    disabled: dropdownFull && !selected.some((key) => key === option.value),
  }));

  return (
    <>
      {question.dropdown_layout ? (
        <MultipleSelect
          name={question.key}
          options={dropdownOptions}
          scrollErrorIntoView={scrollErrorIntoView}
          disabled={disabled}
          aria-required={question.required}
          // A minimum checked on every change would show an error, and
          // scroll to it, while people are choosing.
          deferValidation
        />
      ) : (
        <CheckboxMultiSelect
          name={question.key}
          options={options}
          scrollErrorIntoView={scrollErrorIntoView}
          title={localize(question.title_multiloc)}
          maxSelections={maxSelections}
          disabled={disabled}
          aria-required={question.required}
        />
      )}
      {value?.includes('other') && (
        <Input
          name={`${question.key}_other`}
          type="text"
          placeholder={formatMessage(messages.typeYourAnswer)}
          disabled={disabled}
          scrollErrorIntoView={scrollErrorIntoView}
        />
      )}
    </>
  );
};

export default MultiSelectField;
