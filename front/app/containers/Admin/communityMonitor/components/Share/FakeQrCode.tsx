import React from 'react';

// PROTOTYPE: draws something that looks like a QR code. It cannot be scanned.

const SIZE = 29;
const CELL = 7;

const isFinder = (row: number, col: number) => {
  const inBox = (r: number, c: number) =>
    row >= r && row < r + 7 && col >= c && col < c + 7;
  return inBox(0, 0) || inBox(0, SIZE - 7) || inBox(SIZE - 7, 0);
};

const finderFill = (row: number, col: number) => {
  const local = (value: number) =>
    value >= SIZE - 7 ? value - (SIZE - 7) : value;
  const r = local(row);
  const c = local(col);
  const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
  const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
  return onBorder || inCore;
};

const FakeQrCode = ({ seed }: { seed: string }) => {
  // A small repeatable generator, so each link gets its own pattern.
  let state = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 7);
  const next = () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };

  const cells: React.ReactNode[] = [];
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const filled = isFinder(row, col) ? finderFill(row, col) : next() > 0.5;
      if (filled) {
        cells.push(
          <rect
            key={`${row}-${col}`}
            x={col * CELL}
            y={row * CELL}
            width={CELL}
            height={CELL}
          />
        );
      }
    }
  }

  return (
    <svg
      width={SIZE * CELL}
      height={SIZE * CELL}
      viewBox={`0 0 ${SIZE * CELL} ${SIZE * CELL}`}
      fill="#000"
      role="img"
      aria-label="QR code"
    >
      {cells}
    </svg>
  );
};

export default FakeQrCode;
