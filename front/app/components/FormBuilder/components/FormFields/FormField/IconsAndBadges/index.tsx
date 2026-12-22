import React from 'react';

import {
  Box,
  Text,
  Badge,
  Icon,
  colors,
} from '@citizenlab/cl2-component-library';

import { IFlatCustomField } from 'api/custom_fields/types';

import { FormattedMessage } from 'utils/cl-intl';

import messages from '../../../messages';
import { getTranslatedFieldBadgeLabel } from '../../utils';

import ManagersOnlyBadge from './ManagersOnlyBadge';
import { communityMonitorDefaultPageKeys, getFieldIcon } from './utils';

interface Props {
  field: IFlatCustomField;
  displayBuiltInFields: boolean;
}

const IconsAndBadges = ({ field, displayBuiltInFields }: Props) => {
  const showManagersOnlyBadge =
    displayBuiltInFields &&
    field.input_type !== 'page' &&
    field.answers_visible_to !== 'public';
  const isFieldGrouping = field.input_type === 'page';

  return (
    <Box pr="32px" display="flex" height="100%" alignContent="center">
      {communityMonitorDefaultPageKeys.includes(field.key) && (
        <Box mt="auto" mb="auto" ml="12px">
          <Badge className="inverse" color={colors.orange100}>
            <Text
              color="orange500"
              py="0px"
              my="0px"
              fontSize="xs"
              fontWeight="bold"
            >
              <FormattedMessage {...messages.category} />
            </Text>
          </Badge>
        </Box>
      )}
      {field.required && (
        <Box mt="auto" mb="auto" ml="12px">
          {' '}
          <Badge className="inverse" color={colors.green100}>
            <Text
              color="green500"
              py="0px"
              my="0px"
              fontSize="xs"
              fontWeight="bold"
            >
              <FormattedMessage {...messages.required} />
            </Text>
          </Badge>
        </Box>
      )}
      {field.logic.display && (
        <Box mt="auto" mb="auto" ml="12px" data-cy="e2e-conditional-badge">
          <Badge className="inverse" color={colors.teal100}>
            <Text
              color="teal700"
              py="0px"
              my="0px"
              fontSize="xs"
              fontWeight="bold"
              whiteSpace="nowrap"
            >
              <FormattedMessage {...messages.conditional} />
            </Text>
          </Badge>
        </Box>
      )}
      {!isFieldGrouping && (
        <Box my="auto" ml="12px">
          {' '}
          <Badge className="inverse" color={colors.grey200}>
            <Box
              display="flex"
              flexDirection="row"
              alignItems="center"
              flexWrap="nowrap"
            >
              <Icon
                fill={colors.coolGrey600}
                width="16px"
                height="16px"
                name={getFieldIcon(field.input_type, field.key)}
              />
              <Text
                color="coolGrey600"
                py="0px"
                my="0px"
                fontSize="xs"
                fontWeight="bold"
                ml="4px"
                whiteSpace="nowrap"
              >
                <FormattedMessage {...getTranslatedFieldBadgeLabel(field)} />
              </Text>
            </Box>
          </Badge>
        </Box>
      )}
      {showManagersOnlyBadge && (
        <Box my="auto" ml="12px">
          <ManagersOnlyBadge />
        </Box>
      )}
    </Box>
  );
};

export default IconsAndBadges;
