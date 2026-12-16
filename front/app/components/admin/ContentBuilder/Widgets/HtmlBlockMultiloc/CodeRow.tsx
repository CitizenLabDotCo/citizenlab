import React from 'react';

import { Box, Text, colors } from '@citizenlab/cl2-component-library';

interface Props {
  code: string;
  description: string;
}

const ID = '<id>';

// Splits just after each id placeholder, so a long scoped example breaks there
// rather than wherever the column runs out. A lookbehind regex would be shorter,
// but Safari before 16.4 can't parse one and fails to load the whole chunk.
export const splitAfterIds = (code: string) => {
  const parts = code
    .split(ID)
    .map((part, index, all) =>
      index < all.length - 1 ? `${part}${ID}` : part
    );
  // An id at the very end leaves an empty last part, which would add a stray break.
  return parts[parts.length - 1] === '' ? parts.slice(0, -1) : parts;
};

// One line of the variables modal: what to write, and what it shows.
const CodeRow = ({ code, description }: Props) => (
  <Box
    display="flex"
    gap="16px"
    py="8px"
    borderTop={`1px solid ${colors.divider}`}
  >
    <Box flex="0 0 45%">
      <Text as="span" m="0px" wordBreak="break-word">
        <code>
          {splitAfterIds(code).map((part, index) => (
            <React.Fragment key={index}>
              {index > 0 && <br />}
              {part}
            </React.Fragment>
          ))}
        </code>
      </Text>
    </Box>
    <Text m="0px" fontSize="s" color="textSecondary">
      {description}
    </Text>
  </Box>
);

export default CodeRow;
