import React from 'react';

import useCustomFieldOptions from 'api/custom_field_options/useCustomFieldOptions';
import useProjectById from 'api/projects/useProjectById';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';
import { usePermission } from 'utils/permissions';

import surveyMessages from '../../SurveyResponseManager/messages';
import { answerOptions, AuthorFilters } from '../authorFilters';
import messages from '../messages';
import { Option } from '../OptionList';
import useAuthorFields from '../useAuthorFields';
import { SetFilters } from '../useManagerParams';
import { toggled } from '../utils';

import BirthyearFilterForm from './BirthyearFilterForm';
import { FilterCategory } from './useFilterCategories';

interface Props {
  projectId: string;
  filters: AuthorFilters;
  setFilters: SetFilters;
  /** Inputs per answer, by field id and option key, in the whole phase. */
  counts: Record<string, Record<string, number>> | undefined;
}

// Gender, Place of residence and Year of birth: the author's answers to the
// registration fields, enabled or not (see useAuthorFields). Only for the
// project's moderators, the only ones the API filters for.
const useAuthorCategories = ({
  projectId,
  filters,
  setFilters,
  counts,
}: Props): FilterCategory[] => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: project } = useProjectById(projectId);
  const canModerate = usePermission({
    item: project?.data ?? null,
    action: 'moderate',
  });
  const fields = useAuthorFields();
  const { data: genderOptions } = useCustomFieldOptions(fields.gender?.id);
  const { data: domicileOptions } = useCustomFieldOptions(fields.domicile?.id);

  if (!canModerate) return [];

  const options = (
    fieldId: string,
    fieldOptions: typeof genderOptions
  ): Option[] =>
    answerOptions(
      (fieldOptions?.data ?? []).map((option) => ({
        key: option.attributes.key,
        label: localize(option.attributes.title_multiloc),
      })),
      counts?.[fieldId],
      formatMessage(surveyMessages.noAnswer)
    );

  const categories: FilterCategory[] = [];

  if (fields.gender) {
    categories.push({
      key: 'gender',
      label: formatMessage(messages.filterGender),
      icon: 'user-16',
      options: options(fields.gender.id, genderOptions),
      selected: filters.gender,
      multiple: true,
      isActive: filters.gender.length > 0,
      toggle: (value) => setFilters({ gender: toggled(filters.gender, value) }),
      clear: () => setFilters({ gender: [] }),
    });
  }

  if (fields.domicile) {
    categories.push({
      key: 'domicile',
      label: formatMessage(messages.filterDomicile),
      icon: 'map-pin-16',
      options: options(fields.domicile.id, domicileOptions),
      selected: filters.domicile,
      multiple: true,
      isActive: filters.domicile.length > 0,
      toggle: (value) =>
        setFilters({ domicile: toggled(filters.domicile, value) }),
      clear: () => setFilters({ domicile: [] }),
    });
  }

  if (fields.birthyear) {
    const { birthyear } = filters;
    const any = formatMessage(messages.anyBirthyear);
    // The one option is what the chip reads, e.g. "1960 to Any".
    const value =
      birthyear &&
      formatMessage(messages.birthyearRange, {
        // As text, so a year never reads "1,960".
        from: birthyear.from === undefined ? any : String(birthyear.from),
        to: birthyear.to === undefined ? any : String(birthyear.to),
      });

    categories.push({
      key: 'birthyear',
      label: formatMessage(messages.filterBirthyear),
      icon: 'user-16',
      options: value ? [{ value, label: value }] : [],
      selected: value ? [value] : [],
      multiple: false,
      content: (
        <BirthyearFilterForm
          range={birthyear}
          onChange={(range) => setFilters({ birthyear: range })}
        />
      ),
      isActive: !!birthyear,
      toggle: () => setFilters({ birthyear: undefined }),
      clear: () => setFilters({ birthyear: undefined }),
    });
  }

  return categories;
};

export default useAuthorCategories;
