import React from 'react';

import {
  Box,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  colors,
  stylingConsts,
} from '@citizenlab/cl2-component-library';
import { MessageDescriptor } from 'react-intl';

import { FormattedMessage } from 'utils/cl-intl';
import { Tones } from 'utils/colorTones';

import messages from './messages';

const TONES: { key: keyof Tones; name: MessageDescriptor }[] = [
  { key: 'pale', name: messages.pale },
  { key: 'soft', name: messages.soft },
  { key: 'exact', name: messages.exact },
  { key: 'deep', name: messages.deep },
];

interface Props {
  primary: Tones;
  secondary: Tones;
}

const ToneTable = ({ primary, secondary }: Props) => {
  const rows = [
    { name: messages.primary, tones: primary },
    { name: messages.secondary, tones: secondary },
  ];

  return (
    <Table maxWidth="540px" mt="8px">
      <Thead>
        <Tr>
          <Td />
          {TONES.map(({ key, name }) => (
            <Th key={key} scope="col">
              <FormattedMessage {...name} />
            </Th>
          ))}
        </Tr>
      </Thead>
      <Tbody>
        {rows.map(({ name, tones }) => (
          <Tr key={name.id}>
            <Th scope="row">
              <FormattedMessage {...name} />
            </Th>
            {TONES.map(({ key }) => (
              <Td key={key} py="8px" pr="12px">
                <Box
                  height="32px"
                  borderRadius={stylingConsts.borderRadius}
                  border={`1px solid ${colors.grey300}`}
                  bgColor={tones[key]}
                />
                <Box
                  as="span"
                  display="block"
                  mt="4px"
                  color={colors.textSecondary}
                >
                  {tones[key]}
                </Box>
              </Td>
            ))}
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
};

export default ToneTable;
