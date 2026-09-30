// Single source of THIS app's identity for the client (twin lives at
// netlify/functions/lib/appConfig.ts). SOMA-APP-STANDARD §15b.
//
// Federation model: every SOMA app keeps its own repo, its own feedback/
// build_requests rows, its own admin page. The single cross-app aggregation
// point is Rigg's board card, which carries `app: APP_ID`. Standing up a new
// app from this template is "copy the repo, change these two constants" —
// nothing else in the codebase should hardcode an app name or slug.
export const APP_ID = 'ai-course-miraicles'; // db/tag value (feedback.app, build_requests.app) — lowercase, url-safe
export const APP_NAME = 'AI Course in MirAIcles'; // human display name used in board-card notifications + UI chrome
