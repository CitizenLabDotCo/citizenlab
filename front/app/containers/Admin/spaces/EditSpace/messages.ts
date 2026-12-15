import { defineMessages } from 'react-intl';

export default defineMessages({
  projectsAndFoldersAdded: {
    id: 'app.containers.EditSpace.projectsAndFoldersAdded',
    defaultMessage: 'Projects and folders added to this space',
  },
  add: {
    id: 'app.containers.EditSpace.add',
    defaultMessage: 'Add',
  },
  addNewProjectOrFolder: {
    id: 'app.containers.EditSpace.addNewProjectOrFolder',
    defaultMessage: 'Add new project or folder',
  },
  noAddableProjectsOrFolders: {
    id: 'app.containers.EditSpace.noAddableProjectsOrFolders',
    defaultMessage:
      'There are no folders or projects that can be added to this space.',
  },
  addToSpace: {
    id: 'app.containers.EditSpace.addToSpace',
    defaultMessage: 'Add to space',
  },
  addToSpaceError: {
    id: 'app.containers.EditSpace.addToSpaceError',
    defaultMessage: 'Could not add this to the space. Please try again.',
  },
  addToSpaceFolderRuleError: {
    id: 'app.containers.EditSpace.addToSpaceFolderRuleError',
    defaultMessage:
      'A project inside a folder can only join the space of that folder. Add the folder instead.',
  },
  projectsInFoldersHint: {
    id: 'app.containers.EditSpace.projectsInFoldersHint',
    defaultMessage:
      'Projects inside a folder join a space together with their folder. Add the folder instead, or remove the project from the folder first.',
  },
  cancel: {
    id: 'app.containers.EditSpace.cancel',
    defaultMessage: 'Cancel',
  },
  project: {
    id: 'app.containers.EditSpace.project',
    defaultMessage: 'Project',
  },
  folder: {
    id: 'app.containers.EditSpace.folder',
    defaultMessage: 'Folder',
  },
  projectsPlaceholder: {
    id: 'app.containers.EditSpace.projectsPlaceholder',
    defaultMessage: 'Projects',
  },
  foldersPlaceholder: {
    id: 'app.containers.EditSpace.foldersPlaceholder',
    defaultMessage: 'Folders',
  },
  projectsAndFolders: {
    id: 'app.containers.EditSpace.projectsAndFolders',
    defaultMessage: 'Projects and folders',
  },
  settings: {
    id: 'app.containers.EditSpace.settings',
    defaultMessage: 'Settings',
  },
  spaceName: {
    id: 'app.containers.EditSpace.spaceName',
    defaultMessage: 'Space name',
  },
  noProjectsAndFolders: {
    id: 'app.containers.EditSpace.noProjectsAndFolders',
    defaultMessage: 'No projects and folders added to this space.',
  },
  lockedProject: {
    id: 'app.containers.Admin.spaces.EditSpace.TreeView.lockedProject',
    defaultMessage:
      'The folder that this project is in, has been added to this space. Therefore, the project is automatically in the space too. To remove this project from this space, you will need to remove the folder.',
  },
  removeFromSpace: {
    id: 'app.containers.Admin.spaces.EditSpace.TreeView.removeFromSpace',
    defaultMessage: 'Remove from space',
  },
  spaceManagers: {
    id: 'app.containers.EditSpace.spaceManagers',
    defaultMessage: 'Space managers',
  },
});
