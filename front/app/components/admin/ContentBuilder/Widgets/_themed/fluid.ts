// The design sizes type by the width of what holds it (CSS `clamp` with `cqi`). The
// widget measures its own width instead, as styled-components cannot write container
// queries, so it also fits in a narrow column.
export const fluidValue = (
  min: number,
  share: number,
  max: number,
  width: number
) => Math.min(max, Math.max(min, (share * width) / 100));

const fluid = (min: number, share: number, max: number, width: number) =>
  `${fluidValue(min, share, max, width)}px`;

export default fluid;
