import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import FileCell from './FileCell';
import FilePreview from './FilePreview';

const mockIdeaFiles = jest.fn();
jest.mock(
  'api/idea_files/useIdeaFiles',
  () => (ideaId?: string) => mockIdeaFiles(ideaId)
);

const uploaded = (id: string, url: string) => ({
  id,
  type: 'file',
  attributes: { file: { url }, name: 'ignored', size: 1, ordering: null },
});

const files = (...data: ReturnType<typeof uploaded>[]) => ({
  data: { data },
});

describe('FilePreview', () => {
  it('shows an image and opens it in a new tab', () => {
    mockIdeaFiles.mockReturnValue(
      files(uploaded('file-1', 'https://files.test/pothole.jpg'))
    );
    const { container } = render(
      <FilePreview
        responseId="response-1"
        file={{ id: 'file-1', name: 'pothole.jpg' }}
      />
    );

    const link = screen.getByRole('link', { name: 'pothole.jpg' });
    expect(link).toHaveAttribute('href', 'https://files.test/pothole.jpg');
    expect(link).toHaveAttribute('target', '_blank');
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://files.test/pothole.jpg'
    );
    expect(mockIdeaFiles).toHaveBeenCalledWith('response-1');
  });

  it('links a PDF without a picture', () => {
    mockIdeaFiles.mockReturnValue(
      files(uploaded('file-2', 'https://files.test/plan.pdf'))
    );
    const { container } = render(
      <FilePreview
        responseId="response-1"
        file={{ id: 'file-2', name: 'plan.pdf' }}
      />
    );

    expect(screen.getByRole('link', { name: 'plan.pdf' })).toHaveAttribute(
      'href',
      'https://files.test/plan.pdf'
    );
    expect(container.querySelector('img')).toBeNull();
  });

  it('names a file it cannot find without linking it', () => {
    mockIdeaFiles.mockReturnValue(files());
    render(
      <FilePreview
        responseId="response-1"
        file={{ id: 'old-file', name: 'old.docx' }}
      />
    );

    expect(screen.getByText('old.docx')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('FileCell', () => {
  it('shows a small picture of an image', () => {
    mockIdeaFiles.mockReturnValue(
      files(uploaded('file-1', 'https://files.test/pothole.jpg'))
    );
    const { container } = render(
      <FileCell
        responseId="response-1"
        file={{ id: 'file-1', name: 'pothole.jpg' }}
      />
    );

    expect(screen.getByText('pothole.jpg')).toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://files.test/pothole.jpg'
    );
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('does not load other files, only names them', () => {
    mockIdeaFiles.mockReturnValue(files());
    const { container } = render(
      <FileCell
        responseId="response-1"
        file={{ id: 'file-2', name: 'plan.pdf' }}
      />
    );

    expect(mockIdeaFiles).toHaveBeenLastCalledWith(undefined);
    expect(screen.getByText('plan.pdf')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });
});
