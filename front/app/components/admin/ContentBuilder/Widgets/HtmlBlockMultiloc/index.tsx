import React, { useState } from 'react';

import { Box, Button, Text, colors } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';
import styled from 'styled-components';
import { Multiloc } from 'typings';

import useImpactStatsForScopes from 'api/impact_stats/useImpactStatsForScopes';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';

import {
  BUILDER_CONTENT_MAX_WIDTH,
  CUSTOM_PAGE_BUILDER_PATH,
  PROJECT_PAGE_BUILDER_PATH,
} from 'components/admin/ContentBuilder/constants';
import TextAreaMultilocWithLocaleSwitcher from 'components/UI/TextAreaMultilocWithLocaleSwitcher';
import Warning from 'components/UI/Warning';

import { FormattedMessage, useIntl } from 'utils/cl-intl';
import { useLocation } from 'utils/router';

import messages from './messages';
import usePageScope from './usePageScope';
import {
  ScopeRef,
  fillVariables,
  hasVariables,
  toImpactStatsScope,
  variableScopeRefs,
} from './variables';
import VariablesModal from './VariablesModal';

interface Props {
  html?: Multiloc;
}

const ContentWrapper = styled(Box)<{ isEditing: boolean }>`
  /**
* In edit mode, we disable pointer events for iframes contained within
* the HTMLBlock. An iframe is a separate browsing context: clicks occurring
* inside it never bubble up to the parent document, so craft.js never
* receives the mousedown/click event that selects the node.
* With \`pointer-events: none\`, the click passes through the iframe and reaches
* the wrapper connected by craft.js. This rule is applied only when the editor
* is active, so the iframe remains fully interactive in preview mode and on
* the public-facing side.
*/
  iframe {
    pointer-events: ${({ isEditing }) => (isEditing ? 'none' : 'auto')};
  }
`;

const StyledBox = styled(Box)`
  textarea {
    font-family: 'monospace', monospace !important;
  }
`;

const HtmlBlockMultiloc = ({ html }: Props) => {
  const localize = useLocalize();
  const { formatNumber } = useIntl();
  const { pathname } = useLocation();
  const impactStatsEnabled = useFeatureFlag({ name: 'impact_stats' });
  const pageScope = usePageScope();
  const localizedHtml = localize(html);
  // One request per scope the variables name. A scope with nothing to ask for (a "page."
  // variable on a page with no project or folder) is left out, so its variables stay empty.
  const targets = variableScopeRefs(localizedHtml).flatMap((ref) => {
    const scope = toImpactStatsScope(ref, pageScope);
    return scope ? [{ ref, scope }] : [];
  });
  // The block renders at once: a variable stays empty until its figures arrive.
  const figures = useImpactStatsForScopes({
    scopes: targets.map(({ scope }) => scope),
    enabled: impactStatsEnabled,
  });
  const figuresFor = (ref: ScopeRef) => {
    // Figures fetched before the feature was switched off stay in the query cache.
    if (!impactStatsEnabled) return undefined;
    const index = targets.findIndex((target) => target.ref === ref);
    return index === -1 ? undefined : figures[index];
  };
  // The homepage builder is matched by its whole admin section, which is wider than
  // HOMEPAGE_BUILDER_PATH. Narrowing it would change where the block is editable.
  const enabled =
    pathname.includes(PROJECT_PAGE_BUILDER_PATH) ||
    pathname.includes(CUSTOM_PAGE_BUILDER_PATH) ||
    pathname.includes('admin/pages-menu');

  return (
    <ContentWrapper
      isEditing={enabled}
      className="e2e-html-block"
      minHeight="26px"
      maxWidth={BUILDER_CONTENT_MAX_WIDTH}
      margin="0 auto"
    >
      <div
        dangerouslySetInnerHTML={{
          __html: fillVariables(localizedHtml, figuresFor, formatNumber),
        }}
      />
    </ContentWrapper>
  );
};

const HtmlBlockMultilocSettings = () => {
  const { formatMessage } = useIntl();
  const impactStatsEnabled = useFeatureFlag({ name: 'impact_stats' });
  const [variablesModalOpened, setVariablesModalOpened] = useState(false);
  const {
    actions: { setProp },
    html,
  } = useNode((node) => ({
    html: node.data.props.html,
  }));
  // Every language's HTML, not only the admin's own: a variable can be in one tab only.
  const hasVariablesInAnyLocale = Object.values<string | undefined>(
    html ?? {}
  ).some((value) => !!value && hasVariables(value));

  return (
    <StyledBox background={colors.white} marginBottom="20px">
      <TextAreaMultilocWithLocaleSwitcher
        id="html-block-textarea"
        label={formatMessage(messages.htmlBlockCode)}
        labelTooltipText={
          <FormattedMessage
            {...messages.htmlBlockCodeTooltip}
            values={{
              supportArticle: (
                <a
                  href={formatMessage(messages.htmlBlockCodeTooltipLinkUrl)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FormattedMessage
                    {...messages.htmlBlockCodeTooltipLinkText}
                  />
                </a>
              ),
            }}
          />
        }
        minRows={16}
        valueMultiloc={html}
        onChange={(value) => {
          setProp((props: Props) => (props.html = value));
        }}
      />
      <Text mt="8px" mb="0px" color="textSecondary" fontSize="s">
        {formatMessage(messages.htmlBlockVariablesHint2, {
          example: '{{gv:participants}}',
        })}
      </Text>
      <Button
        buttonStyle="text"
        textDecoration="underline"
        padding="0px"
        mt="4px"
        onClick={() => setVariablesModalOpened(true)}
        data-cy="e2e-html-block-variables-link"
      >
        {formatMessage(messages.htmlBlockVariablesLink)}
      </Button>
      <VariablesModal
        opened={variablesModalOpened}
        close={() => setVariablesModalOpened(false)}
      />
      {!impactStatsEnabled && hasVariablesInAnyLocale && (
        <Box mt="12px" data-cy="e2e-html-block-variables-off">
          <Warning>{formatMessage(messages.htmlBlockVariablesOff)}</Warning>
        </Box>
      )}
    </StyledBox>
  );
};

HtmlBlockMultiloc.craft = {
  props: {
    html: {},
  },
  related: {
    settings: HtmlBlockMultilocSettings,
  },
  custom: {
    title: messages.htmlBlockMultiloc,
  },
};

export const htmlBlockMultilocTitle = messages.htmlBlockMultiloc;

export default HtmlBlockMultiloc;
