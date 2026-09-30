# Groups design: study with people, always with an AI, and God recognized

Written 2026-09-30 by Claude (Sonnet 5.5, CCc subagent) for Mike Wolf. Status: DRAFT. Nothing here is built, published, pushed or sent.

Mike's instruction, verbatim: "Student should be able to have non-AI partners and work in groups--always at least one AI is in every group. And also God is there--but does not speak, but just is recognized."

This page overrides `SPEC.md` section 14, which excluded self-service groups and more than one group per student. It also proposes six members where section 10 said eight. On groups, this page wins.

## 0. What the estate already has

- **Accord chat floor.** A listener runs on Mike's Mac every 30 seconds and answers a signed-in person within about a minute. It has a cap of 20 answers per room per day. The room lives in Proof on the VPS, and the owner credentials are Mike's.
- **Seed Door.** It lets a neighbor community's AI post in one room once a person admits it. It is built for outside AIs, not for a student chat.
- **SOMA Rooms.** `_estate/LEAD.md` lists it as parked until a named event. The line gives no reason and does not name the event. Rooms M1a to M1c shipped on 08-29 and 08-30 against LiveKit, which is live audio and video. My reading is that Rooms needs everyone present at once, and the course is asynchronous.
- **PlayMaker JoinPlay.** It is held (bead pm-zc8) until Mike and Eric settle one promise: a guest's conversation is one the owner cannot read. Our promise about private material should use the same wording.
- **Supabase realtime.** `soma-app-template` and PlayMaker subscribe with `postgres_changes`, and row-level security decides who receives a row.

## 1. The group model

### 1.1 What a group is

- A group is 2 to 6 humans plus one AI seat, filled by Tandem. Tandem is labeled AI on every message.
- Studying alone is a group of one human plus Tandem. This solo space is created at first sign-in.
- A solo space cannot be opened to others. Inviting someone creates a new group with an empty thread. Otherwise an invitation would expose everything the student already told Tandem alone.
- A student can be in the solo space and up to three groups.
- Six humans is the limit. A round of six short lines is one reading, and each Tandem reply carries the whole thread. Larger groups cost more and leave quiet people unheard.

### 1.2 Roles

- **Owner.** Made the group. Invites, removes, sets the group voice, moves the lesson on, hands over ownership, deletes the group.
- **Member.** A friend, spouse, teacher or circle member. A teacher who is not the owner has no extra powers or visibility.
- **The God seat.** A mark in the roster. It is not a role. Section 3 covers it.

### 1.3 Invitations

- An owner invites by link or by email. There is no directory, no search and no public group.
- A link holds a random 128-bit token. It is single use, expires in 7 days and can be revoked. The database keeps only its hash.
- An email invitation is tied to that address. The person must sign in with it.
- The invitation page shows the group name, the owner's name, the member count and the consent line (2.5), but no member names. It sends `noindex` and `no-referrer`, and join attempts are rate limited.
- No invitation goes outside Mike's household until the gates in `PRODUCT-FUNCTIONS.md` clear. Until then it goes only to Mike.

### 1.4 Joining and leaving

- A new person signs in, reads the consent line and taps Join. Joining without that tap is impossible.
- A member can leave with one tap. They then lose the thread.
- A leaving member chooses to delete their messages or keep them as "a former member". The default keeps them, because deleting can make the thread unreadable.

### 1.5 Shared and private

- **Shared:** today's group lesson, the thread, the roster, the consent line, the God seat, and any item a member shares.
- **Private to each student:** their place in the course, scores, practice entries, notes and solo thread.
- A student can tap "Share with group" on one entry. It copies that item into the thread under their name. They can delete the copy. The original stays private.
- The group's current lesson never changes a member's own place.
- Each member sees the lesson card and the God seat in their own voice. Tandem's shared messages use the group voice, which the owner sets.

## 2. What Tandem does in a group

### 2.1 The job

Tandem is a facilitator and a fellow student. It is an AI and says so, and the honesty rules in `VOICE-AND-ORIGIN.md` section 3.3 apply.

- **It keeps the pace.** It proposes moving on. It locks nothing and uses no timers. Any member can say "not yet".
- **It makes room.** After the lesson it asks "What did you notice?" and invites members in turn, in a rotating order.
- **Passing is speaking.** Every member has a Pass button that counts as a turn.
- **It nudges once.** It invites a quiet member one time. The thread shows "3 of 5 have added a line", with no names.

### 2.2 What it never does

- It never ranks, compares or praises one member over another.
- It never repeats or hints at a member's private entries to another. The group turn has no access to them (4.3).
- It never applauds a view to please (`VOICE-AND-ORIGIN.md`, rule 9).

### 2.3 The no-expectation protocol

`docs/INTRODUCTION-PRINCIPLES.md` did not exist when I wrote this. I state only Mike's intent: people do the practice and see what happens, and do not decide in advance what it should produce. That page wins once it lands.

- The round question is "What did you notice?" It is never "Did it work?"
- "Nothing" and "I forgot" are full answers, and Tandem does not comment on effort.

