import useLocalize from 'hooks/useLocalize';

import { BuilderField } from 'components/FormBuilder/edit/state';

import { useIntl } from 'utils/cl-intl';

import messages from '../../messages';
import { getFieldNumbers } from '../../utils';

type PageListType = {
  value: string;
  label: string;
  disabled: boolean;
}[];

// The pages a rule on this field can go to. The field's own page and the
// pages before it are disabled.
const usePages = (
  field: BuilderField,
  formCustomFields: BuilderField[]
): PageListType => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const fieldNumbers = getFieldNumbers(formCustomFields);

  let currentPage: string | undefined;
  for (const formCustomField of formCustomFields) {
    if (formCustomField.input_type === 'page') {
      currentPage = formCustomField.id;
    }
    if (formCustomField.uid === field.uid) break;
  }

  let disablePage = true;
  const pages: PageListType = [];
  formCustomFields.forEach((formCustomField, i) => {
    if (formCustomField.input_type !== 'page') return;

    const isLastPage = i === formCustomFields.length - 1;
    const pageTitle = localize(formCustomField.title_multiloc);
    const label = isLastPage
      ? formatMessage(messages.lastPage)
      : `${formatMessage(messages.page)} ${fieldNumbers[formCustomField.id]}${
          pageTitle
            ? `: ${
                pageTitle.length > 25
                  ? `${pageTitle.slice(0, 25)}...`
                  : pageTitle
              }`
            : ''
        }`;

    const value = formCustomField.id;
    pages.push({ value, label, disabled: disablePage });
    if (value === currentPage) disablePage = false;
  });

  return pages;
};

export default usePages;
