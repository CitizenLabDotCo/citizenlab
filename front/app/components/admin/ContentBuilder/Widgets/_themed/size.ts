// The design's breakpoints, on the widget's own width: a widget in a column or on the
// Branding page is narrower than the window.
export type Size = 'phone' | 'tablet' | 'desktop';

export const sizeOf = (width: number): Size =>
  width > 1000 ? 'desktop' : width > 600 ? 'tablet' : 'phone';
