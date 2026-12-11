import styled from 'styled-components';

// A themed widget's items in equal columns.
const ItemGrid = styled.ul<{
  columns: number;
  columnGap: string;
  rowGap: string;
}>`
  display: grid;
  grid-template-columns: repeat(${({ columns }) => columns}, minmax(0, 1fr));
  column-gap: ${({ columnGap }) => columnGap};
  row-gap: ${({ rowGap }) => rowGap};
  margin: 0;
  padding: 0;
  list-style: none;
`;

export default ItemGrid;
