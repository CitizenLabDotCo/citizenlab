import React from 'react';

import AlertDialog from 'design-system/AlertDialog';

import { IInputTopicData } from 'api/input_topics/types';
import useMergeInputTopic from 'api/input_topics/useMergeInputTopic';

import useLocalize from 'hooks/useLocalize';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  projectId: string;
  tag: IInputTopicData;
  into: IInputTopicData;
  onClose: () => void;
  onMerged: () => void;
  onError: () => void;
}

/**
 * Confirms merging a tag into another: its taggings move there, keeping who
 * set them, and the tag is deleted. It can't be undone.
 */
const MergeTagDialog = ({
  projectId,
  tag,
  into,
  onClose,
  onMerged,
  onError,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { mutate: mergeTag, isPending } = useMergeInputTopic();
  const name = localize(tag.attributes.full_title_multiloc);
  const intoName = localize(into.attributes.full_title_multiloc);

  return (
    <AlertDialog
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      title={formatMessage(messages.mergeTagTitle, {
        tag: name,
        into: intoName,
      })}
      confirmLabel={formatMessage(messages.merge)}
      isPending={isPending}
      onConfirm={() =>
        mergeTag(
          { projectId, id: tag.id, intoId: into.id },
          { onSuccess: onMerged, onError }
        )
      }
    >
      {formatMessage(messages.mergeTagHint, { tag: name, into: intoName })}
    </AlertDialog>
  );
};

export default MergeTagDialog;
