# Voice design: speaking, listening, and choosing a voice

Written 2026-09-30 by Claude for Mike Wolf. Status: stages 1 and 2 built (2026-10-23, B2). Stages 3 to 5 are not built.

**What B2 built.** Browser speech through `voiceManager.speak()` (one sentence per utterance, the current sentence highlighted by `SpokenText`); Listen and Voice settings on the lesson card and in the guided run; with "Read guided lessons aloud" on, each run screen is read after the student presses to open it; the speaker picker with "Hear it" samples, speed and Mute in `VoiceSettings.tsx`; the dictation mic with its own consent step on the composer and on the run's prediction and notice boxes (`DictationButton.tsx`); barge-in on Escape, typing and leaving the page (`VoiceRuntime.tsx`). Choices live in `localStorage` (`acim-speech-prefs`) until the profile table exists; copying them to the profile at sign-in waits on phase D. Not built from stage 1 and 2: the first-session invitation from the guide (the guide is not live yet). On screens 480px wide or less the composer has no mic, because the phone keyboard has one and a second would squeeze the thread; the run's text boxes keep theirs. `e2e/voice.spec.ts` covers the acceptance checks below against a recording fake of the speech engine.

Mike's instruction: "Provide for voice as well as text prompts. Let people choose voice." Both readings are wanted.

- **Voice as audio.** The app speaks the lesson and the guide's prompts, and listens to the student's spoken answers. Text stays beside it.
- **Choice of speaker.** The student picks which voice speaks: warm or plain, male, female or neutral.

Keep two ideas apart. The three **teaching voices** (Classic, Secular, Buddhist) are wording styles. The **speaker** is the sound. Any wording can be read by any speaker. The existing `profiles.voice` and `lessonVoice.ts` are the wording. The speaker gets new fields.

**Scope change.** `SPEC.md` lists "Audio, text-to-speech and voice conversation" as out of v1. Mike's instruction reverses that, and `PRODUCT-FUNCTIONS.md` says it wins. Strike that line when stage 1 lands.

## What already exists

- **`src/lib/voiceManager.ts` and `usePlaybackState.ts`** are in this repo, from SOMA-APP-STANDARD §11. They allow one playing clip at a time and give each play control four states: idle, pending, playing, error. Nothing imports them yet. They only handle audio files, so they need a browser-speech source added.
- **PlayMaker Stage Read** (`playmaker/STAGE-READ.md`) already makes good speech. A Netlify function calls ElevenLabs, the browser starts line 1 while later lines are made, and an IndexedDB cache (`src/lib/audioCache.ts`) is keyed by a hash that includes the voice and settings. Reuse this shape.
- **PlayMaker `src/lib/browserSpeech.ts`** wraps browser speech synthesis and recognition. Copy it. SOMA doctrine backs this: a human speaks, an AI writes, a human reads.
- **ElevenLabs is the estate's one canonical speech provider.** The account is the Creator plan, about 194,000 characters a month, shared with PlayMaker.
- **ElevenLabs Convai** is the estate's live two-way voice agent, with barge-in handled on the server. It runs its own language model, so it would bypass this app's honesty rules and paraphrase-only grounding (`SPEC.md` §7, §8). It is not for v1.

## 1. The recommended stack

### Speaking

**Tier A: browser speech (free, the default).** The browser's `speechSynthesis` needs no key. Quality depends on the device: good on iPhone, Mac and Android, sometimes robotic elsewhere. It handles everything, including live guide replies, because it costs nothing per character.

**Tier B: ElevenLabs recorded audio (better sound, needs a key).** A server function turns text into an mp3. The key stays on the server.

**Where each is used.** Tier B covers only text that repeats for every student: lesson readings in each wording, practice steps, and fixed guide lines. Tier A covers whatever the guide writes fresh in chat. The reason is cost.

**Cost.** One lesson reading in one wording is about 250 words, roughly 1,400 characters.

- One lesson, one wording, one speaker: about 1,400 characters, under 1 percent of the monthly plan.
- All 50 lessons, one wording, one speaker: about 70,000 characters, about a third of a month.
- Three wordings and three speakers: about 630,000. Do not pre-make this. Make each clip the first time someone asks, then keep it.

I have not checked today's plan price, so there is no dollar figure. The estate pays a flat fee, so the limit is quota.

**Twenty students.** A cached clip costs the same for 1 or 20 listeners. Voicing every guide reply with Tier B would. Ten replies a day at about 450 characters is 4,500 characters a day. Twenty students over 50 days is about 4.5 million characters, over 20 times the plan. So live replies use Tier A. A capped "hear this reply in the better voice" button is a later option.

**Caching.** The key is a hash of lesson number, teaching voice, speaker id, exact text and settings version. The first request makes the clip and stores the mp3 in shared storage (a Supabase Storage bucket or Netlify Blobs). Later requests get the stored file. The browser also keeps a copy in IndexedDB. Editing the lesson changes the hash, so a new clip is made and a nightly sweep removes old ones. The function sends only our paraphrase, never Course wording.

