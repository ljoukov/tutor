# BIO

Python practice for Round 1 of the British Informatics Olympiad. The curriculum draws on the 2007–2026 papers. Short exercises introduce the skills behind Q1, Q2 and Q3 before combining them in harder problems. Selected Codeforces and LeetCode problems run locally with BIO-style input, output, public examples and additional checks.

## Practice

Choose **Continue with Google** to enter. Any Google account can practise. Each exercise starts with a blank Python editor. Python runs in a browser worker. Current drafts are scoped to the account and device. Submissions and periodic practice checkpoints sync to Firestore.

BIO blocks selection and copying of problem statement text. The Python editor encrypts copied or cut code and accepts it back in that same open editor. The copy expires when the editor closes or the page reloads.

Text problems open in a dedicated workspace with an answer editor, Python scratchpad and Ask. A related coding problem links directly to its follow-up. **Check answer** submits the response to GPT-6.2 Sol at medium reasoning effort. A correct answer gets a confirmation. A partial or incorrect answer gets one question to guide the next attempt. Firestore keeps the submitted answer and feedback on the signed-in account. Reopening the same answer reuses its grade. Coding XP comes from passing the automated cases.

Coding exercises, written questions, interactive past questions and timed papers require full screen. On iPad or iPhone, launch BIO from its Home Screen icon in a full-size window. In Safari choose **Share → Add to Home Screen** and keep **Open as Web App** enabled. WebKit exits document full screen when a text editor receives focus, even with a physical keyboard. Progress, browsing, marking and completed code reviews stay available without full screen. Leaving full screen, losing focus or shrinking BIO into a detected split view hides the work and pauses any running timer. Choose a reason to resume unless you already took a break. Browser signals cannot identify other apps or reliably detect overlays that leave the window size, focus and visibility unchanged.

The problem timer counts active practice across attempts, including revisions after a solve. Open it to see time to the first solve, later practice, sessions and short interruptions. Waiting for Run or Submit, time away and the separate code review page are excluded. A gap of at least ten minutes starts a new practice session on return. The account menu includes **Appearance** with System, Light and Dark options.

Ask saves conversations to the signed-in account. Each exercise and written question has its own history. Other pages share a general conversation. Ask can look up published problems, compare their statements, and consult the signed-in learner’s saved work on demand. Ask can search other exercises, check a timeline and inspect a particular draft, edit, submission or earlier exchange. Unsynced changes on another device are unavailable. Long histories can be partial. It explains Python, computer science and relevant maths with independent examples, and gives a next-step hint for an exercise. Asking about a failed run attaches that run's code and result. New starts a separate thread, and History reopens earlier threads.

