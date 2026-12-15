import { IOption } from 'typings';

import useAuthUser from 'api/me/useAuthUser';
import useInfiniteProjectFoldersAdmin from 'api/project_folders_mini/useInfiniteProjectFoldersAdmin';
import useSpaces from 'api/spaces/useSpaces';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';
import { isAdmin, isSpaceModerator } from 'utils/permissions/roles';

import messages from './messages';
import { SpaceAndFolderId } from './types';

// Sentinel for the "no space" / "no folder" options. It must not be a valid id,
// and it cannot be an empty string, because that already has a different
// meaning inside of the Select component.
export const NONE = '/';

// A select has nothing to page through, so the folders are fetched as a single
// page big enough to hold every folder the user manages.
const FOLDERS_PAGE_SIZE = 10000;

// Every option value below is built here, so it is always one of our ids.
const toId = (value: string): string | null => (value === NONE ? null : value);

// The API returns folders newest-first, which is no help in a select.
const byLabel = (a: IOption, b: IOption) => a.label.localeCompare(b.label);

interface Params {
  spaceId?: string | null;
  folderId?: string | null;
  projectInRoot: boolean;
  onChange: (spaceAndFolderId: SpaceAndFolderId) => void;
}

// Folder managers cannot manage spaces, so for them the space is never
// something to pick: it always follows from the folder they select.
export const useShowSpaceSelect = () => {
  const { data: authUser } = useAuthUser();
  const spacesEnabled = useFeatureFlag({ name: 'spaces' });

  return spacesEnabled && (isAdmin(authUser) || isSpaceModerator(authUser));
};

// Lets a form wait for the pickers without blocking it when a request fails.
export const useProjectContextStatus = () => {
  const showSpaceSelect = useShowSpaceSelect();
  const spaces = useSpaces();
  const folders = useInfiniteProjectFoldersAdmin({}, FOLDERS_PAGE_SIZE);
  const queries = showSpaceSelect ? [folders, spaces] : [folders];

  // A failed refetch keeps the data loaded before, so that is not a failure.
  const failed = queries.filter((query) => query.isError && !query.data);
  const retry = () => failed.forEach((query) => query.refetch());

  const status: 'loading' | 'ready' | 'error' =
    failed.length > 0
      ? 'error'
      : queries.some((query) => query.isPending)
      ? 'loading'
      : 'ready';

  return { status, retry };
};

const useProjectContext = ({
  spaceId,
  folderId,
  projectInRoot,
  onChange,
}: Params) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: authUser } = useAuthUser();
  const userIsAdmin = isAdmin(authUser);
  const showSpaceSelect = useShowSpaceSelect();

  // Both endpoints only return what the current user is allowed to manage.
  const { data: spaces } = useSpaces();
  const { data: folderPages } = useInfiniteProjectFoldersAdmin(
    {},
    FOLDERS_PAGE_SIZE
  );

  if (!folderPages) return null;
  if (showSpaceSelect && !spaces) return null;

  const folders = folderPages.pages.flatMap((page) => page.data);
  const selectedFolder = folders.find((folder) => folder.id === folderId);

  const spaceOptions: IOption[] = (spaces?.data ?? [])
    .map((space) => ({
      value: space.id,
      label: localize(space.attributes.title_multiloc),
    }))
    .sort(byLabel);

  // A folder the user manages directly can sit in a space they do not manage.
  // Add that space so the select shows its name instead of rendering blank.
  if (spaceId && !spaceOptions.some((option) => option.value === spaceId)) {
    spaceOptions.push({
      value: spaceId,
      label: localize(selectedFolder?.attributes.space_title_multiloc),
    });
  }

  // Without a space, every folder stays selectable: that is how someone who
  // does not know which space a folder is in can start from the folder.
  const selectableFolders = spaceId
    ? folders.filter((folder) => folder.attributes.space_id === spaceId)
    : folders;

  const folderOptions: IOption[] = selectableFolders
    .map((folder) => {
      const folderTitle = localize(folder.attributes.title_multiloc);
      const spaceTitle = folder.attributes.space_title_multiloc;

      // Naming the space makes it obvious why selecting the folder fills in
      // the space select above. Once a space is picked the list is already
      // narrowed down to it, so repeating it would just be noise.
      return {
        value: folder.id,
        label:
          showSpaceSelect && !spaceId && spaceTitle
            ? formatMessage(messages.folderInSpaceOption, {
                folderTitle,
                spaceTitle: localize(spaceTitle),
              })
            : folderTitle,
      };
    })
    .sort(byLabel);

  const handleSpaceChange = (value: string) => {
    const newSpaceId = toId(value);
    // The folder select below only lists folders of the selected space, so a
    // folder that is not in it has to go.
    const keptFolder =
      selectedFolder?.attributes.space_id === newSpaceId
        ? selectedFolder
        : undefined;

    onChange({ space_id: newSpaceId, folder_id: keptFolder?.id ?? null });
  };

  const handleFolderChange = (value: string) => {
    const newFolderId = toId(value);

    if (newFolderId === null) {
      // Keep the space the user picked themselves: removing the folder should
      // not also take the project out of its space. Without a space select the
      // space only ever came from the folder, so there it clears too.
      const remainingSpaceId = showSpaceSelect ? spaceId ?? null : null;
      onChange({ space_id: remainingSpaceId, folder_id: null });
      return;
    }

    const folder = folders.find(({ id }) => id === newFolderId);
    onChange({
      space_id: folder?.attributes.space_id ?? null,
      folder_id: newFolderId,
    });
  };

  // A project outside of every space and folder needs admin approval before a
  // manager can publish it. Admins never see this, and neither does anyone
  // editing a project that has to stay in a space or folder anyway.
  const showApprovalWarning =
    !userIsAdmin && projectInRoot && !spaceId && !folderId;

  return {
    showSpaceSelect,
    spaceOptions,
    folderOptions,
    handleSpaceChange,
    handleFolderChange,
    showApprovalWarning,
  };
};

export default useProjectContext;
