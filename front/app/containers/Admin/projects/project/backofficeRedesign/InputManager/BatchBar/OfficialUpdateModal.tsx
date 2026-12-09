import React, { useState } from 'react';

import { Multiloc } from 'typings';

import Modal from 'design-system/Modal';
import Text from 'design-system/Text';

import useAppConfigurationLocales from 'hooks/useAppConfigurationLocales';
import useLocale from 'hooks/useLocale';

import MultilocTextArea from 'components/admin/MultilocFields/MultilocTextArea';
import MultilocTextField from 'components/admin/MultilocFields/MultilocTextField';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

import styles from './OfficialUpdateModal.module.css';
import 'design-system/tokens.css';

interface Props {
  inputTerm: string;
  count: number;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSend: (bodyMultiloc: Multiloc, authorMultiloc: Multiloc) => void;
}

// One official update posted on every ticked input.
const OfficialUpdateModal = ({
  inputTerm,
  count,
  isOpen,
  onOpenChange,
  onSend,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const locales = useAppConfigurationLocales();
  const [body, setBody] = useState<Multiloc>({});
  const [author, setAuthor] = useState<Multiloc>({});
  const label = formatMessage(messages.officialUpdate);

  // Only the languages with text are sent, trimmed.
  const withText = (multiloc: Multiloc) => {
    const result: Multiloc = {};
    (locales ?? []).forEach((option) => {
      const text = multiloc[option]?.trim();
      if (text) result[option] = text;
    });
    return result;
  };

  const sentBody = withText(body);
  const sentAuthor = withText(author);

  const send = () => {
    onSend(
      sentBody,
      Object.keys(sentAuthor).length > 0
        ? sentAuthor
        : { [locale]: formatMessage(messages.officialUpdateDefaultAuthor) }
    );
    onOpenChange(false);
    setBody({});
    setAuthor({});
  };

  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={label}
      primaryAction={{
        label: formatMessage(messages.sendOfficialUpdate),
        isDisabled: Object.keys(sentBody).length === 0,
        onPress: send,
      }}
    >
      <div className={styles.form}>
        <MultilocTextArea
          label={label}
          valueMultiloc={body}
          onChange={setBody}
          placeholder={formatMessage(messages.officialUpdatePlaceholder)}
        />
        <MultilocTextField
          label={formatMessage(messages.officialUpdateAuthor)}
          valueMultiloc={author}
          onChange={setAuthor}
          placeholder={formatMessage(messages.officialUpdateAuthorPlaceholder)}
        />
        <Text variant="small" tone="secondary">
          {formatMessage(messages.officialUpdateRecipients, {
            inputTerm,
            count,
          })}
        </Text>
      </div>
    </Modal>
  );
};

export default OfficialUpdateModal;
