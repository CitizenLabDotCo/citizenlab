import { getModeratedItems } from 'api/admin_publications/getModeratedItems';
import {
  FolderNode,
  ProjectNode,
  TreeView,
} from 'api/admin_publications/types';
import { IUser } from 'api/users/types';

import { isAdmin } from 'utils/permissions/roles';

/**
 * Returns the projects and folders the given user can add to a space, derived
 * from the admin_publications tree view: items that are not already in a space
 * and that the user is allowed to manage.
 *
 * Admins can manage everything; moderators only the items they moderate.
 * Projects inside a folder are listed only for their own moderators: a folder's
 * projects follow the folder's space, so admins and folder moderators add the
 * whole folder instead.
 */
export const getAddableNodes = (
  user: IUser,
  treeView: TreeView
): (ProjectNode | FolderNode)[] => {
  const { projectsUserModerates, foldersUserModerates } = getModeratedItems(
    user.data,
    treeView
  );
  const userIsAdmin = isAdmin(user);
  const moderatedFolderIds = new Set(foldersUserModerates.map((f) => f.id));
  const moderatedProjectIds = new Set(projectsUserModerates.map((p) => p.id));

  const rootNodes = treeView.data.attributes.nodes;
  const rootFolders = rootNodes.filter(
    (node): node is FolderNode => node.type === 'folder'
  );

  // Root-level folders the user can manage.
  const addableFolders = rootFolders.filter(
    (folder) => userIsAdmin || moderatedFolderIds.has(folder.id)
  );

  // Root-level projects the user can manage.
  const addableRootProjects = rootNodes.filter(
    (node): node is ProjectNode =>
      node.type === 'project' &&
      (userIsAdmin || moderatedProjectIds.has(node.id))
  );

  // A project inside a folder takes the folder's space, and the backend rejects
  // a different one. So admins and folder moderators are not offered these
  // projects: the folder itself is added instead. Only projects the user
  // moderates directly stay listed.
  const addableProjectsInFolders = rootFolders.flatMap((folder) =>
    folder.children.filter((project) => moderatedProjectIds.has(project.id))
  );

  return [
    ...addableFolders,
    ...addableRootProjects,
    ...addableProjectsInFolders,
  ];
};
