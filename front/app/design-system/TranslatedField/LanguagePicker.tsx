import React, { RefObject } from 'react';

import {
  Button as AriaButton,
  Key,
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuTrigger,
  Popover,
} from 'react-aria-components';

import { useIntl } from 'utils/cl-intl';

import Icon from '../Icon';
import surfaces from '../surfaces.module.css';
import Tooltip from '../Tooltip';

import messages from './messages';
import styles from './TranslatedField.module.css';
import { TranslationLanguage } from './types';
import '../tokens.css';

type Props = {
  // Names what the picker drives, e.g. "Project title".
  'aria-label': string;
  languages: TranslationLanguage[];
  selectedLanguage: string;
  onLanguageChange: (id: string) => void;
  // Inline: the left segment of a field. Toolbar: the first segment of an editor's toolbar.
  // Bare: the code alone above a narrow field (Figma Language button · bare).
  variant: 'inline' | 'toolbar' | 'bare';
  isDisabled?: boolean;
  // Inline, the menu hangs under the whole field rather than under the picker.
  fieldRef?: RefObject<HTMLDivElement>;
};

const PICKER_CLASS = {
  inline: styles.inlinePicker,
  toolbar: styles.toolbarPicker,
  bare: styles.barePicker,
};

// Opens the language menu: a check for each language done, a dashed circle
// for each one still to translate.
const LanguagePicker = ({
  'aria-label': ariaLabel,
  languages,
  selectedLanguage,
  onLanguageChange,
  variant,
  isDisabled,
  fieldRef,
}: Props) => {
  const { formatMessage } = useIntl();

  const selected =
    languages.find((language) => language.id === selectedLanguage) ??
    languages[0];

  const trigger = (
    <AriaButton
      className={PICKER_CLASS[variant]}
      aria-label={`${ariaLabel}: ${selected.name}`}
      isDisabled={isDisabled}
    >
      {variant === 'bare' && (
        <span className={styles.pickerText}>
          {selected.code ?? selected.name}
        </span>
      )}
      {variant === 'inline' && <span>{selected.name}</span>}
      {variant === 'toolbar' && (
        <>
          <span className={styles.pickerName}>{selected.name}</span>
          {/* A narrow card has room for the code only (see the CSS). */}
          <span className={styles.pickerCode} aria-hidden>
            {selected.code ?? selected.name}
          </span>
        </>
      )}
      <Icon name="chevron-down-12" className={styles.chevron} />
    </AriaButton>
  );

  return (
    <MenuTrigger>
      {/* The bare picker shows only the code; its tooltip names the language. */}
      {variant === 'bare' ? (
        <Tooltip content={selected.name}>{trigger}</Tooltip>
      ) : (
        trigger
      )}
      <Popover
        triggerRef={variant === 'inline' ? fieldRef : undefined}
        placement="bottom start"
        offset={8}
        className={`${surfaces.dropdown} ${styles.popover}`}
      >
        <AriaMenu
          aria-label={ariaLabel}
          className={styles.menu}
          onAction={(key: Key) => onLanguageChange(String(key))}
        >
          {languages.map((language) => (
            <AriaMenuItem
              key={language.id}
              id={language.id}
              textValue={language.name}
              aria-label={
                language.done
                  ? language.name
                  : formatMessage(messages.toTranslate, {
                      language: language.name,
                    })
              }
              data-current={language.id === selected.id || undefined}
              className={styles.item}
            >
              <Icon
                name={
                  language.done
                    ? 'circle-check-filled-16'
                    : 'circle-dashed-1-16'
                }
                className={language.done ? styles.done : styles.toDo}
              />
              <span className={styles.name}>{language.name}</span>
            </AriaMenuItem>
          ))}
        </AriaMenu>
      </Popover>
    </MenuTrigger>
  );
};

export default LanguagePicker;
