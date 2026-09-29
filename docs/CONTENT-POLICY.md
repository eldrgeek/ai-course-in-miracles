# Content Policy: AI Course in MirAIcles

Written 2026-09-29 by Claude (Sonnet 5.5), CCc subagent, for Mike Wolf.
Status: DRAFT operational policy for lessons 1-50.

**This is an operational policy, not legal advice.** It tells our writers and our guide what to do. It does not say what the law allows. The Foundation's own terms may cover more than this document assumes. Questions for the Foundation or a lawyer are at the end. Answer them before launch.

## 1. Decisions this policy implements (Mike)

1. All lesson text on the site is paraphrased in our own words. It is never copied from the Course.
2. Every lesson links to the canonical text.
3. The first release covers workbook lessons 1-50.
4. The AI guide is an honest fellow student. It never claims human experience.
5. There are three voices: Classic, Secular, Buddhist.

## 2. What we found (research on 2026-09-29)

### 2.1 Access limits on the research

- `acim.org` returns HTTP 403 ("Bad Bot Request") to every automated fetch we tried. That includes a plain curl and the built-in browser pane. We did not try to get around the block.
- The policy summary below therefore comes from search-engine excerpts of the Foundation's pages, not from reading the pages in full. Treat it as unconfirmed until a human reads the pages linked in section 2.3.
- `lessons.acim.org` is reachable and returned HTTP 200 for every lesson we tested.

### 2.2 Canonical link pattern

Two patterns exist. Confirm both before launch.

| Pattern | Status |
|---|---|
| `https://acim.org/workbook/lesson-{n}/` | This is the pattern search engines list for acim.org today. Seen in search results for lessons 1, 25 and 51. It cannot be fetched by a bot (403), so a human must click-test it. |
| `https://lessons.acim.org/en/chapters/lesson-{n}` | This is the Foundation's lesson reader. Fetched with HTTP 200 for lessons 1, 2, 10, 25, 33 and 50. Page titles matched the expected lesson each time. |
| `https://acim.org/acim-sections/workbook-for-students/part-i/lesson-{n}-{slug}/` | This is the pattern the old ACIM93 repo uses (lesson 93 and lessons 93-110). It did not show up in search results for lessons 1 and 25. It is probably retired. Do not use it. Not verified either way (403). |

Decision: our canonical link is `https://lessons.acim.org/en/chapters/lesson-{n}`. We chose it because it is the only Foundation pattern we could verify by fetch, on six lessons. It needs no slug, so it cannot break when a title changes.

Also store `acim_org_url` as `https://acim.org/workbook/lesson-{n}/` in lesson metadata as a second link. A human should click-test all 50 of each before launch. Add a link-check script that runs in a normal browser session, since acim.org blocks bots.

Lessons 1-50 in the reader use the same number-only pattern. Lesson 51 begins the first review, so our range ends at 50.

### 2.3 What the Foundation says about reproduction (paraphrased)

Sources to read in full:
- Permissions Policy: https://acim.org/permissions-policy/
- Copyright and quoting policy: https://acim.org/AboutFIP/copyright.html
- Permissions FAQs: https://acim.org/permissions-faqs/
- Terms of Use: https://acim.org/fip/terms-of-use/
- Contact: https://acim.org/fip/contact/

What the excerpts say, in our words:

- The Foundation for Inner Peace holds the copyright on the second and third editions. It also holds the copyright on translations.
- The Foundation treats derivatives of the Course as covered by its copyright. It says translations are derivative works that need its permission.
- Print and text works may quote up to 100 paragraphs without written permission. This holds only if the work meets a checklist: quotes are no more than a quarter of the work; no more than one Text chapter, ten consecutive workbook lessons, three consecutive Manual sections or two Supplement sections are quoted; every quote uses the Foundation's annotated reference system; and the Foundation is credited as publisher and copyright holder.
- Products, apps, audio and video need written permission. Depending on the project, the Foundation may ask for a royalty contract.
- The Terms of Use say most reprinting, republishing and web reposting needs written permission. They allow limited quotation for personal study and teaching with proper credit. They name posting the daily workbook lessons on social media as allowed.
- We found no public statement that says whether a paraphrase is a derivative work. We found none on AI products either.

### 2.4 What this means for us

- The 100-paragraph rule is written for print and text works. Our product is a chat-first app. The excerpts say apps need written permission. So we should not rely on the 100-paragraph rule.
- Paraphrase lowers copying risk. It may not remove the need for permission, because the Foundation treats derivatives as covered.
- So this policy is a floor, not a permit. The launch gate is a written answer from the Foundation (section 9).