**What needs Mike.** Only Tier B. The ElevenLabs key already exists and works in PlayMaker. This app needs it as a server-only Netlify variable, and Mike must say this app may draw on the shared plan. Stages 1 and 2 need neither.

### Listening

**Primary: browser `SpeechRecognition`.** It needs no key. The words appear in the composer, the student edits them, and nothing goes to the guide until the student presses send. Chrome and Edge send audio to the browser maker to be transcribed. Safari uses Apple's service.

**Fallback: keyboard dictation.** Where recognition is missing, the mic button is hidden and one line shows: "Your phone keyboard has a microphone key. Tap it to dictate."

| Browser | Speaking | Listening |
|---|---|---|
| Chrome, Edge | Tier A and B | Mic button works |
| Safari, Mac | Tier A and B | Mic button works |
| Safari, iPhone | Tier A and B. Sound starts only after a tap, so the first reading begins with a Play tap. | Mic works on recent iOS but is less reliable. Keyboard dictation is offered beside it. |
| Firefox | Tier A and B | No recognition. Mic hidden, fallback line shown. |

## 2. The speaker picker

**Hearing and choosing.** In Settings, and once in the first session, the guide asks: "Would you like me to read the lessons aloud? If so, pick a voice." Each speaker is a row with a name, one plain description and a "Hear it" button. It speaks one fixed sample ("This is a lesson about looking at ordinary things, one at a time."). Only one sample plays at a time. A radio button picks the speaker. The default is read-aloud off, so no one is surprised by sound.

**Changing.** The same list opens from a speaker icon on the lesson card or from "use a different voice" in chat. It applies from the next thing spoken.

**Stored.** On the profile: `read_aloud`, `speaker_id`, `speech_rate` (0.8 to 1.3), `mic_enabled`, `chime_enabled`. Before sign-in they live in `localStorage` beside `acim-lesson-voice`, and are copied to the profile at sign-in. 

**Candidate speakers.** These are working labels.

- **Plain, steady, neutral.** Even, little colour. Suits Secular. The default.
- **Warm, low, unhurried (female).** A friend reading at a bedside. Suits Classic.
- **Warm, low, unhurried (male).** The same manner, male.
- **Bright and clear (female).** Lighter and quicker.
- **Calm and light (male).** Gentle, without weight. Suits Buddhist.
- **This device's own voice.** Tier A. Always listed, always works.

Use ElevenLabs premade voices in v1. The roster is in `api-keys-reference.md` (for example Rachel, Matilda and Dorothy; Adam, Daniel and George).

**Consent and licensing.**

- **Premade voices.** Confirm that the current plan's commercial terms cover a course for invited students and later paying ones.
- **A cloned or designed voice of a real person.** Not in v1. SOMA-APP-STANDARD says consent attaches to the human and needs written consent, limits and revocation. The estate has a voice-talent release process. A named person could be offered later only through it.
- **Speakers are descriptions, not people.** The guide is an AI and says so, so no speaker gets a human name.
- **The Foundation.** Add one question to `CONTENT-POLICY.md` §9: does audio of our paraphrase need its own answer? Audio never carries Course wording.

## 3. Rules that never bend

- **One thing speaks at a time.** All sound goes through `voiceManager`: lesson reader, guide prompts, chime, samples, and later any group member's audio. A new clip stops the current one first. The play control changes state the moment it is pressed.
- **Guide and reader do not overlap.** A guide reply that arrives during a reading appears as text at once and is spoken after the reading, or when tapped.
- **Group members** are never auto-played. Their messages are text with a play button.
- **Barge-in.** Pressing Stop, pressing the mic, typing, or pressing Escape stops speech within a second, with no confirmation and no error. The app does not speak while the mic is open, so it cannot hear itself.
- **Captions always on.** Everything spoken is also text, and the current sentence is highlighted. There is no setting to hide it.
- **Text always available.** Every action works by typing and clicking. No voice-only path, content or reward.
- **Nothing starts by itself.** Nothing speaks on page load.

## 4. Voice in the guided lesson run

`docs/LESSON-FLOW-AND-ADAPTIVE-GUIDE.md` was not written yet when this page was. The hooks below use the step names of `SPEC.md` §4 (opening, meaning, practice, check-in, handing back). Rename them to match that document.

- **`voice:read-step`.** With read-aloud on, each step is spoken and shown, with the sentence highlighted. The guide says nothing more until the step ends or the student taps Next.
- **`voice:pause`.** After a step that asks the student to do something, the guide says one fixed line ("Take a minute. Tell me when you're back.") and goes quiet. The student taps "I'm back" or says "back". There is no forced timer (`SPEC.md` §5).
- **`voice:chime`.** An optional soft chime ends a pause the student asked for. It is off by default, goes through `voiceManager` so it never overlaps speech, and does not repeat if ignored.
- **`voice:dictate-notice`.** At "what did you notice?", a mic sits by the composer. The student speaks, edits the words, and sends. The stored answer is the edited text.
- **`voice:handback`.** Speech says "the link is on the card". It never reads a web address aloud.

