import React, { useState } from 'react';

import { Multiloc } from 'typings';
import { v4 as uuid } from 'uuid';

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

export interface OfficialUpdateDraft {
  requestId?: string;
  body: Multiloc;
  author: Multiloc;
}

export const EMPTY_UPDATE_DRAFT: OfficialUpdateDraft = { body: {}, author: {} };

interface Props {
  inputTerm: string;
  count: number;
  // Held above the batch bar, which unmounts while the result shows, so an
  // update that failed on some inputs can be sent to those again.
  draft: OfficialUpdateDraft;
  onDraftChange: (draft: OfficialUpdateDraft) => void;
  onSend: (
    bodyMultiloc: Multiloc,
    authorMultiloc: Multiloc,
    requestId: string
  ) => void;
}

const OfficialUpdatePopover = ({
  inputTerm,
  count,
  draft,
  onDraftChange,
  onSend,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const locales = useAppConfigurationLocales();
  const [isOpen, setIsOpen] = useState(false);
  const { body, author } = draft;
  const setBody = (next: Multiloc) => onDraftChange({ ...draft, body: next });
  const setAuthor = (next: Multiloc) =>
    onDraftChange({ ...draft, author: next });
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
    const requestId = draft.requestId ?? uuid();
    const author =
      Object.keys(sentAuthor).length > 0
        ? sentAuthor
        : { [locale]: formatMessage(messages.officialUpdateDefaultAuthor) };
    onDraftChange({ body: sentBody, author, requestId });
    onSend(sentBody, author, requestId);
    setIsOpen(false);
  };

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button size={28} isCompact icon="message-square-16">
        {label}
      </Button>
      <Popover aria-label={label} placement="bottom start">
        <div className={styles.form}>
          <fieldset className={styles.fields} disabled={!!draft.requestId}>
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
          </fieldset>
          {/* Sent before, so a retry repeats the same update. Editing makes
              it a new update, sent with a new request id. */}
          {draft.requestId && (
            <div className={styles.footer}>
              <Text variant="small" tone="secondary">
                {formatMessage(messages.officialUpdateLocked)}
              </Text>
              <Button
                variant="secondary"
                size={32}
                onPress={() => onDraftChange({ body, author })}
              >
                {formatMessage(messages.editOfficialUpdate)}
              </Button>
            </div>
          )}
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
