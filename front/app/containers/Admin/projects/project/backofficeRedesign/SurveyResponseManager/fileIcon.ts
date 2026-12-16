import { IconName } from 'design-system/Icon';

import { fileKind } from './answers';

export const fileIcon = (kind: ReturnType<typeof fileKind>): IconName => {
  switch (kind) {
    case 'image':
      return 'image-14';
    case 'pdf':
      return 'file-text-14';
    case 'other':
      return 'file-16';
  }
};
