import React, { useState } from 'react';

import { Box, Button, Select, Text } from '@citizenlab/cl2-component-library';

import { FolderNode, ProjectNode } from 'api/admin_publications/types';
import useUpdateProjectFolder from 'api/project_folders/useUpdateProjectFolder';
import useUpdateProject from 'api/projects/useUpdateProject';

import useLocalize from 'hooks/useLocalize';

import Error from 'components/UI/Error';
import Modal from 'components/UI/Modal';

import { useIntl } from 'utils/cl-intl';
import { isCLErrorsWrapper } from 'utils/errorUtils';

import messages from '../messages';

// The back end's validation error when a project's space differs from its folder's.
const FOLDER_SPACE_ERROR = 'project space must match the space of its folder';

type NodeType = 'project' | 'folder';

interface Props {
  spaceId: string;
  // Projects and folders the current user is allowed to add to this space.
  addableNodes: (ProjectNode | FolderNode)[];
  opened: boolean;
  onClose: () => void;
}

const AddToSpaceModal = ({ spaceId, addableNodes, opened, onClose }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const { mutate: updateProject, isPending: isUpdatingProject } =
    useUpdateProject();
  const { mutate: updateFolder, isPending: isUpdatingFolder } =
    useUpdateProjectFolder();

  const [nodeType, setNodeType] = useState<NodeType>('project');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const candidates = addableNodes.filter((node) => node.type === nodeType);

  const handleClose = () => {
    setNodeType('project');
    setSelectedId(null);
    setErrorMessage(null);
    onClose();
  };

  const handleError = (error: unknown) => {
    const isFolderRuleError =
      isCLErrorsWrapper(error) &&
      Object.entries(error.errors).some(
        ([attribute, errors]) =>
          attribute === 'space_id' &&
          errors.some(({ error: code }) => code === FOLDER_SPACE_ERROR)
      );

    setErrorMessage(
      formatMessage(
        isFolderRuleError
          ? messages.addToSpaceFolderRuleError
          : messages.addToSpaceError
      )
    );
  };

  const handleAdd = () => {
    if (!selectedId) return;

    setErrorMessage(null);
    const callbacks = {
      onSuccess: handleClose,
      onError: handleError,
    };

    if (nodeType === 'project') {
      updateProject({ projectId: selectedId, space_id: spaceId }, callbacks);
    } else {
      updateFolder(
        { projectFolderId: selectedId, space_id: spaceId },
        callbacks
      );
    }
  };

  const typeOptions = [
    { value: 'project', label: formatMessage(messages.project) },
    { value: 'folder', label: formatMessage(messages.folder) },
  ];

  const candidateOptions = candidates.map((node) => ({
    value: node.id,
    label: localize(node.title_multiloc),
  }));

  return (
    <Modal
      opened={opened}
      close={handleClose}
      header={formatMessage(messages.addNewProjectOrFolder)}
    >
      <Box p="32px">
        <Box
          display="flex"
          gap="16px"
          mb={nodeType === 'project' ? '8px' : '32px'}
        >
          <Box width="140px">
            <Select
              value={nodeType}
              options={typeOptions}
              dataCy="e2e-add-to-space-type-select"
              onChange={(option) => {
                setNodeType(option.value);
                setSelectedId(null);
                setErrorMessage(null);
              }}
            />
          </Box>
          <Box flex="1">
            <Select
              value={selectedId}
              options={candidateOptions}
              dataCy="e2e-add-to-space-item-select"
              placeholder={formatMessage(
                nodeType === 'project'
                  ? messages.projectsPlaceholder
                  : messages.foldersPlaceholder
              )}
              onChange={(option) => {
                setSelectedId(option.value ?? null);
                setErrorMessage(null);
              }}
              disabled={candidateOptions.length === 0}
            />
          </Box>
        </Box>

        {nodeType === 'project' && (
          <Text color="textSecondary" fontSize="s" mt="0" mb="32px">
            {formatMessage(messages.projectsInFoldersHint)}
          </Text>
        )}

        {errorMessage && (
          <Box mb="24px">
            <Error text={errorMessage} />
          </Box>
        )}

        <Box display="flex" justifyContent="flex-end" gap="12px">
          <Button buttonStyle="secondary-outlined" onClick={handleClose}>
            {formatMessage(messages.cancel)}
          </Button>
          <Button
            onClick={handleAdd}
            disabled={!selectedId}
            processing={isUpdatingProject || isUpdatingFolder}
            dataCy="e2e-add-to-space-submit"
          >
            {formatMessage(messages.addToSpace)}
          </Button>
        </Box>
      </Box>
    </Modal>
  );
};

export default AddToSpaceModal;
