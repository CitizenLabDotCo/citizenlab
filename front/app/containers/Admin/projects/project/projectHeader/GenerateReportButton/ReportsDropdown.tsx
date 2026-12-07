import React, { useRef, useState } from 'react';

import {
  Box,
  Button,
  Dropdown,
  Icon,
  Text,
  colors,
} from '@citizenlab/cl2-component-library';

import useReportsByIds from 'api/reports/useReportsByIds';

import ButtonWithLink from 'components/UI/ButtonWithLink';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  reportIds: string[];
}

const ReportsDropdown = ({ reportIds }: Props) => {
  const { formatMessage } = useIntl();
  const [opened, setOpened] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const reports = useReportsByIds(reportIds);

  return (
    <Box position="relative" ref={containerRef}>
      <Button
        buttonStyle="secondary-outlined"
        icon="stars"
        size="s"
        padding="4px 8px"
        onClick={() => setOpened(!opened)}
      >
        <Box display="flex" alignItems="center" gap="4px">
          {formatMessage(messages.openReport)}
          <Icon
            name={opened ? 'chevron-up' : 'chevron-down'}
            width="18px"
            height="18px"
            fill={colors.textSecondary}
          />
        </Box>
      </Button>
      <Dropdown
        opened={opened}
        onClickOutside={({ target }) => {
          // The button sits outside the dropdown, so its own click arrives here
          // first and closing on it would leave the toggle below to reopen.
          if (
            target instanceof Node &&
            containerRef.current?.contains(target)
          ) {
            return;
          }

          setOpened(false);
        }}
        content={
          <Box display="flex" flexDirection="column">
            {reports.map(({ data }) =>
              data ? (
                <ButtonWithLink
                  key={data.data.id}
                  to="/admin/reporting/report-builder/$reportId/editor"
                  params={{ reportId: data.data.id }}
                  buttonStyle="text"
                  p="4px"
                  justify="left"
                >
                  <Text
                    fontSize="s"
                    m="0px"
                    color="coolGrey600"
                    textAlign="left"
                  >
                    {data.data.attributes.name}
                  </Text>
                </ButtonWithLink>
              ) : null
            )}
          </Box>
        }
        top="36px"
        width="280px"
        maxHeight="400px"
        zIndex="10000"
      />
    </Box>
  );
};

export default ReportsDropdown;
