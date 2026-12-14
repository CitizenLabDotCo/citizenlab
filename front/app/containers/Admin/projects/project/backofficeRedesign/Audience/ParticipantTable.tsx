import React from 'react';

import Avatar from 'design-system/Avatar';
import Link from 'design-system/Link';
import Pagination from 'design-system/Pagination';
import Table, {
  Cell,
  ColumnHeader,
  ColumnMenu,
  Row,
  TableBody,
  TableHeader,
  Selection,
} from 'design-system/Table';
import Text from 'design-system/Text';

import { IQueryParameters, IUserData } from 'api/users/types';

import useLocale from 'hooks/useLocale';

import RegistrationStatus from 'containers/Admin/users/_shared/UserManager/UsersTable/UsersTableRow/RegistrationStatus';
import usersMessages from 'containers/Admin/users/messages';

import participationMessages from 'components/admin/participation/messages';
import ActionsMenu from 'components/admin/UsersTable/ActionsMenu';
import userTableMessages from 'components/admin/UsersTable/messages';
import UserRole from 'components/admin/UsersTable/UserRole';

import { useIntl } from 'utils/cl-intl';
import { timeAgo } from 'utils/dateUtils';
import { getFullName } from 'utils/textUtils';

import styles from './Audience.module.css';
import messages from './messages';
import 'design-system/tokens.css';

type Sort = IQueryParameters['sort'];

interface Props {
  users: IUserData[];
  sort: Sort;
  onSort: (sort: Sort) => void;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
}

const initialsOf = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();

// The API sorts ascending by the field and descending with a leading minus.
const directionOf = (sort: Sort, field: string) =>
  sort === field
    ? 'ascending'
    : sort === `-${field}`
    ? 'descending'
    : undefined;

const ParticipantTable = ({
  users,
  sort,
  onSort,
  page,
  pageCount,
  onPageChange,
  selectedIds,
  onSelectionChange,
}: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const pageIds = users.map((user) => user.id);

  const handleSelection = (keys: Selection) =>
    onSelectionChange(
      new Set(keys === 'all' ? pageIds : [...keys].map(String))
    );

  const sortMenu = (field: string, columnType: 'text' | 'date') => (
    <ColumnMenu
      columnType={columnType}
      onSortChange={(direction) =>
        onSort((direction === 'ascending' ? field : `-${field}`) as Sort)
      }
    />
  );

  return (
    <div>
      <Table
        aria-label={formatMessage(participationMessages.participantsTab)}
        selection={{
          selectedKeys: pageIds.filter((id) => selectedIds.has(id)),
          onSelectionChange: handleSelection,
          selectAll: formatMessage(messages.selectAllParticipants),
          selectRow: formatMessage(messages.selectParticipant),
        }}
      >
        <TableHeader>
          <ColumnHeader
            id="name"
            isRowHeader
            minWidth={240}
            sortDirection={directionOf(sort, 'last_name')}
            menu={sortMenu('last_name', 'text')}
          >
            {formatMessage(usersMessages.name)}
          </ColumnHeader>
          <ColumnHeader id="role" showChevron={false}>
            {formatMessage(usersMessages.role)}
          </ColumnHeader>
          <ColumnHeader
            id="lastActive"
            defaultWidth={150}
            sortDirection={directionOf(sort, 'last_active_at')}
            menu={sortMenu('last_active_at', 'date')}
          >
            {formatMessage(usersMessages.lastActive)}
          </ColumnHeader>
          <ColumnHeader
            id="joined"
            defaultWidth={170}
            sortDirection={directionOf(sort, 'registration_completed_at')}
            menu={sortMenu('registration_completed_at', 'date')}
          >
            {formatMessage(usersMessages.joined)}
          </ColumnHeader>
          <ColumnHeader id="options" defaultWidth={80} showChevron={false}>
            {formatMessage(usersMessages.options)}
          </ColumnHeader>
        </TableHeader>
        <TableBody>
          {users.map((user) => {
            const hasName =
              !!user.attributes.first_name && !!user.attributes.last_name;
            const name = hasName
              ? getFullName(user)
              : formatMessage(userTableMessages.unknown);
            const avatarSrc = user.attributes.avatar?.small;
            const lastActive = user.attributes.last_active_at;

            return (
              <Row
                key={user.id}
                id={user.id}
                textValue={name}
                data-cy="e2e-user-table-row"
              >
                <Cell>
                  <span className={styles.person}>
                    {avatarSrc ? (
                      // The name sits right next to the photo, so the photo needs no alt.
                      <Avatar content="image" src={avatarSrc} alt="" />
                    ) : (
                      <Avatar
                        initials={hasName ? initialsOf(name) : '?'}
                        tone="muted"
                      />
                    )}
                    <span className={styles.personText}>
                      {/* Users who never finished registering have an empty profile */}
                      {user.attributes.registration_completed_at ? (
                        <Link href={`/profile/${user.id}`}>{name}</Link>
                      ) : (
                        <Text as="span" variant="ui">
                          {name}
                        </Text>
                      )}
                      <Text as="span" variant="small" tone="secondary">
                        {user.attributes.email}
                      </Text>
                    </span>
                  </span>
                </Cell>
                <Cell>
                  <UserRole user={user} />
                </Cell>
                <Cell tone="secondary">
                  <span className={styles.date}>
                    {lastActive && timeAgo(Date.parse(lastActive), locale)}
                  </span>
                </Cell>
                <Cell tone="secondary">
                  <span className={styles.date}>
                    <RegistrationStatus user={user} />
                  </span>
                </Cell>
                <Cell>
                  <ActionsMenu user={user} />
                </Cell>
              </Row>
            );
          })}
        </TableBody>
      </Table>
      {pageCount > 1 && (
        <div className={styles.pagination}>
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};

export default ParticipantTable;
