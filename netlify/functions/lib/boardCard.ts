// ─────────────────────────────────────────────────────────────────────────────
// boardCard.ts — files a SOMA board card by email, per the cross-surface board
// intake convention (root ~/Projects/CLAUDE.md: subject `[BOARD] <title>`,
// filed by claude-email-daemon into SOMA/board/inbox/). SOMA-APP-STANDARD §15a
// names Rigg as the build-queue notification's addressee.
//
// STUB BY DEFAULT: this template ships with no SMTP credentials. Every caller
// awaits notifyBoard() and gets back { sent: boolean }; when `sent` is false
// (missing CLAUDE_EMAIL_ADDRESS/CLAUDE_EMAIL_PW) the caller still completes
// its own DB write — a missing notification must never block the build_requests
// row from existing, it only means nobody got pinged. See SOMA-STANDARD-CHECKLIST.md.
// ─────────────────────────────────────────────────────────────────────────────

import { sendMail } from './smtp-send';

export async function notifyBoard(subject: string, text: string): Promise<{ sent: boolean; reason?: string }> {
  const user = process.env.CLAUDE_EMAIL_ADDRESS;
  const pass = process.env.CLAUDE_EMAIL_PW;
  const to = process.env.BOARD_NOTIFY_TO || 'claude@mike-wolf.com';
  if (!user || !pass) {
    return { sent: false, reason: 'CLAUDE_EMAIL_ADDRESS/CLAUDE_EMAIL_PW not configured (stub mode)' };
  }
  try {
    await sendMail({
      host: process.env.CLAUDE_EMAIL_SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.CLAUDE_EMAIL_SMTP_PORT || 587),
      user,
      pass,
      from: user,
      to,
      subject,
      text,
      fromName: 'SOMA App Template',
    });
    return { sent: true };
  } catch (err) {
    console.error('boardCard: send failed:', err);
    return { sent: false, reason: err instanceof Error ? err.message : 'send failed' };
  }
}
