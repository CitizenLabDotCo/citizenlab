import React from 'react';

import { Box, Text, colors } from '@citizenlab/cl2-component-library';

interface Props {
  code: string;
  description: string;
}

// Splits just after an id placeholder, so a long scoped example breaks there rather
// than wherever the column runs out.
const ID_END = /(?<=<id>)/;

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
          {code.split(ID_END).map((part, index) => (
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
