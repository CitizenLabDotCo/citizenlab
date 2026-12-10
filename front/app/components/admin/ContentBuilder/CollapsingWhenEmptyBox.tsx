import { Box } from '@citizenlab/cl2-component-library';
import styled from 'styled-components';

// A widget can render nothing (e.g. events on a project without events) while its
// wrapper stays in the DOM; collapsing the empty wrapper stops its rhythm margin
// from showing up as a phantom gap.
const CollapsingWhenEmptyBox = styled(Box)`
  &:empty {
    display: none;
  }
`;

export default CollapsingWhenEmptyBox;