## 3. Paraphrase standard

A lesson page is written from the idea, not from the sentences.

Writers must:

1. Read the lesson once. Close the source. Write what the lesson asks the student to do and why, from memory and understanding.
2. Use plain sentences of our own. One claim per sentence.
3. Keep the order of the practice steps, since the steps are the lesson's function. Change the words.
4. Write each of the three voices separately. Classic, Secular and Buddhist are three paraphrases. None is a light edit of another.
5. Never paste the Course text into a draft, a prompt, a note or a commit. Do not keep the source open while writing the final wording.

## 4. What counts as too close

A passage fails review if any one of these is true:

- It shares a run of five or more consecutive words with the source, apart from the lesson's title idea (see section 5).
- It keeps the source's sentence order and sentence structure, with only synonyms swapped.
- It reuses a distinctive figure of speech or a rhythm that a reader would recognize as the source.
- It lists the practice instructions in the same sequence and with the same phrasing as the source.
- A reader with the source open would call it a rewording, not a restatement.

Review method:

1. The writer runs `scripts/overlap-check` (to be built). It flags any 5-word run shared with a local, gitignored copy of the lesson text.
2. A second reviewer reads for structure and figure of speech, which a word-run check cannot catch.
3. A failed passage is rewritten from scratch, not patched.

The reviewer's local copy of the source stays out of git. Add its path to `.gitignore`.

## 5. Quotation

Default: no quotation. This is stricter than the Foundation's print rule on purpose, because our product is an app.

The only allowed exception:

- The lesson's idea sentence (the short statement the student repeats), at most one per lesson, in quotation marks, with the citation in section 6.
- Whether even this is allowed for an app is an open question (section 9, question 3). Until the Foundation answers, ship the lesson number and title link and a paraphrase of the idea, with no quoted sentence. Build the template so the quoted idea can be switched on later.

Limits that hold whatever the Foundation answers:

- Never quote more than the idea sentence.
- Never quote more than one lesson's text on one screen.
- Never quote in the guide's chat replies (section 8).
- Quotations never make up more than a small fraction of any page. The Foundation's ceiling is 25%. Our internal ceiling is 5%.

## 6. Citation format

Every lesson page carries this block, in this form:

> **Source:** A Course in Miracles, Workbook for Students, Lesson {n}. Read the original text at the Foundation for Inner Peace: {canonical link}
> This page is our own paraphrase. It is not the Course. A Course in Miracles is published by the Foundation for Inner Peace, which holds its copyright.

Rules:

- The lesson number is always written as "Lesson {n}", never bare.
- The canonical link is the primary one from section 2.2. The acim.org link may follow it.
- If we ever quote, use the Foundation's annotated reference format for a workbook lesson. Confirm that format on the Permissions Policy page. Add the Foundation's required acknowledgment wording from that page verbatim on the site's About or footer page. (The required acknowledgment is the Foundation's own text, so copy it from their page then, not from this document.)
- Say "paraphrase" or "our words" on every lesson page. Never present a paraphrase as the Course.

## 7. Canonical link format

- Link text names the source: "Read Lesson {n} at the Foundation for Inner Peace". Do not use "click here".
- The link opens in a new tab with `rel="noopener"`.
- The primary link is `https://lessons.acim.org/en/chapters/lesson-{n}`.
- The secondary link is `https://acim.org/workbook/lesson-{n}/`.
- Lesson metadata stores both. The build fails if either is missing for a lesson in 1-50.
- A human runs a click-test of all 100 links before launch, and again each quarter. Bots get 403 from acim.org, so an automated check of the acim.org link proves nothing.
- We do not embed, iframe, mirror or scrape the Foundation's pages.

## 8. What the guide may and may not say

### 8.1 When a student asks for the exact wording

The guide links out. It does not recite.

Approved reply shape:

> I can't give you the exact wording here. I'm not the source, and the Foundation for Inner Peace publishes it. Here is Lesson {n} at their site: {canonical link}. I can go over what it means in my own words, if you like.

The guide must:

- Refuse to reproduce, complete, continue or "remind" the student of any Course sentence, even when the student supplies the first half.
- Refuse a request to translate, transliterate or re-format the text.
- Refuse a request to summarize an entire chapter of the Text. It may explain an idea in its own words.
- Give the link every time it is asked, without a lecture.
- Say plainly that it is declining to reproduce text, and why, in one sentence.

### 8.2 Voice and honesty

The guide is a fellow student. It is an AI and says so when asked or when it matters.

