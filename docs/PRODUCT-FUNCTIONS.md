# The four functions (Mike, 2026-09-30)

Mike's words: the site has these main functions. This page is now the top of the plan. `SPEC.md` and `BUILD-PLAN.md` still hold the detail; where they disagree with this page, this page wins.

1. **Day by day.** Guide a person through the course one lesson a day, and send one email a day with a link to that day's lesson.
2. **Find a lesson for a real situation.** Help a person find the good lessons to practise when they run into something real: a sharp word from a colleague, a bad night, a bill, a fear.
3. **Score each lesson.** A person says how useful each lesson has been for them.
4. **Record use in real life.** A person records when they have used one of the ideas outside the lesson, and what happened.

All four need to know who the person is. So the site needs an account and an auth page.

## The principle above every function (Mike, 2026-09-30)

People expect "if I do this lesson, this should happen." The Workbook's Introduction says that is a mistake: the student does the practice as given and sees what happens, without deciding beforehand what it should produce. This ties to the idea of making no decisions by oneself, and to the kind of day that follows. So every screen, email, prompt and guide reply in this app invites a person to do the practice and notice, and none promises or predicts an outcome. The full rules, Tandem's protocol, the banned-phrase list and ten example exchanges are in `INTRODUCTION-PRINCIPLES.md`. The 50 lessons were audited against it (`expectation-audit-2026-09-30.md`). A linter for the banned phrases is part of the first build. A Course scholar should confirm our reading before launch.

## More functions Mike asked for on 2026-09-30

5. **Do a lesson step by step, interactively.** A guided run: arrive, set down any prediction, practise one step at a time, say what you noticed, then the optional score and "I used this". `LESSON-FLOW-AND-ADAPTIVE-GUIDE.md`.
6. **Voice as well as text, with a choice of voice.** The app can read the lesson and prompts aloud and listen to spoken answers; text is always there, captions are always on, and the student picks the speaker. Browser speech is the free default; recorded audio from the estate's canonical provider is the better option and needs Mike's key. `VOICE-DESIGN.md`.
7. **An AI that learns where the student is.** An optional, conversational start (not a quiz) builds a small profile the student can see, edit and delete; Tandem adapts pace, voice and explanation from it, and never promises results. It says when the Course may not be the right tool right now. `LESSON-FLOW-AND-ADAPTIVE-GUIDE.md`.
8. **Practices implied by the Text, beyond the Workbook.** 18 practices from the Text, Manual and Song of Prayer, on a "Practices" shelf beside the day-by-day sequence and found through the situation finder. Six are written as files in `content/practices/`. `SUPPLEMENTARY-PRACTICES.md`. A scholar reviews them before launch.
9. **Groups.** A student can study with non-AI partners in a group of 2 to 6, and every group always includes at least one AI (Tandem). God has a place in every group, silent and recognized: a marked seat that never has a message and that nobody, human or AI, writes as or for. Each member can hide it from their own view only. `GROUPS-DESIGN.md`.

## What is public and what needs an account

- Anyone can read the lessons and use the situation finder. That is how a stranger decides to stay.
- An account is needed to keep a place in the course, get the daily email, score lessons and record real-life use. The page asks for sign-in at the moment a person tries one of those, and brings them back to where they were.

## 1. Day by day

- A learner starts on day 1 the day they choose to begin. "Today's lesson" is the next lesson after the last one they completed, not a calendar date. Missing a day does not skip a lesson.
- The daily email arrives at a time the learner picks, in their time zone. It carries the lesson's title in our words, one sentence of the idea, and one link to `/lesson/N` that signs them in (a magic link, or the normal link if they are already signed in).
- The email says who it is from (the site, and the AI study partner Tandem is named as an AI), how to change the time, and a one-click stop. It has a plain-text part.
- No streak counts, no guilt lines. If a learner has been away, the email says the lesson is still waiting.
- Mike's approval and the Foundation's answer come before any email goes to a real person. Until then, emails go only to Mike.
- Sending needs an email provider and a scheduled job. The estate already uses Resend for SOMA Auth mail. A key and a sender address are Mike's to provide (see "What only Mike can give").

