import React from 'react';

import { ImpactStatsProblem } from 'api/impact_stats/types';
import useProjectFolderById from 'api/project_folders/useProjectFolderById';
import useProjectById from 'api/projects/useProjectById';

import { FormattedMessage } from 'utils/cl-intl';

import WidgetPlaceholder from '../WidgetPlaceholder';

import { ResolvedScope } from './figures';
import messages from './messages';

interface Props {
  scope: ResolvedScope;
  problem?: ImpactStatsProblem;
}

// Why visitors do not see the widget. Shown in the builder only. The figures count only what
// every visitor can see, so a project or folder in draft, or one only some people can see, is
// not found, even by an admin. One the admin can load still exists, so it is one of those.
const BuilderNotice = ({ scope, problem }: Props) => {
  const target = scope.status === 'ready' ? scope.scope : undefined;
  const notFound = problem === 'not_found';
  const { data: project } = useProjectById(
    notFound && target?.scope_type === 'project' ? target.scope_id : undefined
  );
  const { data: folder } = useProjectFolderById(
    notFound && target?.scope_type === 'folder' ? target.scope_id : undefined
  );
  const status =
    project?.data.attributes.publication_status ??
    folder?.data.attributes.publication_status;

  const message = () => {
    if (scope.status === 'unpicked') return messages.noScopePicked;
    if (problem === 'feature_off') return messages.featureOff;
    if (problem === 'failed') return messages.failed;
    if (status === 'draft') return messages.notPublished;
    if (status) return messages.notVisibleToAll;
    return messages.notFound;
  };

  return (
    <WidgetPlaceholder iconName="alert-circle" variant="error">
      <FormattedMessage {...message()} />
    </WidgetPlaceholder>
  );
};

export default BuilderNotice;
