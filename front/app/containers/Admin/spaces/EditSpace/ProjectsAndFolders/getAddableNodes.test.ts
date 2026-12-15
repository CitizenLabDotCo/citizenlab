import { HighestRole } from 'api/users/types';

import { getAddableNodes } from './getAddableNodes';

// A tree with: a root project, a root folder containing a project, and a space
// containing a project (the latter is already in a space, so never addable).
const treeView = {
  data: {
    type: 'tree_view',
    attributes: {
      nodes: [
        {
          id: 'root-project',
          type: 'project',
          title_multiloc: { en: 'Root project' },
        },
        {
          id: 'root-folder',
          type: 'folder',
          title_multiloc: { en: 'Root folder' },
          children: [
            {
              id: 'project-in-folder',
              type: 'project',
              title_multiloc: { en: 'Project in folder' },
            },
          ],
        },
        {
          id: 'space',
          type: 'space',
          title_multiloc: { en: 'Space' },
          children: [
            {
              id: 'project-in-space',
              type: 'project',
              title_multiloc: { en: 'Project in space' },
            },
          ],
        },
      ],
    },
  },
};

const userWithRoles = (
  roles: Record<string, unknown>[],
  highestRole: HighestRole
) => ({
  id: 'user-id',
  type: 'user',
  attributes: { roles, highest_role: highestRole },
});

const ids = (
  roles: Record<string, unknown>[],
  highestRole: HighestRole = 'user'
) =>
  getAddableNodes(
    { data: userWithRoles(roles, highestRole) } as any,
    treeView as any
  ).map((node) => node.id);

describe('getAddableNodes', () => {
  it('offers all root folders and root projects to an admin, but not projects inside a folder that is not in the space', () => {
    // The backend rejects a project whose space differs from its folder's
    // space, so such a project can never be added on its own.
    expect(ids([{ type: 'admin' }], 'admin')).toEqual([
      'root-folder',
      'root-project',
    ]);
  });

  it('never offers a project that is already in a space', () => {
    expect(ids([{ type: 'admin' }], 'admin')).not.toContain('project-in-space');
  });

  it('offers nothing to a space moderator with no other moderation rights', () => {
    expect(
      ids([{ type: 'space_moderator', space_id: 'space' }], 'space_moderator')
    ).toEqual([]);
  });

  it('lets a folder moderator add their folder', () => {
    expect(
      ids(
        [
          {
            type: 'project_folder_moderator',
            project_folder_id: 'root-folder',
          },
        ],
        'project_folder_moderator'
      )
    ).toContain('root-folder');
  });

  it('offers a folder moderator their folder but not the projects inside it', () => {
    expect(
      ids(
        [
          {
            type: 'project_folder_moderator',
            project_folder_id: 'root-folder',
          },
        ],
        'project_folder_moderator'
      )
    ).toEqual(['root-folder']);
  });

  it('lets a project moderator add the project they moderate, even when it lives in a folder', () => {
    expect(
      ids(
        [{ type: 'project_moderator', project_id: 'project-in-folder' }],
        'project_moderator'
      )
    ).toEqual(['project-in-folder']);
  });

  it('does not offer a folder or its projects to a moderator of an unrelated project', () => {
    expect(
      ids(
        [{ type: 'project_moderator', project_id: 'root-project' }],
        'project_moderator'
      )
    ).toEqual(['root-project']);
  });
});
