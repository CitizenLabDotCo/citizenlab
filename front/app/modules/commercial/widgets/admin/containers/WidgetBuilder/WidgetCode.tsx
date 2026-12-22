import React, { useState } from 'react';

import { colors } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

import useAppConfiguration from 'api/app_configuration/useAppConfiguration';

import ButtonWithLink from 'components/UI/ButtonWithLink';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { escapeHtml } from 'utils/textUtils';

import messages from '../../messages';

const CodeSnippet = styled.textarea`
  word-wrap: break-word;
  font-family: 'Courier New', Courier, monospace;
  background-color: ${colors.grey200};
  border: solid 1px ${colors.borderLight};
  border-radius: ${(props) => props.theme.borderRadius};
  padding: 15px;
  margin: 20px 0;
  width: 100%;
  min-height: 200px;
  user-select: all;
`;

interface Props {
  path: string;
  width: number;
  height: number;
  headerText?: string;
}

const WidgetCode = ({ path, width, height, headerText }: Props) => {
  const { data: appConfiguration } = useAppConfiguration();
  const { formatMessage } = useIntl();
  const [copied, setCopied] = useState(false);

  if (!appConfiguration) return null;

  const host = appConfiguration.data.attributes.host;
  // Screen readers announce the iframe by its title.
  const title = escapeHtml(
    headerText || formatMessage(messages.fieldHeaderTextDefault)
  );
  const text = `<iframe src="https://${host}/widgets${path}" title="${title}" width="${width}" height="${height}" frameborder="0" scrolling="no"></iframe>`;

  const handleFocus = (event: React.FocusEvent<HTMLTextAreaElement>) => {
    event.target.select();
  };

  const copy = () => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      })
      // The textarea selects its whole content on focus, so the code can still be copied by hand.
      .catch(() => {});
  };

  return (
    <>
      <h1>
        <FormattedMessage {...messages.htmlCodeTitle} />
      </h1>
      <p>
        <FormattedMessage {...messages.htmlCodeExplanation} />
      </p>
      <CodeSnippet value={text} readOnly onFocus={handleFocus} />
      <ButtonWithLink
        onClick={copy}
        buttonStyle={'admin-dark'}
        bgColor={copied ? colors.success : colors.primary}
      >
        {copied ? (
          <FormattedMessage {...messages.copied} />
        ) : (
          <FormattedMessage {...messages.copyToClipboard} />
        )}
      </ButtonWithLink>
    </>
  );
};

export default WidgetCode;
