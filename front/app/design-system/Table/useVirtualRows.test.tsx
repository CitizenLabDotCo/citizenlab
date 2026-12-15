import React from 'react';

import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import { blockRange } from './useVirtualRows';

import Table, {
  Cell,
  ColumnHeader,
  Row,
  TableBody,
  TableHeader,
  useVirtualRows,
} from '.';

const ids = Array.from({ length: 300 }, (_, index) => `input-${index}`);

// How often the list has rendered, to tell a scroll that changes nothing.
let renders = 0;

const LongList = ({
  onNearEnd = () => {},
  activeId,
  allSelected,
}: {
  onNearEnd?: () => void;
  activeId?: string;
  allSelected?: 'all' | 'some' | 'none';
}) => {
  renders++;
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

  it('marks the end of the pinned columns once scrolled sideways, without rendering again', () => {
    render(<LongList />);
    const rendersBefore = renders;
    expect(scrollArea()).not.toHaveAttribute('data-scrolled-x');

    scrollArea().scrollLeft = 40;
    fireEvent.scroll(scrollArea());
    expect(scrollArea()).toHaveAttribute('data-scrolled-x');

    scrollArea().scrollLeft = 0;
    fireEvent.scroll(scrollArea());
    expect(scrollArea()).not.toHaveAttribute('data-scrolled-x');
    expect(renders).toBe(rendersBefore);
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

  it('does not render the list again for a scroll within the rendered rows', () => {
    render(<LongList />);
    const shownBefore = shownRows();
    const rendersBefore = renders;

    // Two rows down: still inside the first block of rows.
    scrollArea().scrollTop = 74;
    fireEvent.scroll(scrollArea());

    expect(renders).toBe(rendersBefore);
    expect(shownRows()).toEqual(shownBefore);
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

describe('blockRange', () => {
  it('widens the rows in view and around them to whole blocks of ten', () => {
    const rows = blockRange({
      startIndex: 12,
      endIndex: 25,
      overscan: 10,
      count: 153,
    });

    expect(rows[0]).toBe(0);
    expect(rows.at(-1)).toBe(39);
  });

  it('keeps the same rows for small scrolls, and stops at the last row', () => {
    const range = { endIndex: 140, overscan: 10, count: 153 };

    expect(blockRange({ ...range, startIndex: 122 })).toEqual(
      blockRange({ ...range, startIndex: 124 })
    );
    expect(blockRange({ ...range, startIndex: 122 }).at(-1)).toBe(152);
    expect(blockRange({ ...range, startIndex: 0, count: 0 })).toEqual([]);
  });
});