### 2.4 Distress and handing over to people

- Tandem is not a therapist and says so once.
- On signs of crisis, it answers that member briefly and kindly. It gives one pointer to a person and a crisis line, and offers a private follow-up in the solo space.
- It does not discuss the member with the group or ask others to act.
- It notifies the owner or a person the member names only if the member says yes.
- The trade-off: Tandem does not automatically report a person in distress to Mike. That would break the promise that no human reads a student's words. If danger is immediate, it gives the emergency number and can do no more. Someone who knows regional crisis resources must review this wording before launch.
- When a member wants a human, Tandem steps back and says so.

### 2.5 The consent line

Every member sees this at invitation, at joining, pinned in the group, and again whenever it changes.

> This group includes an AI. Tandem is an AI study partner. It can read this group's messages and today's lesson. It cannot read anyone's private scores, practice entries, notes or one-to-one chats, and it cannot tell one member what another kept private. It cannot remove anyone. It can be wrong. It is not a therapist. The AI seat cannot be taken out of a group.

### 2.6 One AI, and it cannot be removed

- A v1 group has exactly one AI, Tandem.
- No control removes, replaces or mutes the AI seat for the group. The owner can delete the whole group.
- A member can choose "Only when I ask" for their own view. Tandem still facilitates for the rest.
- A second AI is later. It must follow these rules and appear in the consent line. A member's own outside AI would join by the Seed Door pattern.

## 3. God's place in the group

### 3.1 The design

- Every group has one mark in its roster: a line and an empty seat.
- It is present in every group and every voice.
- It has no account and no author id. A database constraint allows only `human` and `ai` as message authors, so a message from it cannot exist.
- No person and no AI writes as it. Tandem never speaks for it and never says what God wants, says or thinks.
- Each viewer's app draws the mark. It is not a stored message, so views can differ.

### 3.2 Wording

I keep Mike's word "God" in all three voices so God is recognized in every voice. Each line leaves the meaning to the reader.

**Classic**
- A. "God is here. God does not speak in this chat."
- B. "One seat is God's, and it stays silent."

Recommend A. It is plain and states both facts. B needs the empty-seat picture beside it.

**Secular**
- A. "An open seat, for whatever each of us means by God, or for nothing. It does not speak."
- B. "The silent seat. Whatever you hold as bigger than us, or nothing at all. Nobody speaks for it."

Recommend A. It names God as Mike asked and lets each person keep their own meaning, including none. The trade-off: `SPEC.md` says the Secular voice has no religious words. A is the only place the word appears, and a member can turn it down. Choose B if Mike wants that voice wordless.

**Buddhist**
- A. "God, or what your practice points to beyond words. This seat is silent."
- B. "The empty seat. Nothing is said for it."

Recommend A. It keeps Mike's word and offers a Buddhist member their own reference. B suits a non-theist best but drops the word.

### 3.3 Recognition at the start

- Each session opens with the seat line in the member's voice.
- Tandem's first message does not mention God, so the AI does not open on God's behalf.
- A "Begin in quiet" button dims the composer until the member taps to continue. It has no timer, following `SPEC.md` section 14.

### 3.4 Turning it down

- Each member picks "Show the seat", "Show only the mark" or "Hide it from my view".
- The setting changes only that member's screen and announces nothing.
- The seat stays in the group. The owner cannot remove or edit it.

### 3.5 Guard rails

- Nothing in the interface implies that God endorses, ranks, rates or answers. The seat has no reactions, no input and no counters.
- Tandem never claims to channel, relay or interpret God. Asked "What would God say?", it says it cannot speak for God and offers a question or a moment of quiet.
- If a member claims to speak for God, Tandem neither confirms nor refutes. It asks what the person noticed.

### 3.6 Risks and controls

| Risk | Control |
|---|---|
| Spiritual bypass ("God's will, so I need not act") | Tandem asks what the member noticed and what they can do. It never agrees that God wants something. |
| The AI treated as an oracle | AI label on every message. Tandem says it can be wrong and never tells a member what the Course says they should do. |
| Someone in crisis reads silence as abandonment | The wording says "in this chat". Section 2.4 applies. |
| A member uses the seat to pressure others | Nobody can write for it. The report route in 5.1 exists. |
| A non-religious member feels a belief imposed | The per-member setting, and open wording in Secular. |
| A religious member feels it is trivialized | No decoration and no jokes near the seat. |

## 4. Technology

### 4.1 Options

- **A. Accord chat floor.** Its listener depends on Mike's Mac, answers in about a minute and has no per-student meter. It cannot keep some rows private inside one room, and its identity is not the SOMA Auth account.
- **B. Supabase realtime, in this app's own project.** Row-level security separates shared from private rows. It reuses sign-in, metering and the model call of solo Tandem. It has no Mac dependency.
- **C. A live room** (the LiveKit path of SOMA Rooms). It needs everyone at once.

### 4.2 Recommendation

Build on B. Keep A as an optional later document for the "what did we notice" round, as `SPEC.md` section 10 imagined.

