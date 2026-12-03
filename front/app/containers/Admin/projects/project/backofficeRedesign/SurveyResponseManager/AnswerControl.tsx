import React from 'react';

import Checkbox from 'design-system/Checkbox';
import RadioGroup, { Radio } from 'design-system/RadioGroup';
import TextArea from 'design-system/TextArea';
import TextField from 'design-system/TextField';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import { AnswerDraft, choosesOther } from './answerEdits';
import messages from './messages';
import styles from './SurveyResponseManager.module.css';

interface Props {
  field: IFlatCustomField;
  draft: AnswerDraft;
  onChange: (key: string, value: unknown) => void;
}

const stringOf = (value: unknown) => (typeof value === 'string' ? value : '');

/** The form control for one editable question of a survey response. */
const AnswerControl = ({ field, draft, onChange }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const label = localize(field.title_multiloc);
  const value = draft[field.key];
  const options = (field.options ?? []).flatMap((option) =>
    option.key
      ? [{ key: option.key, label: localize(option.title_multiloc) }]
      : []
  );

  const otherField = choosesOther(field, draft) && (
    <TextField
      label={formatMessage(messages.otherAnswer)}
      value={stringOf(draft[`${field.key}_other`])}
      onChange={(text) => onChange(`${field.key}_other`, text)}
    />
  );

  switch (field.input_type) {
    case 'select':
      return (
        <div className={styles.answerControl}>
          <RadioGroup
            label={label}
            value={typeof value === 'string' ? value : null}
            onChange={(key) => onChange(field.key, key)}
          >
            {options.map((option) => (
              <Radio key={option.key} value={option.key}>
                {option.label}
              </Radio>
            ))}
          </RadioGroup>
          {otherField}
        </div>
      );
    case 'multiselect': {
      const selected = Array.isArray(value) ? value : [];
      return (
        <div className={styles.answerControl}>
          <fieldset className={styles.choices}>
            <legend className={styles.question}>{label}</legend>
            {options.map((option) => (
              <Checkbox
                key={option.key}
                isSelected={selected.includes(option.key)}
                onChange={(isSelected) =>
                  onChange(
                    field.key,
                    isSelected
                      ? [...selected, option.key]
                      : selected.filter((key) => key !== option.key)
                  )
                }
              >
                {option.label}
              </Checkbox>
            ))}
          </fieldset>
          {otherField}
        </div>
      );
    }
    case 'rating':
    case 'linear_scale':
    case 'sentiment_linear_scale': {
      const points = Array.from(
        { length: field.maximum ?? 5 },
        (_, index) => index + 1
      );
      return (
        <RadioGroup
          label={label}
          orientation="horizontal"
          value={typeof value === 'number' ? String(value) : null}
          onChange={(point) => onChange(field.key, Number(point))}
        >
          {points.map((point) => (
            <Radio key={point} value={String(point)}>
              {point}
            </Radio>
          ))}
        </RadioGroup>
      );
    }
    case 'multiline_text':
      return (
        <TextArea
          label={label}
          value={stringOf(value)}
          onChange={(text) => onChange(field.key, text)}
        />
      );
    default:
      return (
        <TextField
          label={label}
          value={stringOf(value)}
          onChange={(text) => onChange(field.key, text)}
        />
      );
  }
};

export default AnswerControl;
