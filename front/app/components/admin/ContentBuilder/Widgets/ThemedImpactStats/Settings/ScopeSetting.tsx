import React from 'react';

import {
  Box,
  Label,
  Radio,
  Select,
  Text,
} from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import useSpaces from 'api/spaces/useSpaces';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';

import useWidgetPageScope from 'components/admin/ContentBuilder/useWidgetPageScope';

import { useIntl } from 'utils/cl-intl';

import PublicationSelect from '../../_shared/PublicationSelect';
import messages from '../messages';
import { ThemedImpactStatsProps } from '../types';

type Choice = 'platform' | 'publication' | 'space';

const ScopeSetting = () => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const pageScope = useWidgetPageScope();
  const spacesEnabled = useFeatureFlag({ name: 'spaces' });
  const { data: spaces } = useSpaces();
  // craft stores props as untyped JSON. These settings and the MCP server write them; the back
  // end checks the scopeType the MCP server writes, and a wrong scopeId shows as not found.
  const {
    actions: { setProp },
    scopeType,
    scopeId,
  } = useNode((node) => {
    const props = node.data.props as ThemedImpactStatsProps;
    return { scopeType: props.scopeType ?? 'platform', scopeId: props.scopeId };
  });

  if (pageScope.type === 'loading') return null;
  // A project's or folder's own page always counts that project or folder.
  if (pageScope.type === 'project' || pageScope.type === 'folder') {
    return (
      <Text m="0" color="textSecondary">
        {formatMessage(
          pageScope.type === 'project'
            ? messages.pageProjectScope
            : messages.pageFolderScope
        )}
      </Text>
    );
  }

  const choice: Choice =
    scopeType === 'project' || scopeType === 'folder'
      ? 'publication'
      : scopeType;

  // A stored space stays listed after the feature is switched off, so it can be read and changed.
  const choices: { value: Choice; label: string }[] = [
    { value: 'platform', label: formatMessage(messages.scopePlatform) },
    { value: 'publication', label: formatMessage(messages.scopePublication) },
    ...(spacesEnabled || choice === 'space'
      ? [
          {
            value: 'space' as const,
            label: formatMessage(messages.scopeSpace),
          },
        ]
      : []),
  ];

  // Radio calls onChange on every click, also on the option already chosen, which must
  // keep the project, folder or space picked under it.
  const choose = (value: Choice) => {
    if (value === choice) return;
    setProp((props: ThemedImpactStatsProps) => {
      props.scopeType = value === 'publication' ? 'project' : value;
      props.scopeId = undefined;
    });
  };

  return (
    <Box display="flex" flexDirection="column" gap="12px">
      <Box>
        <Label>{formatMessage(messages.scope)}</Label>
        {choices.map((option) => (
          <Radio
            key={option.value}
            onChange={() => choose(option.value)}
            currentValue={choice}
            id={`impact-stats-scope-${option.value}`}
            name="impact-stats-scope"
            value={option.value}
            label={option.label}
          />
        ))}
      </Box>
      {choice === 'publication' && (
        <PublicationSelect
          label={formatMessage(messages.projectOrFolder)}
          publicationId={scopeId}
          onSelect={(adminPublication) => {
            const publication = adminPublication.relationships.publication.data;
            setProp((props: ThemedImpactStatsProps) => {
              props.scopeType = publication.type;
              props.scopeId = publication.id;
            });
          }}
        />
      )}
      {choice === 'space' && (
        <Select
          id="impact-stats-space"
          label={formatMessage(messages.space)}
          placeholder={formatMessage(messages.space)}
          value={scopeId}
          options={(spaces?.data ?? []).map((space) => ({
            value: space.id,
            label: localize(space.attributes.title_multiloc),
          }))}
          onChange={(option) =>
            setProp((props: ThemedImpactStatsProps) => {
              props.scopeId = String(option.value);
            })
          }
        />
      )}
    </Box>
  );
};

export default ScopeSetting;
