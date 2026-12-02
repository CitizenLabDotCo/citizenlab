import React from 'react';

import { SectionField } from 'components/admin/Section';

import { FormattedMessage } from 'utils/cl-intl';

import { FieldEditor } from '../fieldEditor';
import SettingInputMultiloc from '../inputs/SettingInputMultiloc';
import SettingQuillMultiloc from '../inputs/SettingQuillMultiloc';

import messages from './messages';

type Props = {
  editor: FieldEditor;
};

const preventEnter = (event: React.KeyboardEvent) => {
  // Enter would otherwise submit, which closes the settings.
  if (event.key === 'Enter') event.preventDefault();
};

const FieldGroupSettings = ({ editor }: Props) => {
  const { field, update, touch, error } = editor;
  const lockedAttributes = field.constraints?.locks?.attributes ?? [];

  return (
    <>
      {!lockedAttributes.includes('title_multiloc') && (
        <SectionField>
          <SettingInputMultiloc
            id="e2e-field-group-title-multiloc"
            valueMultiloc={field.title_multiloc}
            onChange={(title_multiloc) => update({ title_multiloc })}
            onBlur={() => touch('title_multiloc')}
            label={<FormattedMessage {...messages.titleLabel} />}
            onKeyDown={preventEnter}
            error={error('title_multiloc')}
            fieldName="title_multiloc"
          />
        </SectionField>
      )}
      <SectionField data-cy="e2e-field-group-description-multiloc">
        <SettingQuillMultiloc
          id="description_multiloc"
          valueMultiloc={field.description_multiloc}
          onChange={(description_multiloc) => update({ description_multiloc })}
          onBlur={() => touch('description_multiloc')}
          label={<FormattedMessage {...messages.descriptionLabel} />}
          error={error('description_multiloc')}
          fieldName="description_multiloc"
        />
      </SectionField>
    </>
  );
};

export default FieldGroupSettings;
