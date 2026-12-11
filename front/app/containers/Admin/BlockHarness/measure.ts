interface MeasuredBox {
  nodeId: string;
  width: number;
  height: number;
  dataElements?: number;
  // Marks with a size: a bar of zero is in the DOM and shows nothing.
  drawnDataElements?: number;
  // Labels that print a missing value, such as "undefined (NaN%)".
  brokenLabels?: string[];
  // Labels that reach outside the chart, where the page cuts them off.
  clippedLabels?: string[];
}

const BROKEN_LABEL = /\b(undefined|NaN|null)\b|\[object Object\]/;
const MAX_REPORTED_LABELS = 5;

const hasArea = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0;
};

// A flat line has no height and is still a line.
const hasLength = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return width > 0 || height > 0;
};

const labelsOf = (wrapper: Element) =>
  [...wrapper.querySelectorAll('svg text, .recharts-legend-item-text')]
    .map((element) => ({ element, text: (element.textContent || '').trim() }))
    .filter(({ text }) => text !== '');

const reachesOutside = (element: Element, frame: DOMRect) => {
  const box = element.getBoundingClientRect();
  return (
    box.top < frame.top - 1 ||
    box.bottom > frame.bottom + 1 ||
    box.left < frame.left - 1 ||
    box.right > frame.right + 1
  );
};

export interface Metrics {
  root: { width: number; height: number };
  charts: MeasuredBox[];
  boxes: MeasuredBox[];
}

// Anything an element can be identified by, so a failing check can name it.
const identify = (element: Element): string => {
  const named =
    element.getAttribute('data-node-id') ?? element.getAttribute('id');
  if (named) return named;

  const [firstClass] = element.className.toString().split(' ');
  return firstClass || element.tagName.toLowerCase();
};

/**
 * Measures the rendered result.
 *
 * Reports numbers, never verdicts: what counts as too wide or too short is the
 * renderer's business, and keeping the judgement out of the page keeps it out
 * of reach of the generated code being judged.
 */
const measure = (rootSelector: string): Metrics => {
  const root = document.querySelector(rootSelector);
  if (!root) {
    return { root: { width: 0, height: 0 }, charts: [], boxes: [] };
  }

  const rootBox = root.getBoundingClientRect();

  const charts = [...root.querySelectorAll('.recharts-wrapper')].map(
    (wrapper) => {
      const box = wrapper.getBoundingClientRect();
      // A chart with no path and no rect drew an empty frame.
      const dataElements = wrapper.querySelectorAll(
        'svg path.recharts-curve, svg path.recharts-sector, svg .recharts-bar-rectangle, svg .recharts-dot'
      ).length;

      const drawnDataElements =
        [
          ...wrapper.querySelectorAll(
            'svg .recharts-bar-rectangle, svg path.recharts-sector'
          ),
        ].filter(hasArea).length +
        [
          ...wrapper.querySelectorAll(
            'svg path.recharts-curve, svg .recharts-dot'
          ),
        ].filter(hasLength).length;
      const labels = labelsOf(wrapper);

      return {
        nodeId: identify(wrapper),
        width: box.width,
        height: box.height,
        dataElements,
        drawnDataElements,
        brokenLabels: labels
          .filter(({ text }) => BROKEN_LABEL.test(text))
          .map(({ text }) => text)
          .slice(0, MAX_REPORTED_LABELS),
        clippedLabels: labels
          .filter(({ element }) => reachesOutside(element, box))
          .map(({ text }) => text)
          .slice(0, MAX_REPORTED_LABELS),
      };
    }
  );

  // Only elements that actually paint: a zero-height wrapper cannot be clipped.
  const boxes = [...root.querySelectorAll('*')]
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && box.height > 0)
    .map(({ element, box }) => ({
      nodeId: identify(element),
      width: box.width,
      height: box.height,
    }));

  return {
    root: { width: rootBox.width, height: rootBox.height },
    charts,
    boxes,
  };
};

export default measure;
