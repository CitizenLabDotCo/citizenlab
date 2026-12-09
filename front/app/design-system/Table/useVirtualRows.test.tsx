import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import Table, {
  Cell,
  ColumnHeader,
  Row,
  TableBody,
  TableHeader,
  useVirtualRows,
} from '.';

const ids = Array.from({ length: 300 }, (_, index) => `input-${index}`);

const LongList = ({
  onNearEnd = () => {},
  activeId,
  allSelected,
}: {
  onNearEnd?: () => void;
  activeId?: string;
  allSelected?: 'all' | 'some' | 'none';
}) => {
  const { indexes, scrollArea } = useVirtualRows({
    ids,
    onNearEnd,
    activeId,
  });

  return (
    <Table
      aria-label="Inputs"
      scrollArea={scrollArea}
      selection={{
        selectedKeys: [],
        onSelectionChange: () => {},
        selectAll: 'Select all inputs',
        selectRow: 'Select input',
        allSelected,
      }}
    >
      <TableHeader>
        <ColumnHeader id="title" isRowHeader showChevron={false}>
          Input
        </ColumnHeader>
      </TableHeader>
      <TableBody>
        {indexes.map((index) => (
          <Row key={ids[index]} id={ids[index]} index={index}>
            <Cell>{ids[index]}</Cell>
          </Row>
        ))}
      </TableBody>
    </Table>
  );
};

const scrollArea = () => {
  const area = screen.getByRole('grid').closest('[data-selectable]');
  if (!(area instanceof HTMLElement)) throw new Error('No scroll area');
  return area;
};

const shownRows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.getAttribute('data-index'));

describe('Table scroll area', () => {
  afterEach(() => jest.restoreAllMocks());

  it('renders only the rows in and around the view', () => {
    render(<LongList />);

    expect(shownRows().length).toBeGreaterThan(0);
    expect(shownRows().length).toBeLessThan(ids.length);
    expect(shownRows()[0]).toBe('0');
  });

  it('keeps the header and the first column pinned in its own scroll area', () => {
    render(<LongList />);

    expect(scrollArea()).toContainElement(
      screen.getByRole('columnheader', { name: 'Input' })
    );
    expect(scrollArea()).toHaveAttribute('data-selectable', 'true');
  });

  it('asks for more rows once scrolled near the end', () => {
    const onNearEnd = jest.fn();
    render(<LongList onNearEnd={onNearEnd} />);
    expect(onNearEnd).not.toHaveBeenCalled();

    scrollArea().scrollTop = 1_000_000;
    fireEvent.scroll(scrollArea());

    expect(onNearEnd).toHaveBeenCalled();
    expect(shownRows()).toContain('299');
    expect(shownRows()).not.toContain('0');
  });

  it('brings the active row into view', () => {
    const scrollTo = jest.fn();
    Element.prototype.scrollTo = scrollTo;
    // JSDOM lays nothing out, so the list has no height to scroll through.
    jest
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockReturnValue(100_000);
    render(<LongList activeId="input-250" />);

    const tops = scrollTo.mock.calls.map(([options]) => options.top);
    expect(Math.max(...tops)).toBeGreaterThan(0);
  });

  it('shows the header part-ticked when told only some of the list is', () => {
    render(<LongList allSelected="some" />);

    expect(
      screen.getByRole('checkbox', { name: 'Select all inputs' })
    ).toHaveProperty('indeterminate', true);
  });
});