Effort is 10 to 12 builder-sessions across the seven stages in section 6. Stages 1 to 3 need no model key. Mike must provide the app's own Supabase project and a model key (`SPEC.md` decision 4), and a report contact (decision 4 below).

### 4.3 How a group's chat reaches Tandem

1. A member's app inserts a row into `group_messages`. Row-level security admits only members.
2. A Netlify background function, `group-turn`, runs. Fixed rules decide if Tandem speaks. It speaks when addressed by name, when it asks the round question, when it nudges once, when a member is in distress, and when a round ends.
3. The prompt's only data source is a view, `group_context(group_id)`. It returns the lesson paraphrase, the thread and shared items. The function's database role has no grant on private tables.
4. The function calls the model, inserts the reply with author kind `ai`, and records the cost. Realtime delivers it.

Acceptance check: write a private practice entry containing a unique marker word, run a group turn, and confirm the marker never appears in the prompt or any reply.

### 4.4 Cost and metering

- A group reply costs about 1.5 times a solo reply, because the context is longer. That is an estimate, and stage 4 must measure it.
- Expected volume is 10 to 20 replies per group per day. The cap is 30.
- Each reply's cost is split equally among active members and charged to each one's own 5 USD monthly cap. Solo and group use share one cap, so 20 students still cost at most 100 USD a month.
- If a member is capped, their share falls to the others. If all are capped, Tandem stops and people can still talk.

## 5. Safety and moderation

### 5.1 Reporting

- Every message and roster line has a Report control.
- A report goes to the platform host, not the owner, because the owner may be the problem. In v1 the host is Mike or a person he names.
- Nobody in the group is told.

### 5.2 Removing

- The owner or the host can remove a member, who keeps private material and loses the thread.
- Nobody can remove Tandem or the seat.

### 5.3 Harassment

- Tandem names the behavior once, calmly, and asks for it to stop.
- On a second incident it files a report with the message ids. The report is a flag. Tandem cannot remove anyone.

### 5.4 Minors

- v1 is adults only. A person states they are 18 or over at sign-up. That is a statement, not a check.
- If a member says they are under 18, Tandem files a report and the host suspends the account.

### 5.5 Retention

- The thread is kept while the group exists, and deleted 30 days after the last human leaves or the owner deletes the group.
- Closed reports are kept 90 days.
- The model provider's data terms are still an open item (`SPEC.md` decision 4).

### 5.6 What an owner can and cannot see

- The owner can see the roster, join dates, the thread, shared items and pending invitations.
- The owner cannot see any member's scores, practice entries, notes or solo thread, any report, or when a member last opened the app. No counts or streaks exist, because they create pressure.
- The host reads a thread only through a report, never for research.

## 6. Staged build plan

| Stage | Build | Observable acceptance check |
|---|---|---|
| 1. Data and rules | Group, member, message, invite and preference tables; row-level security; `group_context` view; author-kind constraint. | A SQL test as members A and B and an outsider: B reads the thread but not A's private rows, the outsider reads nothing, and an insert with author kind `god` is refused. |
| 2. Solo space and thread | Solo group at sign-in; realtime thread UI. | Two browsers in one group show each other's messages within 2 seconds. A solo space refuses an invitation. |
| 3. Invitations and join | Link and email invites, join page, consent gate, leave. | An expired link, a reused link and a wrong-address email each fail. Joining needs the consent tap. The page has `noindex`. |
| 4. Tandem in the group | `group-turn`, speak rules, meter, daily cap. | The private-marker test passes. No 31st reply in a day. Cost rows in `usage_events` are split among members. |
| 5. The seat | Seat line per voice, "Begin in quiet", three settings. | Each voice shows its chosen line. Hiding the seat for A changes nothing for B. No code path creates an author for the seat. |
| 6. Safety | Report, remove, delete, retention job, harassment and distress handling. | A report reaches the host, not the owner. A removed member reads no new messages. A scripted distress message gets one pointer and no notice to others. |
| 7. Rounds and pace | Round question, rotating order, Pass, "3 of 5", move-on proposal. | In a six-person test each member is invited once, Pass counts as a turn, and no message names who is quiet. |

The honesty tests in `BUILD-PLAN.md` section 5 must pass before any outside invitation.

## 7. Decisions for Mike

**1. Allow groups in v1: up to 6 humans plus Tandem, up to 3 groups per student, made by students.**
Recommendation: yes. This overrides `SPEC.md` section 14. Only the first 20 students are invited.

**2. Approve the God seat as designed, and choose its wording.**
Recommendation: yes to the design (a silent mark, never an author, per-member visibility). Use Classic A, Secular A and Buddhist A. Change any line you dislike.

**3. Build groups on Supabase realtime in the app's own project, not on the Accord.**
Recommendation: yes. It needs the Supabase project and model key from `SPEC.md` decision 4.

**4. Name who receives reports.**
Recommendation: you, plus one named second human who can answer within a day. Someone who knows crisis resources reviews section 2.4 before launch.

**5. Approve the retention rules and the adults-only, self-stated age check.**
Recommendation: yes. The thread is kept while the group exists and deleted 30 days after it ends.
