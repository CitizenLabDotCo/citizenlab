import React, { useState } from 'react';

import { Multiloc } from 'typings';

import Button from 'design-system/Button';
import Popover, { DialogTrigger } from 'design-system/Popover';
import Text from 'design-system/Text';

import useAppConfigurationLocales from 'hooks/useAppConfigurationLocales';
import useLocale from 'hooks/useLocale';

import MultilocTextArea from 'components/admin/MultilocFields/MultilocTextArea';
import MultilocTextField from 'components/admin/MultilocFields/MultilocTextField';

import { useIntl } from 'utils/cl-intl';

import messages from '../messages';

import styles from './OfficialUpdatePopover.module.css';
import 'design-system/tokens.css';

interface Props {
  inputTerm: string;
  count: number;
  onSend: (bodyMultiloc: Multiloc, authorMultiloc: Multiloc) => void;
}

const OfficialUpdatePopover = ({ inputTerm, count, onSend }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const locales = useAppConfigurationLocales();
  const [isOpen, setIsOpen] = useState(false);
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
    setIsOpen(false);
    setBody({});
    setAuthor({});
  };

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button size={28} icon="message-square-16">
        {label}
      </Button>
      <Popover aria-label={label} placement="bottom start">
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
            placeholder={formatMessage(
              messages.officialUpdateAuthorPlaceholder
            )}
          />
          <div className={styles.footer}>
            <Text variant="small" tone="secondary">
              {formatMessage(messages.officialUpdateRecipients, {
                inputTerm,
                count,
              })}
            </Text>
            <Button
              variant="primary"
              size={32}
              isDisabled={Object.keys(sentBody).length === 0}
              onPress={send}
            >
              {formatMessage(messages.sendOfficialUpdate)}
            </Button>
          </div>
        </div>
      </Popover>
    </DialogTrigger>
  );
};

export default OfficialUpdatePopover;
