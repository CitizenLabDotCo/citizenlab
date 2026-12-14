import React, { useState } from 'react';

import { saveAs } from 'file-saver';

import Button from 'design-system/Button';
import DesignSystemEmptyState from 'design-system/EmptyState';
import Menu, { MenuItem, MenuTrigger } from 'design-system/Menu';
import Text from 'design-system/Text';

import useAddMembership from 'api/group_memberships/useAddMembership';
import useGroups from 'api/groups/useGroups';
import useAuthUser from 'api/me/useAuthUser';
import { IQueryParameters } from 'api/users/types';
import useUsers from 'api/users/useUsers';

import useLocalize from 'hooks/useLocalize';

import usersMessages from 'containers/Admin/users/messages';
import { API_PATH } from 'containers/App/constants';

import participationMessages from 'components/admin/participation/messages';

import { useIntl } from 'utils/cl-intl';
import { getPageNumberFromUrl } from 'utils/paginationUtils';
import { isAdmin } from 'utils/permissions/roles';
import { requestBlob } from 'utils/requestBlob';

import SearchToggle from '../InputManager/SearchToggle';

import styles from './Audience.module.css';
import messages from './messages';
import ParticipantTable from './ParticipantTable';
import 'design-system/tokens.css';

const XLSX =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

interface Props {
  projectId: string;
}

const Participants = ({ projectId }: Props) => {
  const { formatMessage, formatDate } = useIntl();
  const localize = useLocalize();

  const [search, setSearch] = useState<string>();
  const [sort, setSort] = useState<IQueryParameters['sort']>(
    '-registration_completed_at'
  );
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState(false);

  const { data: authUser } = useAuthUser();
  const { data: manualGroups } = useGroups({ membershipType: 'manual' });
  const { mutateAsync: addMembership } = useAddMembership();
  const { data: users, isPlaceholderData: isChangingList } = useUsers({
    project: projectId,
    search,
    sort,
    pageNumber: page,
  });

  const authUserIsAdmin = isAdmin(authUser);

  // Selection is per page: a new search, sort or page starts it again.
  const changeSearch = (term: string | null) => {
    setSearch(term || undefined);
    setPage(1);
    setSelectedIds(new Set());
  };

  const changeSort = (next: IQueryParameters['sort']) => {
    setSort(next);
    setPage(1);
    setSelectedIds(new Set());
  };

  const changePage = (next: number) => {
    setPage(next);
    setSelectedIds(new Set());
  };

  const exportParticipants = async () => {
    setIsExporting(true);

    try {
      const blob = await requestBlob(`${API_PATH}/users/as_xlsx`, XLSX, {
        project: projectId,
        ...(selectedIds.size > 0 ? { users: [...selectedIds] } : {}),
      });
      saveAs(
        blob,
        `${formatMessage(usersMessages.userExportFileName)}_${formatDate(
          Date.now()
        )}.xlsx`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const addToGroup = async (groupId: string) => {
    setAddError(false);
    setIsAdding(true);

    try {
      await Promise.all(
        [...selectedIds].map((userId) => addMembership({ groupId, userId }))
      );
    } catch (error) {
      // Someone already in the group is not a failure.
      const userErrors = error?.errors?.user ?? [];
      const onlyTaken =
        userErrors.length > 0 &&
        userErrors.every((item) => item.error === 'taken') &&
        !error?.errors?.group;

      if (!onlyTaken) {
        setAddError(true);
        setIsAdding(false);
        return;
      }
    }

    setIsAdding(false);
    setSelectedIds(new Set());
  };

  if (!users) return null;

  if (!search && users.data.length === 0) {
    return (
      <DesignSystemEmptyState context="panel" illustration="large">
        {formatMessage(messages.noParticipants)}
      </DesignSystemEmptyState>
    );
  }

  const pageCount = getPageNumberFromUrl(users.links.last) || 1;
  const hasSelection = selectedIds.size > 0;

  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <Text variant="title" tone="primary">
          {/* No count: the project's participant count also includes people
              without an account, whom this list leaves out. */}
          {formatMessage(participationMessages.participantsTab)}
        </Text>
        <div className={styles.display}>
          <SearchToggle
            label={formatMessage(messages.searchParticipants)}
            searchTerm={search}
            onChange={changeSearch}
            resultCount={users.data.length}
          />
          {hasSelection && authUserIsAdmin && manualGroups && (
            <MenuTrigger>
              <Button icon="users-16" hasMenu isPending={isAdding}>
                {formatMessage(messages.addToGroup)}
              </Button>
              <Menu aria-label={formatMessage(messages.addToGroup)}>
                {manualGroups.data.map((group) => (
                  <MenuItem
                    key={group.id}
                    id={group.id}
                    onAction={() => addToGroup(group.id)}
                  >
                    {localize(group.attributes.title_multiloc)}
                  </MenuItem>
                ))}
              </Menu>
            </MenuTrigger>
          )}
          <Button
            icon="download-16"
            onPress={exportParticipants}
            isPending={isExporting}
            data-cy="e2e-export-participants"
          >
            {formatMessage(
              hasSelection
                ? usersMessages.exportSelectedUsers
                : usersMessages.exportAllUsers
            )}
          </Button>
        </div>
      </div>
      <Text variant="ui" tone="secondary">
        {formatMessage(participationMessages.usersSubtitle)}
      </Text>
      {addError && (
        <Text variant="ui" tone="danger" role="alert">
          {formatMessage(messages.addToGroupFailed)}
        </Text>
      )}
      {users.data.length === 0 ? (
        <DesignSystemEmptyState context="panel" illustration="small">
          {formatMessage(messages.noSearchResults)}
        </DesignSystemEmptyState>
      ) : (
        <div className={isChangingList ? styles.dimmed : undefined}>
          <ParticipantTable
            users={users.data}
            sort={sort}
            onSort={changeSort}
            page={page}
            pageCount={pageCount}
            onPageChange={changePage}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
          />
        </div>
      )}
    </div>
  );
};

export default Participants;
