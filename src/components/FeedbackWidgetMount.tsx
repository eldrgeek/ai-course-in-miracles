import { useEffect } from 'react';
import { APP_ID } from '@/lib/appConfig';
import { installSomaFeedbackIdentityHook } from '@/lib/somaFeedbackIdentity';
import { installSomaFeedbackAuthHook } from '@/lib/somaFeedbackAuth';

// ─────────────────────────────────────────────────────────────────────────────
// FeedbackWidgetMount — SOMA-APP-STANDARD §8 (v3 clarify/build-intent flow).
// Mounts the canonical, unmodified soma-feedback widget (vendored at
// public/vendor/soma-feedback/ — copy of SOMA/standards/soma-feedback/*,
// per-site copies are the sanctioned pattern, forking behavior is not).
//
// data-endpoint points at THIS app's own Netlify function
// (submit-feedback-widget.ts), not the shared VPS soma-feedback-svc — see §15's
// gotcha: an app with its own auth model should run its own clarity + admin
// check so routed items land in ITS OWN build queue, not a generic board-card
// email. data-no-google is set because this template ships its own auth
// (SOMA Auth) rather than opting into the widget's default Google One Tap
// admin-detection path.
// ─────────────────────────────────────────────────────────────────────────────
export default function FeedbackWidgetMount() {
  useEffect(() => {
    installSomaFeedbackIdentityHook();
    installSomaFeedbackAuthHook();

    if (document.querySelector('script[data-soma-feedback]')) return;

    // soma-chip-loader.js loads the chip (JS + CSS) from the central host directly
    // (the site left Netlify on 2026-12-04, and its /soma-chip/ proxy with it), and falls back to the vendored
    // soma-feedback.{js,css} beside it if that fails or takes over 3 s. Every data-*
    // below is copied onto the chip's own script tag. (bead pm-09nn, 2026-10-21)
    const script = document.createElement('script');
    script.src = '/vendor/soma-feedback/soma-chip-loader.js';
    script.dataset.somaFeedback = 'true';
    script.dataset.chipBase = 'https://soma-chip.netlify.app/';
    script.dataset.site = APP_ID;
    // Shared soma-feedback service on the VPS (CORS open, needs no keys). This app's own function
    // (submit-feedback-widget.ts) needs Supabase and mail secrets that are not set on Netlify yet, so
    // pointing at it made every submit fail (2026-09-30). Switch back when the app has its own project.
    script.dataset.endpoint = 'https://vps.mike-wolf.com/feedback-svc/feedback';
    script.dataset.noGoogle = 'true';
    script.defer = true;
    document.body.appendChild(script);
  }, []);

  return null;
}
