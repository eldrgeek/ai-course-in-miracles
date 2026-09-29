import { useEffect } from 'react';

// SOMA-APP-STANDARD §8, item 3: richer origin context on the soma-feedback
// widget. The widget reads a live data-area attribute off its nearest DOM
// ancestor (falling back to <body>) at submit time, so a single-page app can
// label its regions without a page reload. Harvested from
// playmaker/src/lib/useFeedbackArea.ts verbatim (generic already).
export function useFeedbackArea(area: string): void {
  useEffect(() => {
    const prev = document.body.dataset.area;
    document.body.dataset.area = area;
    return () => {
      if (prev === undefined) delete document.body.dataset.area;
      else document.body.dataset.area = prev;
    };
  }, [area]);
}
