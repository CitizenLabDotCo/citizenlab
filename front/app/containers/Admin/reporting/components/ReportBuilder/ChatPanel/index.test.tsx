import React from 'react';

import { render, screen, fireEvent } from 'utils/testUtils/rtl';

import ChatPanel from '.';

const NODES = { ROOT: {} };

jest.mock('@craftjs/core', () => ({
  useEditor: () => ({ query: { getSerializedNodes: () => NODES } }),
}));

jest.mock('hooks/useFeatureFlag', () => jest.fn(() => true));

jest.mock('api/report_chat/useReportChat', () =>
  jest.fn(() => ({
    data: { data: { attributes: { pending: false, turns: [] } } },
  }))
);

const mockSendMessage = jest.fn();
jest.mock('api/report_chat/useSendReportChatMessage', () => ({
  __esModule: true,
  default: () => ({ mutate: mockSendMessage, isPending: false, error: null }),
  isConversationBusy: () => false,
}));

jest.mock('api/report_generation/useCancelReportGeneration', () =>
  jest.fn(() => ({ mutate: jest.fn(), isPending: false }))
);

const type = (text: string) => {
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: text } });
  return input;
};

describe('<ChatPanel />', () => {
  beforeEach(() => mockSendMessage.mockClear());

  it('sends the message on Enter, with the layout as it stands in the editor', () => {
    render(<ChatPanel reportId="report-1" />);

    fireEvent.keyDown(type('Make the summary shorter'), { key: 'Enter' });

    expect(mockSendMessage).toHaveBeenCalledWith(
      {
        reportId: 'report-1',
        message: 'Make the summary shorter',
        craftjsJson: NODES,
      },
      expect.anything()
    );
  });

  it('keeps writing on Shift+Enter', () => {
    render(<ChatPanel reportId="report-1" />);

    fireEvent.keyDown(type('First line'), { key: 'Enter', shiftKey: true });

    expect(mockSendMessage).not.toHaveBeenCalled();
  });

  it('does not send while an IME composition is being confirmed', () => {
    render(<ChatPanel reportId="report-1" />);

    fireEvent.keyDown(type('にほん'), { key: 'Enter', isComposing: true });

    expect(mockSendMessage).not.toHaveBeenCalled();
  });

  it('says how to send and how to start a new line', () => {
    render(<ChatPanel reportId="report-1" />);

    expect(
      screen.getByText('Enter to send, Shift + Enter for a new line')
    ).toBeInTheDocument();
  });
});