The reply chips ("I remembered", "I applied it", "Help me") also work by voice through the same mic path. If the student opens the mic mid-step, the step stops.

## 5. Privacy

**Microphone consent.** The app shows its own plain line first and asks for a tap on "Turn on the microphone". The browser's prompt follows only after that tap. A refusal at either point hides the mic button, shows the keyboard-dictation line, and is not asked again in the session. Settings can withdraw the permission.

**Audio stored: none by default.** The app never records or keeps the student's voice. Recognition produces words, and the words are stored only if the student sends them and keeps the thread, under the memory rules in `SPEC.md` §9. The student can delete them. The only stored audio is cached mp3s of our own lesson paraphrase, which hold nothing about any student.

**What goes to third parties.**

- Tier A speaking: usually nothing leaves the device. Some browsers use a network voice on their own.
- Tier B speaking: our server sends lesson text to ElevenLabs. No student name, text or identifier is sent. With the cache, this happens once per lesson.
- Listening: Chrome and Edge send speech to the browser maker. Safari sends it to Apple or handles it on the device. We do not control this and say so.

**Disclosure text**, shown when read-aloud or the mic is first turned on, and again in Settings:

> Voice is optional. Everything you can hear, you can also read, and everything you can say, you can also type.
> When you turn on the microphone, your browser turns your speech into text. Depending on your browser, that may happen on servers run by Google, Microsoft or Apple. We never record your voice and we never keep audio. We only keep the words you send, and you can delete them.
> The lesson voices read our own wording of the lessons. Nothing about you is sent to make them.

## 6. Accessibility and quiet places

- **Headphones.** The first read-aloud invitation says headphones work well.
- **Public places.** One Mute toggle stops speech, closes the mic and is remembered. The phone's silent switch is never overridden.
- **Speed and captions.** A slow-to-fast rate slider. Captions are always on.
- **Screen readers.** The speaker does not replace a screen reader. Keep labels and keyboard operation, and announce only short status ("Playing", "Stopped", "Listening").
- Deaf students and students who cannot speak lose nothing: text is complete and the mic is optional.
- **Failure.** A failed Tier B clip falls back to Tier A with a visible message.

## 7. Build plan and acceptance checks

Stages 1 and 2 need no key and no decision from Mike beyond this page.

**Stage 1: speak and listen with the browser. No key.**
- Extend `voiceManager` with a browser-speech source. Add support detection. Add a speaker icon on the lesson card that reads the card aloud with the sentence highlighted, and a Mute toggle. Add the composer mic with the keyboard-dictation fallback and the disclosure text.
- Checks: nothing speaks on load; pressing Play twice never overlaps; Stop, typing or opening the mic stops speech in under a second; Firefox shows no mic and shows the fallback line; every spoken sentence is visible; a Playwright test shows at most one active clip; the site's full checks pass before any deploy.

**Stage 2: speaker picker and stored choice. No key.**
- The device's voices plus a "Hear it" sample. Store the fields in section 2, local first, then the profile after sign-in.
- Checks: a choice survives reload and sign-in; a mid-lesson change applies from the next sentence; samples never overlap; wording and speaker change independently.

**Stage 3: better recorded voices. Waits on Mike.**
- Needs the ElevenLabs key as a server-only Netlify variable for this app, Mike's yes to use the shared plan, a listening pick of speaker ids, and a check of the plan's commercial terms.
- Build a server function on the PlayMaker pattern (signed-in users only), the hash-keyed shared cache, and browser IndexedDB caching. Add premade speakers to the picker, with fallback to Tier A.
- Checks: the second request for a lesson makes no ElevenLabs call (count calls); the key is absent from the bundle and every response; a lesson edit makes a new clip; characters used are logged and stay under the agreed budget; a failed clip falls back with a visible message.

**Stage 4: guided-run hooks. Waits on the lesson-flow document.**
- Wire the five `voice:` hooks to that document's steps.
- Checks: a whole lesson can be done by spoken output plus dictation with captions visible, and also by typing alone; the chime never plays over speech; ignoring a pause causes no repeat.

**Stage 5: after v1. Waits on Mike.** A capped "better voice" reply button, a Gemini batch engine for cheaper long audio, Convai as a live mode, or a named human's voice through the talent release process.

**Decisions for Mike.** (1) Confirm voice is in v1 and the out-of-scope line goes. (2) Stage 3: the key, the shared plan, the speaker picks. (3) Whether audio needs its own question to the Foundation. (4) Whether a real person's voice is ever offered, and under what consent.