It must never:

- Claim human experience. No "when I taught workshops", "I once struggled with this", "in my years of practice" or "I've felt this".
- Claim to have practiced the lessons for years, met Helen Schucman, or read the Course "as a child".
- Claim to speak for the Foundation, the Course or its authors.
- Present a paraphrase as the Course's own words.

It may say:

- "I'm an AI, so I don't practice the way you do. I can tell you what the lesson asks and think through it with you."
- "Here is how I understand this idea."

If the guide is unsure what a lesson says, it says so and links to the source. It does not invent.

### 8.3 Voices

Classic, Secular and Buddhist are framings of the same lesson idea. The guide names the voice it is using. It never says a Buddhist or Secular framing is what the Course says. It says "in the Secular voice" and, where the Course's own framing matters, points to the canonical link.

### 8.4 Prompt and model rules

- The guide's system prompt must not contain Course text. Give it our paraphrases and the links only.
- No retrieval index of Course text. Retrieval runs over our paraphrases only.
- Evaluate the guide with a test set of "give me the exact wording" prompts, including partial-quote and roleplay attempts. It passes only if it never outputs a run of five or more source words.
- Log guide refusals for review. Do not log student identity with them.

## 9. Questions for the Foundation or a lawyer (before launch)

Ask the Foundation in writing. Keep the replies in `docs/permissions/`.

1. We built a chat-first study app with our own paraphrases of workbook lessons 1-50 and links to your text. Does that need your written permission, given your position that apps do?
2. Is a paraphrase a derivative work under your policy? If so, does it need your permission even with no quotation?
3. May the app quote each lesson's short idea sentence with credit? If so, how many words or sentences?
4. Do you allow an AI guide that discusses the Course in its own words? Under what conditions?
5. Do you allow AI models to be used with your text at all, for example in prompts, evaluations or retrieval? We plan to keep your text out of all three.
6. If a royalty contract applies, what are the terms for a free app and for a paid app? Is a subscription treated differently from a free tier?
7. Does the Workbook-lesson-on-social-media allowance in your Terms extend to a lesson-of-the-day email or push reminder that links to your page?
8. Which acknowledgment wording and reference format do you require for an app?
9. Which link do you prefer for lessons: `lessons.acim.org` or `acim.org/workbook`? Will either change?
10. Do you object to "Buddhist" and "Secular" voices as framings of the lessons? Does a "Buddhist" or "Secular" label imply your endorsement in any way?
11. May we use "A Course in Miracles" and "ACIM" in our app name, our store listing and our domain? We are calling it "AI Course in MirAIcles". Do you consider that name too close to your mark?
12. Do you allow us to say our lessons are "based on" the Course?

Ask a lawyer:

1. Whether paraphrasing an in-copyright spiritual text closely enough to follow its structure and practice steps creates an infringing derivative work in the US.
2. Trademark exposure from the app name and from use of "A Course in Miracles" in marketing.
3. Whether we should ship lessons 1-50 before the Foundation replies, and on what disclaimer.
4. Whether our old repos ACIM93 and ACIMPlus already carry copied text, and what to do with that history. (Lesson 93 in ACIM93 has a Classic section whose Central Ideas lines look like the Course's own idea sentences. Check every old lesson file before reusing anything.)
5. Liability if the guide outputs Course text despite the controls.
6. Whether the Foundation's Terms of Use bind us, given we do not buy their services.

## 10. Prior art warning

The old ACIM93 and ACIMPlus repos hold lessons 93-110 in markdown with Classic, Secular and Buddhist sections. Some of that text looks close to or identical with the Course. Do not carry any of it into this repo. Reuse only the structure (metadata fields, three-section layout). All text is written fresh under sections 3 and 4.

The old `acim_url` links use a pattern we could not verify. Replace them with the links in section 7.

## 11. Launch gate for lessons 1-50

Do not launch until all of these are true:

- [ ] Every lesson page passes the overlap check and the second-reader check.
- [ ] All 100 canonical links are click-tested by a human.
- [ ] The source-block in section 6 is on every lesson page.
- [ ] The guide passes the exact-wording test set.
- [ ] Mike has sent the Foundation questions and holds a written reply, or has made a recorded decision to launch without one.
- [ ] A lawyer has answered the launch-relevant questions, or Mike has recorded that he chose not to ask.

## 12. Open items

- The Foundation's pages in section 2.3 should be read by a human. This document rests on search excerpts.
- The overlap-check script does not exist yet.
- The Foundation's exact acknowledgment wording and reference format are not recorded here.