Ask adapts to the technique and the student’s current question. With little evidence of independent practice it starts with one concrete example. After the student has used the technique independently in different contexts it offers a smaller hint. A request for an explanation takes priority. Ask can quote up to four consecutive lines of the current draft to show how they execute. Standalone Python examples use separate data. The [research on worked examples and expertise](https://education.nsw.gov.au/about-us/education-data-and-research/cese/publications/literature-reviews/cognitive-load-theory.html) and [PRIMM programming lessons](https://www.raspberrypi.org/blog/primm-talk-in-programming-lessons-research-seminar/) informed these choices.

In ordinary practice, Ask can offer a rated stepping stone when a student asks for one or stays stuck after a hint. The link uses eligible exercises from the same bank as the workbench. A smaller problem can also appear beside the difficulty after help with a substantive draft or three different revisions failing the same example without improvement. A first solve offers a return to the original draft on this device for seven days. Taking that detour earns no extra credit.

**Expand editor** beside **Clear code** hides the statement and tests on wider screens. **Restore panels**, **Run** and **Submit** bring them back at the previous sizes. The editor keeps its undo history.

**Quick review** in Ask comments on the current draft. Once a solution has been accepted, **View full code review** opens the saved submission and its tested suggestions. Ask there uses the reviewed submission and selected change.

**Explore** groups 37 topics by Q1, Q2 and Q3. Each topic lists techniques and the work that demonstrates them. Search **Techniques** at `/curriculum?view=techniques` by method, problem title or Codeforces number. Filter by question, paper year or topic. Practice opens an individual exercise. References to original paper parts give the year and question without opening a sitting.

**Paper practice** opens the archive at `/curriculum/papers`. Each year groups Q1, Q2 and Q3 with links to the original programming and written parts. The question paper opens inside BIO alongside the editor. Each year has a separate three-hour sitting at `/curriculum/papers/sit/[year]`. A sitting saves the three programs and the written answers, locks Ask, technique guides and code reviews, and freezes answers on hand-in or expiry. A pause keeps these locks in place and extends the deadline by the time between the server receiving the pause and resuming the paper. If the pause cannot be confirmed, the clock may still run. After the sitting, students can check each submitted text answer with GPT-6.2 Sol at medium reasoning effort. They enter their official marks separately using the mark scheme.

The first accepted submission for each exercise earns 1 XP. One first solve on a local date earns a streak day. The daily streak counts consecutive streak days, including any restored days. A Monday–Sunday week qualifies when it contains at least one streak day. The third first solve of a day earns 1 bonus XP.

**Progress** starts with the daily streak, this week’s solves and XP. Open Trophies, Badges or Gems to see the next goal and browse earlier awards. The 20 trophy collections have 75 levels, including written answers, independent checks and using a technique again on a different problem at least a day later. The 36 solve badges track first solves, harder problems, debugging, practice days and range across Q1–Q3. The nine gem milestones use the best code review for each solved problem. Reviewed solutions links to those exact submissions.

The three question bars count topics practised. Problem ratings follow first solves in order, with a five-solve average and a comparison with the previous five. Use the Q1, Q2 and Q3 filters to compare similar exercises. Published Codeforces ratings and BIO estimates describe problem difficulty.

New awards can trigger a short animation and touch feedback. **Award haptics** in Settings applies to this device. Reduced Motion disables both effects. On iPhones, feedback may require tapping a trophy or the Continue button.

## Activity and recommendations

The student site records signed-in practice activity, including time on screen, editor changes, run and submission outcomes, time in Ask, and interruptions. After a practice or timed paper screen interruption, students select a reason before continuing. The timeline distinguishes the browser event from their explanation. The supervisor report distinguishes time waiting for tests on the page from active time and continues recording activity after a solve. The supervisor workspace at `/student/<id>` links to exercise replays with periodic edit checkpoints, exact submitted code within the storage limit, results, and saved Ask threads. Older submissions and edits show the results and events BIO had stored at the time. Activity records exclude individual keystrokes and other sites visited.

Problem links in the supervisor report show the difficulty and rating and open the relevant work. **Code quality** compares the latest reviewed first solutions with an equal number of earlier ones, up to five per group. At least four reviews are needed for a comparison. Filter by difficulty to see how naming, readability, rule handling and efficiency change on similar problems. The rubric accepts conventional short contest names. Missing or incomplete code is excluded from the counts. The learner’s Quality Gems still record the best score on each problem.

Students can open **View code review** from an accepted result, practice or history. Supervisors can select an accepted submission from Code quality or the problem history. A review includes the main takeaway, a strength and examples from the saved lines. Before displaying any suggested change, the browser applies all edits together and runs the complete revision in the isolated Python worker against the current Submit cases. Failed or interrupted revisions stay hidden. The saved solution stays intact. **Ask about this change** attaches the submitted program, the selected example, its explanation and the tested replacement to the exercise conversation.

The supervisor’s daily report links to specific events. Problem history spans every recorded date. The timeline selects the code at a checkpoint, and the Ask pane shows the whole selected conversation. Select a message time to see the corresponding checkpoint.

**Learning review** shows the last submission, last run and job status. **Run review** starts a new assessment or recovers a stalled job. The page keeps the last available evidence visible while work is in progress. A manual review or a review upgrade also checks up to 24 missing first solutions, newest first, without changing earlier awards. **Run review**, **Summarize new feedback** and supervisor code review requests use the production supervisor project’s Vercel OIDC identity to reach the learner project. The supervisor has read-only Firestore access. Set `FEEDBACK_SUPERVISOR_IDENTITY` on the learner project to `<team>/<supervisor-project>/<project-id>`.

A new independent check in a different context becomes available after a day. A review is due after seven days or a later failed check. On a rated path, a review well below the learner’s demonstrated level can still appear as an alternative. Returning from a smaller exercise and addressing an unresolved check take precedence. The review samples the previous submission and first pass alongside recent work on other problems, so revisions on one solution cannot fill the entire sample.

The background review compares submitted code, revisions, test results, written reasoning and the exact Ask exchanges across sessions. The supervisor sees the ranked next problems with ratings, one check for the first problem, and one observation linked to the work that supports it. Recent timed practice contributes self-entered coding and written marks by question when the review runs. Claims about observed work link to the evidence. Ask uses a short coaching preference and a relevant observation when available. The approach uses delayed or mixed problems to check independent transfer. [Curriculum audit](docs/ROUND_ONE_CURRICULUM.md), [IOI submission study](https://doi.org/10.15388/ioi.2026.01), [NAGC guidance on acceleration](https://assets.noviams.com/novi-file-uploads/nagc/Position_Statements/NAGC_Acceleration_May25FINAL.pdf), [Rohrer et al. on mixed practice](https://doi.org/10.1037/edu0000367), [Vogelaar and Resing on cueing and transfer](https://doi.org/10.1080/01443410.2017.1409886).

Students can enable reminders in the practice menu. An unplanned absence from an engaged problem schedules a Web Push after three minutes. Returning to BIO, taking a break or turning reminders off cancels it. A Vercel Workflow sleeps while the app is in the background. Firestore holds the device subscription and departure, and limits reminders to two per local day with at least thirty minutes between them. The scheduler drops absences older than ten minutes. The push provider has thirty seconds to deliver a result after dispatch. On iPhone and iPad, install BIO on the Home Screen first. A browser notification timer provides a fallback when server push is unavailable.

Only the student Vercel project needs `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY`, and a VAPID contact URI in `WEB_PUSH_SUBJECT`. Keep the production keypair stable across deploys. The authenticated subscription endpoint returns the public key.

The Round One curriculum tracks 242 techniques. The original 15 broader skill groups still help sequence problems. A correct written answer or direct programming solution counts as practice for the techniques it demonstrates. A fresh, unaided check earns **On my own**. A second independent check in a different problem family at least 24 hours later earns **Used again**. A stepping stone helps prepare for the target. Timed paper marks and exercise history have their own views.

Each new coding submission or graded text response schedules a Vercel Workflow. It uses recent coding results, text answers and Ask conversations to rank the next suitable exercises with GPT-6.3 Astra at medium reasoning effort. An eligible stepping stone can come from another topic. After the first successful attempt at that step, the learner can return to the original draft or try a fresh independent check. The same evidence rules apply to the immediate suggestion and the background result. Assessment drafts are scoped to the account, exercise and check mode. Using Ask marks a check as supported. The editor does not record clipboard contents for progress.

The quick quality assessment runs separately with Astra at low reasoning effort. A concern earns one gem, a refinement earns two and four clear ratings earn three. On request, a second prompt at medium effort receives the rubric, submission, original problem, ratings and note. It expands the feedback without regrading the work. The cache uses the exact submission, problem version and assessment. Historical awards remain unchanged.

The review starts with candidates, a compact inventory of current progress and the previous assessment. Its read-only session archive lets it open Firestore evidence as needed, including session spans, edit checkpoints, saved submissions, run diagnostics and exact Ask exchanges. New workspace records can point to an immutable version of the problem formulation. Historical records without a saved version can reference the current statement with its provenance shown. A new observation must cite the latest submission. When its work is available the reviewer must open that work before citing it.

Students can give feedback in Ask. An independent extraction step reads new messages after a reply and is also retried by practice analysis. It records concrete reports and links to the source message. The supervisor’s **Feedback** page at `/feedback` shows new reports and persisted themes. **Summarize new feedback** groups new reports with relevant existing themes, counts distinct students, and proposes a concrete next step.


## Develop

Use Node.js 24.

```sh
npm ci
npm run dev
npm run check
npm run build
```

For local Google sign-in with live BIO records, use the dedicated development Firebase project's web key in the ignored `.env.development.local`. Set `BIO_DEV_AUTH_PROJECT=bio-neolab-dev`, a local random `AUTH_SESSION_SECRET`, `GCP_PROJECT_ID=bio-neolab` and `FIRESTORE_DATABASE_ID=tutor`. Sign in to the Google Cloud CLI as a principal with access to look up Firebase users and read and write the BIO database. Open `http://localhost:5173` after starting the server. The Google account must already have a BIO account. Local practice writes to the same account record as production.

To run the local Supervisor alongside the learner site, add the approved `SUPERVISOR_EMAILS` and a separate random `SUPERVISOR_SESSION_SECRET` to that file. Run `SUPERVISOR_APP=1 npm run dev -- --port 5174` and open `http://localhost:5174`.

Run `npm test` with Chrome installed. The suite runs one test file at a time. To include the database and cross-device scenarios, set `FIRESTORE_EMULATOR_HOST` to a running loopback Firestore emulator. The live model comparison is enabled separately with `BIO_LIVE_RECOMMENDATION=1` and the LLM Auth settings.

For a paired comparison, supply a restricted `OPENAI_API_KEY` in the environment and the usual LLM Auth settings. Run `node scripts/benchmark-ask.mjs --live --rounds=3` for four synthetic scenarios per round on each route. Both use standard speed. To sample the production speed separately, add `--route=subscription --subscription-fast`. This sends synthetic work only. The first text time measures model output, and completion includes tool calls and validation. Repeated scenarios can have unusually high cache reuse. Production Ask logs include aggregate token counts on completed calls. Aborted calls may have incomplete usage.

Run `npm run test:ask:live` after changing Ask prompts, model settings, or reply handling. Use `BIO_LIVE_SESSION_ANALYSIS=1 node --test scripts/recommendation-agent.test.mjs` to exercise the session-analysis tools with synthetic evidence and the real model. Both use local LLM Auth credentials. Production Ask diagnostics are available in Vercel runtime logs and in the `bio-ask` log in Google Cloud Logging.

Run `node scripts/check-text-grading.mjs` with the scoped LLM Auth credentials to exercise the grader and written Ask against the real subscription. Set `BIO_LIVE_TEXT_GRADING=1` with the loopback emulator and credentials to include real submissions through the browser UI in the test suite.

SvelteKit routes live in `src/routes`. Shared UI, curriculum, Python runner and server integrations live in `src/lib`. The background job entry point is in `src/workflows`. Test scripts in `scripts` cover scoring, the browser editor, Ask, paper sittings, recommendations, activity and supervisor access. Firestore integration tests use the official emulator.

## Python grading cases

The guided selections live in `src/lib/curriculum/skills.ts`. The original expansion problems and their grading cases live together under `src/lib/curriculum/bank/`.

Each case supplies plain text on standard input and checks plain text on standard output. Submitted Python handles its own input parsing. The comparison accepts flexible spacing between values and preserves line breaks and ordering.

The Codeforces and LeetCode supplements contain independently generated benchmark cases adapted to the exercises. The import scripts pin their source revisions. The browser runs a selected set alongside the exercises' boundary and performance cases. The accompanying licence notes identify the datasets and describe how to reproduce the offline checks.

## Exercise difficulty

Rate the exercise as published in BIO practice. Consider the simplest reliable full solution, how readily its state or representation follows from the prompt, the interaction of rules and boundaries, and the largest inputs it must handle. For written problems, use the same scale for the reasoning needed to give a complete answer.

- **Easy** covers direct implementation or a short trace with stated rules and routine boundaries.
- **Medium** covers a meaningful modelling choice, a standard algorithm applied in a new setting, or interacting rules and ties that require care.
- **Hard** requires a substantial insight, an efficient representation or recurrence that defeats a natural straightforward approach, or tightly interacting constraints that are difficult to reason about. One technique can suffice.

The number of marked cases tells little about difficulty. In BIO 2026, Playing Codes and Raindrop Numbers both have 11 coding cases. Raindrop Numbers includes values near 9 × 10¹⁸, which make direct enumeration impractical. [BIO 2026 paper](https://www.olympiad.org.uk/papers/2026/bio/bio26-exam.pdf) · [Mark scheme](https://www.olympiad.org.uk/papers/2026/bio/bio26-marks.pdf)

External problems provide calibration points. Codeforces rates contest difficulty against the ability of participants. LeetCode's Hard Sliding Puzzle has a full solution using breadth-first search once the board is represented as a graph. The BIO labels describe the exercise and tests used here. Official paper marks follow their own marking schemes. [Codeforces ratings](https://codeforces.com/blog/entry/62865) · [Sliding Puzzle](https://leetcode.com/problems/sliding-puzzle/)

Every practice problem shows a numeric rating next to its difficulty. Matching Codeforces problems use the published rating. BIO coding ratings estimate the difficulty of the easiest reliable full solution, given its implementation demands and the published limits. Written ratings estimate the reasoning needed to complete a text problem. The coding recommendations use the coding ratings and independent passes to choose the next challenge in each topic. The problem bank distinguishes direct sources, adaptations and related problems. Each Medium or Hard coding problem has a lower-rated stepping stone. A failed check can lead to a related exercise and a fresh check. Repeating an assisted solve independently does not raise the recommended difficulty.

## Deploy

Both builds publish the package version in `/_app/version.json`. A visible tab checks on return, after saved work and every five minutes. Only a higher numeric release is offered. When no update is offered, **Reload app** in the account menu can reopen the current page. It checks device backups first and waits for active tests, submissions and paper sittings. A safe visit through the main navigation or an explicit account-menu update rechecks before loading a new document. If a rolling deployment returns another old document, automatic attempts pause for 15 minutes. Editors, papers, open Ask sessions and unsynced work suppress the update. Keep the APIs compatible with open tabs through each rollout.

The two sites deploy from this repository to separate Vercel projects using Node.js 24. Both use server-side Firebase Authentication REST calls. `/auth/start` redirects to Google and `/auth/continue` completes sign-in. Each hostname must be authorized in Firebase and configured for the Google OAuth callback. Cookies are host-only.

- **bio.eviworld.com** and **andrew.eviworld.com** use the same student deployment. It uses the configuration in `.env.example`, a session signing secret of at least 32 random characters, and a Vercel OIDC identity with access to the named Firestore database. Ask and background analysis use the server-side LLM Auth application key for the ChatGPT subscription.
- **bio-supervisor.eviworld.com** and **andrew-supervisor.eviworld.com** share the supervisor deployment, which uses `SUPERVISOR_APP=1`, the Firebase web API key, and a separate Vercel OIDC identity with read-only access to the same database. The server verifies the Google/Firebase ID token at sign-in and issues a seven-day host-only session signed with `SUPERVISOR_SESSION_SECRET`. Set this to a separate random secret of at least 32 characters on the Supervisor project. The server checks the comma-separated `SUPERVISOR_EMAILS` allowlist on every request. An empty list denies access to every account.
