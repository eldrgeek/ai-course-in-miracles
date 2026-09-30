import { useEffect } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// GuideMount — loads the SOMA Guide tour overlay (§7 "show, don't tell") from
// the shared CDN, per SOMA-APP-STANDARD §4 (consume, don't fork) and
// soma-platform's own delivery model: soma-guide.netlify.app is NOT linked to
// this repo's git history — the engine is a CDN artifact, this app only owns
// its OWN config (js/soma-guide-config.js + js/knowledge.js), matching
// soma-platform/packages/soma-scaffolder's `pageIncludes()` "embedded"
// delivery path.
//
// Load order matters (see js/soma-guide-config.js's header comment):
//   knowledge.js -> soma-guide-config.js -> soma-guide.js (engine, LAST)
// This component injects all three once, in order, on mount.
// ─────────────────────────────────────────────────────────────────────────────

function loadScript(src: string, type?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    if (type) s.type = type;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`failed to load ${src}`));
    document.body.appendChild(s);
  });
}

export default function GuideMount() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadScript('/js/knowledge.js');
        await loadScript('/js/soma-guide-config.js');
        if (cancelled) return;
        await loadScript('https://soma-guide.netlify.app/soma-guide.js', 'module');
      } catch (err) {
        // Non-fatal: the guide is a UX enhancement, not a hard app dependency.
        // eslint-disable-next-line no-console
        console.warn('[soma-guide] failed to load — the tour overlay is unavailable this session.', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
