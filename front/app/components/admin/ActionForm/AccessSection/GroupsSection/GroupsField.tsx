import React from 'react';

import Button from 'design-system/Button';
import { ListBoxOption } from 'design-system/ListBox';
import { DialogTrigger } from 'design-system/Popover';
import TagGroup, { Tag, TagAdd } from 'design-system/TagGroup';
import TagPicker from 'design-system/TagPicker';
import { Key } from 'design-system/types';

import useGroups from 'api/groups/useGroups';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import styles from './GroupsSection.module.css';
import messages from './messages';
import 'design-system/tokens.css';

interface Props {
  groupIds: string[];
  onChange: (groupIds: string[]) => void;
  onCustomizeErrorMessage: () => void;
}

/** The redesigned back office's group field: the chosen groups as chips, then the error message button. */
const GroupsField = ({
  groupIds,
  onChange,
  onCustomizeErrorMessage,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { data: groups } = useGroups({});

  const options = (groups?.data ?? []).map((group) => ({
    id: group.id,
    name: localize(group.attributes.title_multiloc),
  }));
  const selectedOptions = options.filter((option) =>
    groupIds.includes(option.id)
  );
  const chooseGroupsLabel = formatMessage(messages.chooseGroups);
  const helpText = formatMessage(messages.participantMustBe);

  const handleSelectionChange = (keys: Set<Key>) => {
    onChange(
      options.filter((option) => keys.has(option.id)).map(({ id }) => id)
    );
  };

  return (
    <div className={styles.groups}>
      <p className={styles.help}>{helpText}</p>
      <TagGroup
        aria-label={formatMessage(messages.limitToGroups)}
        items={selectedOptions}
        onRemove={(keys) =>
          onChange(groupIds.filter((groupId) => !keys.has(groupId)))
        }
        add={
          <DialogTrigger>
            <TagAdd>{chooseGroupsLabel}</TagAdd>
            <TagPicker
              kind="groups"
              aria-label={chooseGroupsLabel}
              items={options}
              selectedKeys={new Set(groupIds)}
              onSelectionChange={handleSelectionChange}
            >
              {(option) => (
                <ListBoxOption id={option.id}>{option.name}</ListBoxOption>
              )}
            </TagPicker>
          </DialogTrigger>
        }
      >
        {(option) => <Tag id={option.id}>{option.name}</Tag>}
      </TagGroup>
      <div>
        <Button
          variant="secondary"
          size={32}
          icon="pencil-14"
          onPress={onCustomizeErrorMessage}
        >
          {formatMessage(messages.customizeErrorMessage)}
        </Button>
      </div>
    </div>
  );
};

export default GroupsField;
