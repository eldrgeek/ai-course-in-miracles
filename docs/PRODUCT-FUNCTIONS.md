# The four functions (Mike, 2026-09-30)

Mike's words: the site has these main functions. This page is now the top of the plan. `SPEC.md` and `BUILD-PLAN.md` still hold the detail; where they disagree with this page, this page wins.

1. **Day by day.** Guide a person through the course one lesson a day, and send one email a day with a link to that day's lesson.
2. **Find a lesson for a real situation.** Help a person find the good lessons to practise when they run into something real: a sharp word from a colleague, a bad night, a bill, a fear.
3. **Score each lesson.** A person says how useful each lesson has been for them.
4. **Record use in real life.** A person records when they have used one of the ideas outside the lesson, and what happened.

All four need to know who the person is. So the site needs an account and an auth page.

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

- After a lesson (or later, from the lesson list), the learner scores it 1 to 5 for "how useful has this been to me" and can add one line. They can change the score any time.
- The lesson page shows their own score. It shows the group's average only when at least five people have scored, and never shows who scored what.
- A learner's scores are theirs. Deleting the account deletes them.

## 4. Record use in real life

- A button on the lesson card: "I used this." It opens a small form: what happened (one or two lines), which situation tag fits (optional), how it went (helped a lot, helped a bit, didn't help, not sure). Saved with the date and hour in the learner's time zone.
- A "My practice" page lists the entries, newest first, with the lesson each belongs to. The learner can edit or delete an entry.
- These entries are private to the learner. Tandem can see today's count when the learner is in the chat, and nothing else without being asked.
- They are also the best data for function 2: which lessons people use in which situations.

## Data (sketch; the migrations come with the build)

`profiles` (display name, time zone, voice, current lesson, email time, email on/off) · `lesson_scores` (user, lesson, score 1–5, note, updated) · `practice_entries` (user, lesson, what happened, situation tag, outcome, local date and hour) · `email_log` (user, lesson, sent time, status) · lesson front matter gains `situations:` tags. Every table has row-level security: a learner reads and writes only their own rows; the group average comes from a view that returns counts and averages only, and only when the count is at least five.

## Build order (replaces the order in BUILD-PLAN.md section 8 from step 4)

- **A. Now (no backend needed):** larger type; the account entry points and a proper sign-in page on the shared SOMA Auth client; a small data layer with a local adapter, so functions 2, 3 and 4 can be tried in the preview before any database exists.
- **B. Functions 2, 3 and 4 in the app,** on the local adapter: situation finder, lesson score, "I used this" and "My practice".
- **C. Backend:** Supabase tables and row-level security, the adapter switch, the sign-in redirect registration for this site.
- **D. Day by day:** the learner's place in the course, the scheduled job, the email, the stop link. Emails go to Mike only until he says otherwise.
- **E. The live guide (Tandem):** the step 7 work, after a model key exists.

## What only Mike can give

- The sign-in redirect registration for `ai-course-miraicles.netlify.app` on the shared SOMA Auth project (now a table in the database, not the old allow-list). The team will find out how it works and do it if the tooling allows; if it needs his account, that is one click.
- An email provider key and a sender address for the daily email. Nothing is sent to anyone but Mike until he approves.
- The runway decision from the Accord (a database, a model key, an hour a week) for steps C to E.
- The Foundation's answer, before anyone outside is invited.
