import styled from 'styled-components';

// Friendly's marker stroke behind a heading's last words, in the colours of the combination
// picked.
const Highlight = styled.span<{ fill: string; textColor: string }>`
  color: ${({ textColor }) => textColor};
  padding: 0 0.12em;
  margin: 0 -0.12em;
  background: linear-gradient(${({ fill }) => fill}, ${({ fill }) => fill}) 0
    62% / 100% 0.78em no-repeat;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
`;

export default Highlight;