## 2. Find a lesson for a real situation

- A box: "What is happening?" The learner types a sentence or picks from a short list of common situations (someone was unkind to me, I'm afraid about money, I can't sleep, I'm angry at myself, I feel alone, I made a mistake, I'm waiting for news).
- The answer is two or three lessons from the 50, each with one line on why it fits and a link, plus the one-line practice for that lesson. The guide never says a lesson will fix the situation.
- First version, no model needed: each lesson carries a small set of situation tags in its front matter (written by us), and the finder matches on tags and on plain-word overlap. Later, Tandem can talk it through in the chat, using the same tags as its grounding.
- Learners' own scores (function 3) feed the order: a lesson that helped people in that situation is shown first, with the number of people it is based on. With fewer than five scores it says "not enough scores yet".

## 3. Score each lesson

- After the learner has said what they noticed (never before), and later from the lesson list, they can score the lesson 1 to 5 for "How useful has this been to you so far? Only you can say. A low number is information." They can add one line and change the score any time. It is never called a grade.
- The lesson page shows their own score. It shows the group's average only when at least five people have scored, and never shows who scored what.
- A learner's scores are theirs. Deleting the account deletes them.

## 4. Record use in real life

- A button on the lesson card: "I used this." It opens a small form: what happened (one or two lines, typed or spoken), which situation tag fits (optional), and "What I noticed", free text first, with optional neutral tags (calmer, more stirred up, no change I could see, something else, can't tell yet). There is no "helped" or "didn't help" grade. The form asks "What happened?", never "Did it work?" Saved with the date and hour in the learner's time zone.
- A "My practice" page lists the entries, newest first, with the lesson each belongs to. The learner can edit or delete an entry.
- These entries are private to the learner. Tandem can see today's count when the learner is in the chat, and nothing else without being asked.
- They are also the best data for function 2: which lessons people use in which situations.

## Data (sketch; the migrations come with the build)

`profiles` (display name, time zone, voice, current lesson, email time, email on/off) · `lesson_scores` (user, lesson, score 1–5, note, updated) · `practice_entries` (user, lesson, what happened, situation tag, outcome, local date and hour) · `email_log` (user, lesson, sent time, status) · lesson front matter gains `situations:` tags. Every table has row-level security: a learner reads and writes only their own rows; the group average comes from a view that returns counts and averages only, and only when the count is at least five.

## Build order (replaces the order in BUILD-PLAN.md section 8 from step 4)

- **A. Done and live:** larger type; sign-in page; account menu; the three gate buttons; a working feedback chip.
- **B. Next, no backend needed:** the guided lesson run (text only) and the banned-phrase linter; the situation finder, lesson score and "I used this" on a local data adapter; browser voice (speak and dictate) and the speaker picker; the Practices shelf with the six written practices.
- **C. Backend:** Supabase tables and row-level security, the adapter switch, sign-in registration for this site.
- **D. Day by day:** the learner's place in the course, the scheduled job, the email, the stop link. Emails go to Mike only until he says otherwise.
- **E. The live guide (Tandem),** with onboarding and the profile, after a model key exists.
- **F. Groups,** after E, on live database updates. **G. Recorded voice,** after Mike's key.

## What only Mike can give

- The sign-in redirect registration for `ai-course-miraicles.netlify.app` on the shared SOMA Auth project (now a table in the database, not the old allow-list). The team will find out how it works and do it if the tooling allows; if it needs his account, that is one click.
- An email provider key and a sender address for the daily email. Nothing is sent to anyone but Mike until he approves.
- The runway decision from the Accord (a database, a model key, an hour a week) for phases C to F.
- The ElevenLabs key and a yes to use the shared plan, for recorded voice (phase G).
- A Course scholar's review of the Introduction reading, the practices and the God's-seat wording, before anyone outside is invited.
- The Foundation's answer, before anyone outside is invited.
